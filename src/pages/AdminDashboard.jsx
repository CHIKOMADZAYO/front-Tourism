import { useMemo, useState } from 'react';
import { downloadKycDocument } from '../api/client';

const formatDuration = (seconds) => {
  if (seconds == null) return 'No data yet';
  const minutes = Math.round(Number(seconds) / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
};

const LEVEL_RGB = { red: '186, 26, 26', yellow: '194, 65, 12', green: '21, 128, 61' };
const LEVEL_LABELS = { HIGH: 'Busy', MEDIUM: 'Rising', LOW: 'Balanced' };

function heatStyle(pct, level) {
  const intensity = Math.round(0.18 + (Math.min(Math.max(pct, 0), 100) / 100) * 0.5 * 100) / 100;
  const rgb = LEVEL_RGB[level] || LEVEL_RGB.green;
  return {
    backgroundColor: `rgba(${rgb}, ${intensity})`,
    borderColor: `rgba(${rgb}, 0.55)`,
  };
}

function SparkBars({ values, color = '#1D4ED8', height = 34, label }) {
  if (!values?.length) return null;
  const max = Math.max(...values, 1);
  return (
    <div className="mt-2">
      <div className="d-flex align-items-end gap-1" style={{ height }} aria-hidden="true">
        {values.map((v, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: `${Math.max(10, (v / max) * 100)}%`,
              background: color,
              opacity: 0.3 + 0.7 * ((i + 1) / values.length),
              borderRadius: 2,
            }}
          />
        ))}
      </div>
      {label && <div className="small text-secondary mt-1">{label}</div>}
    </div>
  );
}

function ShareBar({ pct, color = '#1D4ED8' }) {
  const width = Math.min(100, Math.max(0, Number(pct) || 0));
  return (
    <div className="progress mt-2" style={{ height: '0.5rem' }} role="img" aria-label={`${Math.round(width)} percent`}>
      <div className="progress-bar" style={{ width: `${width}%`, background: color }} />
    </div>
  );
}

export default function AdminDashboard({
  heatmap,
  verifications,
  users = [],
  stats,
  auditLog = [],
  dispatched,
  proposals = [],
  complaints = [],
  experiences = [],
  revenueSplit = {},
  onApproveDispatch,
  onVerifyProvider,
  onResolveComplaint,
  onModerateExperience,
  onSaveRevenueSplit,
  onCreateAdmin,
  onNavigate,
}) {
  const [hubFilter, setHubFilter] = useState('all');
  const [splitForm, setSplitForm] = useState(null);
  const [gearChecks, setGearChecks] = useState({});
  const [adminNotice, setAdminNotice] = useState('');
  const [userCategory, setUserCategory] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [adminFormOpen, setAdminFormOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({ username: '', email: '', first_name: '', last_name: '', password: '' });
  const [adminSaving, setAdminSaving] = useState(false);

  const pendingCount = verifications.filter((v) => !v.verified).length;
  const roleCategories = [
    { id: 'TOURIST', label: 'Tourists' },
    { id: 'TOUR_GUIDE', label: 'Tour guides' },
    { id: 'BOAT_CAPTAIN', label: 'Boat captains' },
    { id: 'ADMIN', label: 'Administrators' },
  ];
  const userCounts = roleCategories.reduce((counts, role) => ({ ...counts, [role.id]: users.filter((user) => user.roleCode === role.id).length }), {});
  const filteredUsers = useMemo(() => users.filter((user) => {
    const categoryMatch = userCategory === 'ALL' || user.roleCode === userCategory;
    const query = userSearch.trim().toLowerCase();
    const searchMatch = !query || [user.name, user.username, user.email, user.hubName, user.role].some((value) => String(value || '').toLowerCase().includes(query));
    return categoryMatch && searchMatch;
  }), [users, userCategory, userSearch]);
  const bmuKes = Number(stats?.bmu_conservation_kes || 0);
  const cfaKes = Number(stats?.cfa_community_kes || 0);
  const providerKes = Number(stats?.provider_payouts_kes || 0);
  const communityPool = bmuKes + cfaKes;
  const splitTotal = providerKes + bmuKes + cfaKes;
  const totalBookings = Number(stats?.total_bookings || 0);
  const aiAllocated = Number(stats?.ai_allocated_bookings || 0);
  const aiAllocatedPct = totalBookings > 0 ? Math.round((aiAllocated / totalBookings) * 100) : 0;
  const acceptancePct = stats?.ai_dispatch_acceptance_rate_pct;

  const pendingDispatches = proposals.filter((p) => p.status === 'pending');
  const shortageHubs = heatmap.filter((item) => item.level === 'red');

  const visibleHeatmap = heatmap.filter((item) => {
    if (hubFilter === 'alert') return item.level === 'red' || item.level === 'yellow';
    if (hubFilter === 'healthy') return item.level === 'green';
    return true;
  });

  const getStatusClass = (level) => {
    if (level === 'red') return 'pw-status-red';
    if (level === 'yellow') return 'pw-status-yellow';
    return 'pw-status-green';
  };

  return (
    <div className="bg-light py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4">
        {/* Title */}
        <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          <div>
            <p className="small fw-semibold text-primary mb-1">Administrator · Coastal Operations</p>
              <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              Operations overview
            </h1>
            <p className="text-secondary mb-0">
              Manage users, provider reviews, marketplace activity, and recorded payment allocations.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('provider-dashboard')}
              className="btn btn-pw-secondary btn-sm text-nowrap"
            >
              Provider Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tourist-dashboard')}
              className="btn btn-pw-secondary btn-sm text-nowrap"
            >
              Tourist View
            </button>
          </div>
        </div>

        <section aria-labelledby="users-heading" className="pw-card p-4 p-lg-5">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
            <div><p className="small fw-bold text-primary mb-1">ACCOUNT DIRECTORY</p><h2 id="users-heading" className="h4 fw-bold mb-1">Users by category</h2><p className="small text-secondary mb-0">Live account totals from the admin user records.</p></div>
            <div className="d-flex align-items-center gap-3"><span className="small text-secondary">{users.length} total accounts</span><button type="button" className="btn btn-pw-primary btn-sm" onClick={() => setAdminFormOpen((open) => !open)}>{adminFormOpen ? 'Close form' : 'Create admin'}</button></div>
          </div>
          {adminFormOpen && <form className="pw-card-subtle p-3 p-lg-4 mb-4" onSubmit={async (event) => { event.preventDefault(); setAdminSaving(true); try { await onCreateAdmin(adminForm); setAdminForm({ username: '', email: '', first_name: '', last_name: '', password: '' }); setAdminFormOpen(false); setAdminNotice('Admin account created. They can now sign in using the Admin option.'); } catch (error) { setAdminNotice(error.message); } finally { setAdminSaving(false); } }}><h3 className="h6 fw-bold">Create an administrator account</h3><p className="small text-secondary">The new administrator can sign in through the custom Admin login with their username and password.</p><div className="row g-3"><label className="col-12 col-md-6 small fw-semibold">Username<input required maxLength="150" value={adminForm.username} onChange={(event) => setAdminForm({ ...adminForm, username: event.target.value })} className="form-control mt-1" /></label><label className="col-12 col-md-6 small fw-semibold">Email<input required type="email" value={adminForm.email} onChange={(event) => setAdminForm({ ...adminForm, email: event.target.value })} className="form-control mt-1" /></label><label className="col-12 col-md-6 small fw-semibold">First name<input value={adminForm.first_name} onChange={(event) => setAdminForm({ ...adminForm, first_name: event.target.value })} className="form-control mt-1" /></label><label className="col-12 col-md-6 small fw-semibold">Last name<input value={adminForm.last_name} onChange={(event) => setAdminForm({ ...adminForm, last_name: event.target.value })} className="form-control mt-1" /></label><label className="col-12 col-md-6 small fw-semibold">Temporary password<input required type="password" minLength="8" value={adminForm.password} onChange={(event) => setAdminForm({ ...adminForm, password: event.target.value })} className="form-control mt-1" /></label></div><button type="submit" disabled={adminSaving} className="btn btn-pw-primary btn-sm mt-3">{adminSaving ? 'Creating...' : 'Create admin account'}</button></form>}
          <div className="row g-3 mb-4">
            {roleCategories.map((role) => <div className="col-6 col-lg-3" key={role.id}><button type="button" onClick={() => setUserCategory(userCategory === role.id ? 'ALL' : role.id)} aria-pressed={userCategory === role.id} className={`pw-card-subtle p-3 p-lg-4 text-start w-100 h-100 ${userCategory === role.id ? 'border-primary' : ''}`}><span className="small fw-semibold text-secondary d-block">{role.label}</span><span className="h2 fw-bold text-dark d-block mb-0 mt-1">{userCounts[role.id] || 0}</span></button></div>)}
          </div>
          <div className="d-flex flex-column flex-md-row gap-2 mb-3">
            <label className="visually-hidden" htmlFor="admin-user-category">Filter users by category</label>
            <select id="admin-user-category" value={userCategory} onChange={(event) => setUserCategory(event.target.value)} className="form-select" style={{ maxWidth: '240px' }}><option value="ALL">All categories</option>{roleCategories.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}</select>
            <label className="visually-hidden" htmlFor="admin-user-search">Search users</label>
            <input id="admin-user-search" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} className="form-control" placeholder="Search name, email, or destination" />
          </div>
          <div className="table-responsive border rounded-3">
            <table className="table table-hover align-middle mb-0"><thead className="table-light"><tr><th scope="col">User</th><th scope="col">Category</th><th scope="col">Destination</th><th scope="col">Verification</th><th scope="col">Joined</th></tr></thead><tbody>
              {filteredUsers.slice(0, 100).map((user) => <tr key={user.id}><td><span className="fw-semibold d-block">{user.name}</span><span className="small text-secondary">{user.email || user.username}</span></td><td>{user.role}</td><td>{user.hubName || '—'}</td><td>{['TOUR_GUIDE', 'BOAT_CAPTAIN'].includes(user.roleCode) ? <span className={`badge ${user.verified ? 'text-bg-success' : 'text-bg-warning'}`}>{user.verified ? 'Verified' : user.kycStatus || 'Pending'}</span> : <span className="text-secondary">—</span>}</td><td className="text-nowrap">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td></tr>)}
              {filteredUsers.length === 0 && <tr><td colSpan="5" className="text-center text-secondary py-4">No users match this filter.</td></tr>}
            </tbody></table>
          </div>
          {filteredUsers.length > 100 && <p className="small text-secondary mt-2 mb-0">Showing 100 of {filteredUsers.length} matching accounts. Refine the search to see a specific user.</p>}
        </section>

        <div className="row g-3">
          <section className="col-12 col-lg-6">
            <div className="pw-card p-4 h-100 d-flex flex-column gap-3">
              <div><h2 className="h5 fw-bold mb-1">Payment &amp; conservation ledger</h2><p className="small text-secondary mb-0">Successful M-Pesa receipts and recorded revenue allocations.</p></div>
              <div className="row g-2 small">
                <div className="col-6"><div className="pw-card-subtle p-3">Successful GMV<strong className="d-block fs-5">KES {Number(stats?.total_gmv_kes || 0).toLocaleString()}</strong></div></div>
                <div className="col-6"><div className="pw-card-subtle p-3">Operator share<strong className="d-block fs-5">KES {providerKes.toLocaleString()}</strong></div></div>
                <div className="col-6"><div className="pw-card-subtle p-3">BMU conservation<strong className="d-block fs-5">KES {bmuKes.toLocaleString()}</strong></div></div>
                <div className="col-6"><div className="pw-card-subtle p-3">CFA community<strong className="d-block fs-5">KES {cfaKes.toLocaleString()}</strong></div></div>
              </div>
              <button type="button" className="btn btn-pw-secondary btn-sm align-self-start" onClick={() => {
                const rows = [['Metric', 'KES'], ['Successful GMV', stats?.total_gmv_kes || 0], ['Operator share', stats?.provider_payouts_kes || 0], ['BMU conservation', stats?.bmu_conservation_kes || 0], ['CFA community', stats?.cfa_community_kes || 0]];
                const blob = new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv' });
                const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'pwanieco-financial-impact.csv'; link.click(); URL.revokeObjectURL(url);
              }}>Download financial &amp; impact summary</button>
              <div className="border-top pt-3">
                <h3 className="h6 fw-bold">Revenue split rules</h3>
                <div className="row g-2">
                  {['provider', 'bmu', 'cfa', 'platform'].map((key) => <label className="col-6 small" key={key}>{({ provider: 'Operator', bmu: 'BMU', cfa: 'CFA', platform: 'Platform' })[key]} %<input type="number" min="0" max="100" className="form-control form-control-sm" value={(splitForm || revenueSplit)[key] ?? 0} onChange={(e) => setSplitForm({ ...(splitForm || revenueSplit), [key]: Number(e.target.value) })} /></label>)}
                </div>
                <p className="small text-secondary mt-2 mb-2">Percentages must total 100. Updates apply to future successful payments.</p>
                <button type="button" className="btn btn-pw-primary btn-sm" onClick={async () => { try { const saved = await onSaveRevenueSplit({ provider_percent: (splitForm || revenueSplit).provider, bmu_percent: (splitForm || revenueSplit).bmu, cfa_percent: (splitForm || revenueSplit).cfa, platform_percent: (splitForm || revenueSplit).platform }); setSplitForm(null); setAdminNotice(`Revenue split saved: ${saved.total_percent}% allocated.`); } catch (err) { setAdminNotice(err.message); } }}>Save split rules</button>
              </div>
            </div>
          </section>
          <section className="col-12 col-lg-6">
            <div className="pw-card p-4 h-100 d-flex flex-column gap-3">
              <div><h2 className="h5 fw-bold mb-1">Booking disputes</h2><p className="small text-secondary mb-0">Review reports and record the resolution.</p></div>
              {complaints.length === 0 && <p className="small text-secondary mb-0">No disputes reported.</p>}
              {complaints.slice(0, 8).map((item) => <article key={item.id} className="border rounded-3 p-3"><div className="d-flex justify-content-between gap-2"><strong className="small">{item.subject}</strong><span className="badge text-bg-light">{item.status}</span></div><p className="small text-secondary my-1">{item.reporter_username} · Booking {item.booking || '—'}</p><p className="small mb-2">{item.description}</p><textarea aria-label="Admin resolution notes" className="form-control form-control-sm mb-2" defaultValue={item.admin_notes} placeholder="Resolution notes" onBlur={(e) => { item._draftNotes = e.target.value; }} /><div className="d-flex gap-2"><button className="btn btn-pw-secondary btn-sm" type="button" onClick={async () => { try { await onResolveComplaint(item.id, { status: 'INVESTIGATING', admin_notes: item._draftNotes ?? item.admin_notes }); setAdminNotice('Dispute moved to investigation.'); } catch (err) { setAdminNotice(err.message); } }}>Investigating</button><button className="btn btn-pw-primary btn-sm" type="button" onClick={async () => { try { await onResolveComplaint(item.id, { status: 'RESOLVED', admin_notes: item._draftNotes ?? item.admin_notes }); setAdminNotice('Dispute marked resolved.'); } catch (err) { setAdminNotice(err.message); } }}>Resolve</button></div></article>)}
            </div>
          </section>
          <section className="col-12">
            <div className="pw-card p-4 d-flex flex-column gap-3"><div><h2 className="h5 fw-bold mb-1">Marketplace listing review</h2><p className="small text-secondary mb-0">Approve listings before they appear to tourists.</p></div>
              {experiences.filter((item) => !item.is_approved_by_admin).length === 0 && <p className="small text-secondary mb-0">All current listings are approved.</p>}
              {experiences.filter((item) => !item.is_approved_by_admin).map((item) => <article key={item.id} className="border rounded-3 p-3 d-flex flex-wrap align-items-center justify-content-between gap-3"><div><strong>{item.title}</strong><p className="small text-secondary mb-0">{item.provider_name} · {item.hub_name} · {item.category} · KES {Number(item.price_kes).toLocaleString()}</p><p className="small mb-0">{item.description}</p></div><button type="button" className="btn btn-pw-primary btn-sm" onClick={async () => { try { await onModerateExperience(item.id, true); setAdminNotice('Listing approved.'); } catch (err) { setAdminNotice(err.message); } }}>Approve listing</button></article>)}
            </div>
          </section>
          {adminNotice && <div className="col-12"><div className="alert alert-info py-2 mb-0" role="status">{adminNotice}</div></div>}
        </div>

        {/* Metrics Row */}
        <div className="row g-3">
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4 h-100">
              <span className="small fw-semibold text-secondary d-block">Total Bookings</span>
              <span className="h2 fw-bold text-dark tabular-nums mt-1 d-block mb-0">
                {stats?.total_bookings ?? 0}
              </span>
              <SparkBars
                values={(stats?.bookings_by_day || []).map((d) => d.bookings)}
                label={stats?.bookings_by_day?.length ? 'Bookings per day, last 14 days' : undefined}
              />
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4 h-100">
              <span className="small fw-semibold text-secondary d-block">AI Allocated Bookings</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {stats?.ai_allocated_bookings ?? 0}
              </span>
              <ShareBar pct={aiAllocatedPct} />
              <span className="small text-secondary">{aiAllocatedPct}% of all bookings allocated by the optimizer</span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4 h-100">
              <span className="small fw-semibold text-secondary d-block">Pending Verifications</span>
              <span className="h2 fw-bold tabular-nums mt-1 d-block mb-0" style={{ color: '#C2410C' }}>
                {pendingCount}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4 h-100">
              <span className="small fw-semibold text-secondary d-block">BMU &amp; CFA Contributions</span>
              <span className="h2 fw-bold text-success tabular-nums mt-1 d-block mb-0">
                KES {communityPool.toLocaleString()}
              </span>
              {splitTotal > 0 ? (
                <>
                  <div className="d-flex mt-3 rounded overflow-hidden" style={{ height: '0.65rem' }} aria-hidden="true">
                    <div style={{ width: `${(providerKes / splitTotal) * 100}%`, background: '#1D4ED8' }} />
                    <div style={{ width: `${(bmuKes / splitTotal) * 100}%`, background: '#15803D' }} />
                    <div style={{ width: `${(cfaKes / splitTotal) * 100}%`, background: '#00A6A6' }} />
                  </div>
                  <div className="small text-secondary mt-1">
                    Revenue split — provider KES {providerKes.toLocaleString()} · BMU KES {bmuKes.toLocaleString()} · CFA KES {cfaKes.toLocaleString()}
                  </div>
                </>
              ) : (
                <span className="small text-secondary">No successful payments split yet.</span>
              )}
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4 h-100">
              <span className="small fw-semibold text-secondary d-block">AI Dispatch Acceptance Rate</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {acceptancePct == null ? '—' : `${acceptancePct}%`}
              </span>
              <ShareBar pct={acceptancePct ?? 0} />
              <span className="small text-secondary">{stats?.ai_dispatch_accepted_count ?? 0} accepted from {stats?.ai_dispatch_decided_count ?? 0} provider decisions</span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4 h-100">
              <span className="small fw-semibold text-secondary d-block">Avg. AI Time to Assign</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {formatDuration(stats?.average_ai_time_to_assign_seconds)}
              </span>
              <span className="small text-secondary">Booking created to provider acceptance</span>
              <SparkBars
                values={(stats?.bookings_by_day || []).map((d) => d.gmv_kes)}
                color="#15803D"
                height={26}
                label={stats?.bookings_by_day?.length ? 'Successful M-Pesa GMV per day (KES), last 14 days' : undefined}
              />
            </div>
          </div>
        </div>

        {/* Live Demand Heatmap */}
        <section className="pw-card p-4 d-flex flex-column gap-3">
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <h2 className="h5 fw-bold mb-1">Live Coastal Demand Heatmap &amp; Regional Shortages</h2>
              <p className="small text-secondary mb-0">
                Tile color deepens with the demand index · Balanced = healthy capacity · Busy = high booking velocity · Shortage = vessel/guide overflow alert
              </p>
            </div>
            <div className="d-inline-flex p-1 rounded-3 border bg-light align-self-start">
              {[
                { id: 'all', label: 'All Hubs' },
                { id: 'alert', label: 'Shortage / Busy' },
                { id: 'healthy', label: 'Balanced' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHubFilter(tab.id)}
                  className={`btn btn-sm fw-semibold text-nowrap ${
                    hubFilter === tab.id ? 'btn-pw-primary' : 'btn-link text-secondary text-decoration-none'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleHeatmap.length === 0 ? (
            <p className="small text-secondary mb-0">No demand data for this filter yet.</p>
          ) : (
            <div className="row g-3">
              {visibleHeatmap.map((item) => (
                <div key={item.id} className="col-12 col-sm-6 col-lg-4">
                  <div className="rounded-3 border p-3 h-100" style={heatStyle(item.bookedPct, item.level)}>
                    <div className="d-flex align-items-start justify-content-between gap-2">
                      <h3 className="h6 fw-bold mb-0">{item.hub}</h3>
                      <span className={`small fw-semibold px-3 py-1 rounded-2 text-nowrap ${getStatusClass(item.level)}`}>
                        {LEVEL_LABELS[item.label] || item.label}
                      </span>
                    </div>
                    <div className="d-flex align-items-end gap-2 mt-2">
                      <span className="fw-bold tabular-nums" style={{ fontSize: '1.9rem', lineHeight: 1 }}>
                        {item.bookedPct}%
                      </span>
                      <span className="small fw-semibold text-secondary pb-1">demand index</span>
                    </div>
                    <div className="progress mt-2" style={{ height: '0.45rem' }} aria-hidden="true">
                      <div
                        className="progress-bar"
                        style={{ width: `${Math.min(100, item.bookedPct)}%`, background: `rgba(${LEVEL_RGB[item.level]}, 0.85)` }}
                      />
                    </div>
                    <p className="small text-secondary mb-0 mt-2 tabular-nums">
                      {item.boats} boats · {item.guides ?? '—'} guides
                      {item.openRequests != null ? ` · ${item.openRequests} open requests` : ''}
                      {item.predictedBookings != null ? ` · ~${item.predictedBookings} bookings next 7d` : ''}
                    </p>
                    {item.recommendation && (
                      <p className="small mb-0 mt-1 d-flex gap-1">
                        <span className="material-symbols-outlined" style={{ fontSize: '1rem' }} aria-hidden="true">auto_awesome</span>
                        <span className="fst-italic">{item.recommendation}</span>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="d-flex flex-wrap gap-3 small text-secondary" aria-hidden="true">
            <span className="d-inline-flex align-items-center gap-1">
              <span className="rounded-1" style={{ width: '0.8rem', height: '0.8rem', background: `rgba(${LEVEL_RGB.green}, 0.55)`, display: 'inline-block' }} />
              Balanced
            </span>
            <span className="d-inline-flex align-items-center gap-1">
              <span className="rounded-1" style={{ width: '0.8rem', height: '0.8rem', background: `rgba(${LEVEL_RGB.yellow}, 0.55)`, display: 'inline-block' }} />
              Rising / Busy
            </span>
            <span className="d-inline-flex align-items-center gap-1">
              <span className="rounded-1" style={{ width: '0.8rem', height: '0.8rem', background: `rgba(${LEVEL_RGB.red}, 0.55)`, display: 'inline-block' }} />
              Shortage
            </span>
          </div>
        </section>

        {/* AI Redistribution & Verifications */}
        <div className="row g-4 align-items-stretch">
          <section className="col-12 col-lg-6 d-flex">
            <div className="pw-card p-4 d-flex flex-column gap-3 w-100">
              <h2 className="h5 fw-bold mb-0">AI Redistribution — Live Dispatch Queue</h2>
              {shortageHubs.length > 0 && (
                <p className="small text-secondary mb-0">
                  Shortage pressure right now:{' '}
                  <span className="fw-semibold text-danger">{shortageHubs.map((h) => h.hub).join(', ')}</span>
                </p>
              )}
              <div className="pw-card-subtle p-3 d-flex flex-column gap-3">
                {pendingDispatches.length === 0 ? (
                  <p className="small text-secondary mb-0">
                    No pending dispatches right now — new bookings are matched automatically by the OR-Tools optimizer.
                  </p>
                ) : (
                  <>
                    <span className="small fw-semibold text-primary d-block">
                      {pendingDispatches.length} pending provider dispatch{pendingDispatches.length === 1 ? '' : 'es'} awaiting response
                    </span>
                    {pendingDispatches.slice(0, 4).map((dispatch) => (
                      <div key={dispatch.id} className="d-flex flex-column gap-1">
                        <span className="small fw-semibold">{dispatch.title}</span>
                        <span className="small text-secondary">{dispatch.schedule}</span>
                        <span className="small text-secondary">{dispatch.badge}</span>
                      </div>
                    ))}
                    {pendingDispatches.length > 4 && (
                      <span className="small text-secondary">+ {pendingDispatches.length - 4} more in the provider queues</span>
                    )}
                  </>
                )}
                <div>
                  <button
                    type="button"
                    disabled={dispatched}
                    onClick={() => Promise.resolve(onApproveDispatch()).catch((err) => window.alert(err.message))}
                    className={`btn btn-sm ${dispatched ? 'btn-pw-success' : 'btn-pw-primary'}`}
                  >
                    {dispatched ? 'Dispatch Notifications Sent' : 'Approve AI Dispatch'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="col-12 col-lg-6 d-flex">
            <div className="pw-card p-4 d-flex flex-column gap-3 w-100">
              <h2 className="h5 fw-bold mb-0">Verify Tour Guides, Captains &amp; Vessels</h2>
              <div className="d-flex flex-column gap-2">
                {verifications.length === 0 && <p className="small text-secondary mb-0">No provider accounts are in the verification queue.</p>}
                {verifications.map((ver) => (
                  <div
                    key={ver.id}
                    className="p-3 rounded-3 border d-flex align-items-center justify-content-between gap-3"
                  >
                    <div>
                      <h3 className="h6 fw-bold mb-0">{ver.name}</h3>
                      <p className="small text-secondary mb-0">{ver.role} · {ver.docs}</p>
                      <p className="small text-secondary mb-0">KMA: {ver.credentials?.kma_certificate_number || '—'} · TRA: {ver.credentials?.guiding_license || '—'} · BMU: {ver.credentials?.bmu_endorsement_ref || '—'} · Vessel: {ver.credentials?.vessel_registration || '—'}</p>
                      <p className="small mb-0">Safety gear: {ver.credentials?.safety_gear_certified ? 'Certified' : 'Not certified'}{ver.documents?.length ? ` · Uploaded: ${ver.documents.map((doc) => doc.doc_type_display).join(', ')}` : ''}</p>
                      {ver.documents?.length > 0 && <div className="d-flex flex-wrap gap-2 mt-1">{ver.documents.map((doc) => <button key={doc.doc_type} type="button" className="btn btn-link btn-sm p-0" onClick={() => downloadKycDocument(ver.userId, doc.doc_type, doc.original_filename).catch((err) => window.alert(err.message))}>Review {doc.doc_type_display}</button>)}</div>}
                      {!ver.verified && <label className="small d-flex align-items-center gap-2 mt-1"><input type="checkbox" checked={Boolean(gearChecks[ver.id])} onChange={(event) => setGearChecks((current) => ({ ...current, [ver.id]: event.target.checked }))} /> I inspected and confirmed required safety gear</label>}
                      {ver.missingDocuments?.length > 0 && <p className="small text-danger mb-0">Missing: {ver.missingDocuments.join(', ')}</p>}
                    </div>
                    <div className="d-flex flex-column gap-2 flex-shrink-0">
                      <button
                        type="button"
                        disabled={ver.verified || ver.missingDocuments?.length > 0 || !gearChecks[ver.id]}
                        onClick={() => Promise.resolve(onVerifyProvider(ver.id, Boolean(gearChecks[ver.id]))).catch((err) => window.alert(err.message))}
                        className={`btn btn-sm ${ver.verified ? 'btn-pw-success' : 'btn-pw-primary'}`}
                      >
                        {ver.verified ? 'Verified' : ver.missingDocuments?.length ? 'Documents needed' : !gearChecks[ver.id] ? 'Confirm gear first' : 'Verify & award badge'}
                      </button>
                      {!ver.verified && <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => { const reason = window.prompt('Reason for rejecting this provider verification:'); if (reason?.trim()) Promise.resolve(onVerifyProvider(ver.id, false, reason.trim())).catch((err) => window.alert(err.message)); }}>Reject</button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
        <section className="pw-card p-4 d-flex flex-column gap-3">
          <div>
            <h2 className="h5 fw-bold mb-1">Recent provider verification decisions</h2>
            <p className="small text-secondary mb-0">Latest admin actions, with decision reasons where provided.</p>
          </div>
          {auditLog.length === 0 ? (
            <p className="small text-secondary mb-0">No verification decisions have been recorded yet.</p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {auditLog.map((entry) => (
                <article key={entry.id} className="border rounded-3 p-3">
                  <div className="d-flex flex-wrap justify-content-between gap-2">
                    <span className="fw-semibold">{entry.provider_username} · {entry.provider_role.replace('_', ' ')}</span>
                    <span className={`badge ${entry.decision === 'VERIFIED' ? 'text-bg-success' : entry.decision === 'REJECTED' ? 'text-bg-danger' : 'text-bg-secondary'}`}>{entry.decision}</span>
                  </div>
                  <p className="small text-secondary mb-1">By {entry.admin_username} · {new Date(entry.created_at).toLocaleString()} · {entry.previous_kyc_status} → {entry.new_kyc_status}</p>
                  {entry.reason && <p className="small mb-0">Reason: {entry.reason}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
