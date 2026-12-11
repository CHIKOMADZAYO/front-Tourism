import { useEffect, useState } from 'react';
import { IMAGES } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';
import { api, hubCode } from '../api/client';

const ROLES = [
  {
    id: 'tourist',
    icon: 'luggage',
    title: 'Tourist',
    desc: 'Book boats & local guides',
  },
  {
    id: 'guide',
    icon: 'explore',
    title: 'Tour Guide',
    desc: 'Lead cultural & food walks',
  },
  {
    id: 'captain',
    icon: 'sailing',
    title: 'Boat Captain',
    desc: 'List dhows & charters',
  },
];

const LOGIN_ROLES = [
  ...ROLES,
  { id: 'admin', icon: 'admin_panel_settings', title: 'Admin', desc: 'Platform operations' },
];

export default function SignUpRoleSelection({ onNavigate, onCompleteAuth }) {
  const [mode, setMode] = useState('signup');
  const [activeRole, setActiveRole] = useState('tourist');
  const [loginRole, setLoginRole] = useState('tourist');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminStatus, setAdminStatus] = useState(null);
  const [claimForm, setClaimForm] = useState({ username: '', email: '', password: '', passcode: '' });
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [hub, setHub] = useState('Diani Beach');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [password, setPassword] = useState('');
  const [completedUser, setCompletedUser] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const parts = name.trim().split(/\s+/);
      const role = { tourist: 'TOURIST', guide: 'TOUR_GUIDE', captain: 'BOAT_CAPTAIN' }[activeRole];
      const result = await api.register({
        username: email.trim().toLowerCase(), email: email.trim(), password,
        first_name: parts.shift() || '', last_name: parts.join(' '), role,
        phone_number: phone.trim(), ...(activeRole !== 'tourist' ? { coastal_hub: hubCode(hub) } : {}),
        ...(activeRole === 'guide' ? { guiding_license: licenseNumber.trim() } : {}),
        ...(activeRole === 'captain' ? { kma_certificate_number: licenseNumber.trim() } : {}),
      });
      onCompleteAuth({ user: result.user, tokens: result.tokens });
      setCompletedUser({ name: `${result.user.first_name} ${result.user.last_name}`.trim(), role: activeRole });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const isAdminLogin = mode === 'login' && loginRole === 'admin';
  const showClaimForm = isAdminLogin && adminStatus && !adminStatus.admin_claimed && adminStatus.passcode_configured;

  useEffect(() => {
    if (!isAdminLogin) return;
    let alive = true;
    api.adminStatus()
      .then((data) => { if (alive) setAdminStatus(data); })
      .catch(() => { if (alive) setAdminStatus(null); });
    return () => { alive = false; };
  }, [isAdminLogin]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const username = isAdminLogin ? adminUsername.trim() : email.trim().toLowerCase();
      const result = await api.login({ username, password });
      onCompleteAuth({ user: result.user, tokens: result.tokens });
      setCompletedUser({ name: `${result.user.first_name} ${result.user.last_name}`.trim() || result.user.username, role: result.user.role === 'ADMIN' ? 'admin' : result.user.role === 'TOUR_GUIDE' ? 'guide' : result.user.role === 'BOAT_CAPTAIN' ? 'captain' : 'tourist' });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const handleClaimAdmin = async (e) => {
    e.preventDefault();
    setClaimError(''); setClaimBusy(true);
    try {
      const result = await api.adminBootstrap({
        username: claimForm.username.trim(),
        email: claimForm.email.trim(),
        password: claimForm.password,
        passcode: claimForm.passcode,
      });
      onCompleteAuth({ user: result.user, tokens: result.tokens });
      setAdminStatus({ admin_claimed: true, passcode_configured: true });
      setCompletedUser({ name: `${result.user.first_name} ${result.user.last_name}`.trim() || result.user.username, role: 'admin' });
    } catch (err) { setClaimError(err.message); }
    finally { setClaimBusy(false); }
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container" style={{ maxWidth: '1120px' }}>
        <div className="row g-4 align-items-start">
          {/* Left Context Panel */}
          <aside className="col-12 col-lg-5 d-flex flex-column gap-4">
            <div className="position-relative rounded-4 overflow-hidden border" style={{ aspectRatio: '16 / 10' }}>
              <CoastalImage
                src={IMAGES.heroDhow}
                alt="Traditional Kenyan Coast dhow sailing off Diani"
                className="w-100 h-100 object-fit-cover"
                fallbackTitle="PwaniEco Onboarding"
              />
              <div
                className="position-absolute top-0 start-0 w-100 h-100"
                style={{
                  background: 'linear-gradient(180deg, rgba(6,47,66,0.18) 0%, rgba(6,47,66,0.88) 100%)',
                }}
              />
              <div className="position-absolute bottom-0 start-0 end-0 p-3 text-white">
                <p className="small mb-1" style={{ color: 'rgba(255,255,255,0.88)' }}>
                  PwaniEco Onboarding
                </p>
                <h2 className="h5 fw-bold mb-0">One Account for Every Coastal Journey</h2>
              </div>
            </div>

            <div className="pw-card p-4">
              <h3 className="h6 fw-bold mb-3">How Registration Works</h3>
              <ol className="list-unstyled d-flex flex-column gap-3 small text-secondary mb-0">
                <li className="d-flex align-items-start gap-2">
                  <span
                    className="rounded-circle d-inline-flex align-items-center justify-content-center fw-semibold text-white flex-shrink-0"
                    style={{ width: '24px', height: '24px', backgroundColor: '#1D4ED8', fontSize: '0.75rem' }}
                  >
                    1
                  </span>
                  <span>Select your role: Tourist, Tour Guide, or Boat Captain.</span>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <span
                    className="rounded-circle d-inline-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
                    style={{
                      width: '24px',
                      height: '24px',
                      backgroundColor: '#DBEAFE',
                      color: '#1E3A8A',
                      fontSize: '0.75rem',
                    }}
                  >
                    2
                  </span>
                  <span>Verify your M-Pesa &amp; WhatsApp number for bookings and wa.me coordination.</span>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <span
                    className="rounded-circle d-inline-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
                    style={{
                      width: '24px',
                      height: '24px',
                      backgroundColor: '#DBEAFE',
                      color: '#1E3A8A',
                      fontSize: '0.75rem',
                    }}
                  >
                    3
                  </span>
                  <span>Providers upload TRA guiding credentials or KMA vessel safety permits for Admin verification.</span>
                </li>
              </ol>
            </div>
          </aside>

          {/* Right Auth & Role Selection Card */}
          <section className="col-12 col-lg-7">
            <div className="pw-card p-4 p-lg-5 d-flex flex-column gap-4">
              <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 pb-3 border-bottom">
                <div>
                  <h1 className="h3 fw-bold mb-1">
                    {mode === 'signup' ? 'Create Your PwaniEco Account' : 'Sign In to PwaniEco'}
                  </h1>
                  <p className="small text-secondary mb-0">
                    Choose your role to unlock your tailored dashboard.
                  </p>
                </div>

                <div className="d-inline-flex p-1 rounded-3 border bg-light align-self-start">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setCompletedUser(null);
                    }}
                    className={`btn btn-sm fw-semibold ${
                      mode === 'signup' ? 'btn-pw-primary' : 'btn-link text-secondary text-decoration-none'
                    }`}
                  >
                    Sign Up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setCompletedUser(null);
                    }}
                    className={`btn btn-sm fw-semibold ${
                      mode === 'login' ? 'btn-pw-primary' : 'btn-link text-secondary text-decoration-none'
                    }`}
                  >
                    Login
                  </button>
                </div>
              </div>

              {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
              {completedUser ? (
                <div
                  className="p-4 rounded-3 border d-flex flex-column gap-3"
                  style={{ backgroundColor: 'rgba(220, 252, 231, 0.45)', borderColor: '#DDE3E9' }}
                >
                  <div className="d-flex align-items-center gap-2 text-success">
                    <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
                    <h2 className="h5 fw-bold text-dark mb-0">Registration Complete</h2>
                  </div>
                  <p className="small text-secondary mb-0">
                    {completedUser.role === 'tourist'
                      ? `Welcome ${completedUser.name}! Your Tourist account is ready. Continue to your dashboard to explore boats, guides, and QR check-in passes.`
                      : completedUser.role === 'admin'
                        ? `Welcome ${completedUser.name}! Your Admin account is ready. Continue to Admin AI Operations to verify providers and monitor the coastal demand heatmap.`
                        : `Welcome ${completedUser.name}! Your ${
                            completedUser.role === 'guide' ? 'Tour Guide' : 'Boat Captain'
                          } profile has been added to the Admin verification queue. Open your Provider Portal to view AI demand alerts.`}
                  </p>
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(
                          completedUser.role === 'tourist'
                            ? 'tourist-dashboard'
                            : completedUser.role === 'admin'
                              ? 'admin-dashboard'
                              : 'provider-dashboard'
                        )
                      }
                      className="btn btn-pw-primary btn-sm"
                    >
                      {completedUser.role === 'tourist'
                        ? 'Open Tourist Dashboard'
                        : completedUser.role === 'admin'
                          ? 'Open Admin Dashboard'
                          : 'Open Provider Portal'}
                    </button>
                    {(completedUser.role === 'guide' || completedUser.role === 'captain') && (
                      <>
                        <button
                          type="button"
                          onClick={() => onNavigate('provider-onboarding')}
                          className="btn btn-pw-primary btn-sm"
                        >
                          Upload KYC Documents
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('admin-dashboard')}
                          className="btn btn-pw-secondary btn-sm"
                        >
                          View in Admin Verification Queue
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : mode === 'signup' ? (
                <form onSubmit={handleSignup} className="d-flex flex-column gap-4">
                  <div>
                    <span className="small fw-semibold d-block mb-2">1. Select User Role</span>
                    <div className="row g-2">
                      {ROLES.map((role) => {
                        const isActive = activeRole === role.id;
                        return (
                          <div key={role.id} className="col-12 col-sm-4 d-flex">
                            <button
                              type="button"
                              onClick={() => setActiveRole(role.id)}
                              className={`pw-role-card p-3 text-start d-flex flex-column gap-1 w-100 ${
                                isActive ? 'active' : ''
                              }`}
                            >
                              <span
                                className={`material-symbols-outlined ${
                                  isActive ? 'text-primary' : 'text-secondary'
                                }`}
                                aria-hidden="true"
                              >
                                {role.icon}
                              </span>
                              <span className="fw-semibold small text-dark">{role.title}</span>
                              <span className="text-secondary" style={{ fontSize: '0.78rem' }}>
                                {role.desc}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <label htmlFor="su-name" className="form-label small fw-semibold">
                        Full name
                      </label>
                      <input
                        id="su-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Wanjiku Mwangi"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="su-phone" className="form-label small fw-semibold">
                        M-Pesa &amp; WhatsApp number
                      </label>
                      <input
                        id="su-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+254 712 345 678"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="su-email" className="form-label small fw-semibold">
                        Email address
                      </label>
                      <input
                        id="su-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.co.ke"
                        className="form-control"
                      />
                    </div>
                    {activeRole !== 'tourist' && (
                      <div className="col-12 col-sm-6">
                        <label htmlFor="su-hub" className="form-label small fw-semibold">
                          Primary coastal hub
                        </label>
                        <select
                          id="su-hub"
                          value={hub}
                          onChange={(e) => setHub(e.target.value)}
                          className="form-select"
                        >
                          <option>Diani Beach</option>
                          <option>Mombasa</option>
                          <option>Watamu</option>
                          <option>Kilifi</option>
                          <option>Malindi</option>
                          <option>Lamu</option>
                        </select>
                      </div>
                    )}

                    {activeRole !== 'tourist' && (
                      <div className="col-12">
                        <div className="pw-card-subtle p-3">
                          <label htmlFor="su-license" className="form-label small fw-semibold">
                            {activeRole === 'guide'
                              ? 'TRA Tour Guide License Number'
                              : 'KMA Vessel Safety Permit Number'}
                          </label>
                          <input
                            id="su-license"
                            type="text"
                            required
                            value={licenseNumber}
                            onChange={(e) => setLicenseNumber(e.target.value)}
                            placeholder={
                              activeRole === 'guide'
                                ? 'e.g. TRA-2026-4412'
                                : 'e.g. KMA-MSA-908'
                            }
                            className="form-control"
                          />
                        </div>
                      </div>
                    )}

                    <div className="col-12">
                      <label htmlFor="su-pass" className="form-label small fw-semibold">
                        Password
                      </label>
                      <input
                        id="su-pass"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a secure password"
                        className="form-control"
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={busy} className="btn btn-pw-primary w-100 py-2">
                    {busy ? 'Creating account…' : 'Complete Registration'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="d-flex flex-column gap-3">
                  <div>
                    <span className="small fw-semibold d-block mb-2">Role</span>
                    <div className="d-flex flex-wrap gap-2">
                      {LOGIN_ROLES.map((role) => (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => setLoginRole(role.id)}
                          className={`btn btn-sm ${
                            loginRole === role.id ? 'btn-pw-primary' : 'btn-pw-secondary'
                          }`}
                        >
                          {role.title}
                        </button>
                      ))}
                    </div>
                  </div>
                  {isAdminLogin ? (
                    <div>
                      <label htmlFor="li-admin-username" className="form-label small fw-semibold">
                        Admin username
                      </label>
                      <input
                        id="li-admin-username"
                        type="text"
                        required
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        placeholder="Enter your admin username"
                        className="form-control"
                      />
                      <p className="small text-secondary mb-0 mt-1">
                        Use the exact username set when the first admin account was created.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="li-email" className="form-label small fw-semibold">
                        Email address
                      </label>
                      <input
                        id="li-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.co.ke"
                        className="form-control"
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="li-pass" className="form-label small fw-semibold">
                      Password
                    </label>
                    <input
                      id="li-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="form-control"
                    />
                  </div>
                  <button type="submit" disabled={busy} className="btn btn-pw-primary w-100 py-2 mt-1">
                    {busy ? 'Signing in…' : isAdminLogin ? 'Sign In to Admin Dashboard' : 'Sign In to PwaniEco'}
                  </button>
                </form>
              )}
              {showClaimForm && (
                <form onSubmit={handleClaimAdmin} className="mt-4 border-top pt-4 d-flex flex-column gap-3">
                  <div>
                    <h3 className="h6 fw-bold mb-1">Claim the first admin account</h3>
                    <p className="small text-secondary mb-0">
                      No administrator exists on this server yet. Enter the server bootstrap
                      passcode to create the first admin account — this form disappears once an
                      admin is claimed.
                    </p>
                  </div>
                  {claimError && (
                    <div className="alert alert-danger py-2 px-2 small mb-0" role="alert">
                      {claimError}
                    </div>
                  )}
                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <label htmlFor="claim-username" className="form-label small fw-semibold">
                        Admin username
                      </label>
                      <input
                        id="claim-username"
                        type="text"
                        required
                        value={claimForm.username}
                        onChange={(e) => setClaimForm((prev) => ({ ...prev, username: e.target.value }))}
                        placeholder="e.g. admin@pwanieco.ke"
                        className="form-control"
                      />
                      <p className="small text-secondary mb-0 mt-1">
                        Tip: use your email as the username so you can sign in with the Admin tab above.
                      </p>
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="claim-email" className="form-label small fw-semibold">
                        Email address
                      </label>
                      <input
                        id="claim-email"
                        type="email"
                        required
                        value={claimForm.email}
                        onChange={(e) => setClaimForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="admin@pwanieco.ke"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="claim-password" className="form-label small fw-semibold">
                        Password
                      </label>
                      <input
                        id="claim-password"
                        type="password"
                        required
                        minLength="8"
                        value={claimForm.password}
                        onChange={(e) => setClaimForm((prev) => ({ ...prev, password: e.target.value }))}
                        placeholder="Minimum 8 characters"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="claim-passcode" className="form-label small fw-semibold">
                        Bootstrap passcode
                      </label>
                      <input
                        id="claim-passcode"
                        type="password"
                        required
                        value={claimForm.passcode}
                        onChange={(e) => setClaimForm((prev) => ({ ...prev, passcode: e.target.value }))}
                        placeholder="PWANIECO_ADMIN_PASSCODE on the server"
                        className="form-control"
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={claimBusy} className="btn btn-pw-secondary w-100 py-2">
                    {claimBusy ? 'Claiming admin account…' : 'Claim First Admin Account'}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
