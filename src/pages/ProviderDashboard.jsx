import { useState } from 'react';
import { FALLBACK_REVENUE_SPLIT } from '../api/client';

export default function ProviderDashboard({
  proposals,
  confirmedProviderBookings,
  sessionUser,
  revenueSplit = FALLBACK_REVENUE_SPLIT,
  onAcceptProposal,
  onDeclineProposal,
  onNavigate,
}) {
  const [availableForDispatch, setAvailableForDispatch] = useState(true);

  const pendingProposals = proposals.filter((p) => p.status === 'pending');
  const acceptedPayout = proposals
    .filter((p) => p.status === 'accepted')
    .reduce((sum, p) => sum + p.payoutKes, 0);

  const basePayout = 73800 + acceptedPayout;
  const totalGross = Math.round(basePayout / (revenueSplit.provider / 100));
  const bmuCfaSplit = Math.round((totalGross * (revenueSplit.bmu + revenueSplit.cfa)) / 100);

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4">
        {/* Header */}
        <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          <div>
            <p className="small fw-semibold text-success mb-1">Verified Captain · Bahari Breeze Dhow</p>
            <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              Provider &amp; AI Dispatch Portal
            </h1>
            <p className="text-secondary mb-0">
              Manage AI demand alerts, accept or decline assignment proposals, track M-Pesa payouts, and coordinate via WhatsApp.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('provider-experiences')}
              className="btn btn-pw-secondary btn-sm text-nowrap"
            >
              Manage Experiences
            </button>
            <button
              type="button"
              onClick={() => setAvailableForDispatch((prev) => !prev)}
              className={`btn btn-sm text-nowrap ${
                availableForDispatch ? 'btn-pw-primary' : 'btn-pw-secondary'
              }`}
            >
              {availableForDispatch
                ? 'Status: Available for AI Dispatch'
                : 'Status: Paused (Manual Only)'}
            </button>
          </div>
        </div>

        {!sessionUser?.user?.is_verified && (
          <div className="alert alert-warning d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-0" role="alert">
            <span>
              <strong>Complete KYC verification to unlock experiences.</strong> Upload your ID and
              licence documents so an admin can verify your provider account.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('provider-onboarding')}
              className="btn btn-pw-primary btn-sm text-nowrap"
            >
              Upload KYC Documents
            </button>
          </div>
        )}

        {/* KPI Row */}
        <div className="row g-3">
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">AI Assignment Alerts</span>
              <span className="h3 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {pendingProposals.length} Pending
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">M-Pesa Net Payout ({revenueSplit.provider}%)</span>
              <span className="h3 fw-bold text-success tabular-nums mt-1 d-block mb-0">
                KES {basePayout.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">BMU &amp; CFA Split ({revenueSplit.community}%)</span>
              <span className="h3 fw-bold text-dark tabular-nums mt-1 d-block mb-0">
                KES {bmuCfaSplit.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">Verified Rating</span>
              <span className="h3 fw-bold text-dark tabular-nums mt-1 d-block mb-0">4.9 / 5.0</span>
            </div>
          </div>
        </div>

        <div className="row g-4 align-items-start">
          {/* Left: AI Demand Alerts & Confirmed Bookings */}
          <div className="col-12 col-lg-7 d-flex flex-column gap-4">
            <section className="pw-card p-4 d-flex flex-column gap-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">
                    auto_awesome
                  </span>
                  <h2 className="h5 fw-bold mb-0">AI Demand Alerts &amp; Assignment Matching</h2>
                </div>
                <span className="small fw-semibold px-2 py-1 rounded-2 pw-status-yellow">
                  Diani High Demand
                </span>
              </div>

              {proposals.map((prop) => (
                <article
                  key={prop.id}
                  className={`pw-card-subtle p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 ${
                    prop.status === 'declined' ? 'opacity-50' : ''
                  }`}
                >
                  <div>
                    <span className="small fw-semibold text-primary d-block">{prop.badge}</span>
                    <h3 className="h6 fw-bold mb-1">{prop.title}</h3>
                    <p className="small text-secondary mb-0 tabular-nums">{prop.schedule}</p>
                  </div>
                  <div className="d-flex align-items-center gap-2 flex-shrink-0">
                    {prop.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => Promise.resolve(onAcceptProposal(prop.id)).catch((err) => window.alert(err.message))}
                          className="btn btn-pw-primary btn-sm"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => Promise.resolve(onDeclineProposal(prop.id)).catch((err) => window.alert(err.message))}
                          className="btn btn-pw-secondary btn-sm"
                        >
                          Decline
                        </button>
                      </>
                    ) : prop.status === 'accepted' ? (
                      <span className="small fw-semibold px-3 py-1 rounded-2 pw-status-green">
                        Accepted
                      </span>
                    ) : (
                      <span className="small fw-semibold text-secondary">Declined</span>
                    )}
                  </div>
                </article>
              ))}
            </section>

            <section className="pw-card p-4 d-flex flex-column gap-3">
              <h2 className="h5 fw-bold mb-0">Confirmed Bookings &amp; WhatsApp Coordination</h2>

              {confirmedProviderBookings.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-3 border d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3"
                >
                  <div>
                    <span className="font-mono-code small fw-semibold text-primary">{item.id}</span>
                    <h3 className="h6 fw-bold mb-1">{item.title}</h3>
                    <p className="small text-secondary mb-0">{item.subtitle}</p>
                  </div>
                  {item.whatsapp ? (
                    <a
                      href={`https://wa.me/${item.whatsapp}?text=${encodeURIComponent(
                        `Jambo ${item.touristName}, confirming boarding details for ${item.id}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-pw-success btn-sm d-inline-flex align-items-center justify-content-center gap-2 flex-shrink-0"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }} aria-hidden="true">
                        chat
                      </span>
                      <span>WhatsApp Tourist</span>
                    </a>
                  ) : (
                    <span className="small text-secondary flex-shrink-0">No WhatsApp number on file</span>
                  )}
                </div>
              ))}
            </section>
          </div>

          {/* Right: Vessel Credentials & Community Split */}
          <aside className="col-12 col-lg-5 d-flex flex-column gap-4">
            <div className="pw-card p-4 d-flex flex-column gap-3">
              <h2 className="h5 fw-bold mb-0">Vessel Gear &amp; Credentials</h2>
              <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
                <li className="d-flex justify-content-between">
                  <span className="text-secondary">KMA Vessel Safety Cert</span>
                  <span className="fw-semibold text-success">Verified</span>
                </li>
                <li className="d-flex justify-content-between">
                  <span className="text-secondary">Life Jackets &amp; VHF Radio</span>
                  <span className="fw-semibold text-success tabular-nums">16 Sets Ready</span>
                </li>
                <li className="d-flex justify-content-between">
                  <span className="text-secondary">M-Pesa Till Settlement</span>
                  <span className="font-mono-code fw-semibold text-dark">{revenueSplit.provider}% Direct</span>
                </li>
              </ul>
            </div>

            <div className="pw-card p-4 d-flex flex-column gap-2">
              <h2 className="h5 fw-bold mb-1">Community Revenue Sharing</h2>
              <p className="small text-secondary mb-2">
                Every confirmed M-Pesa booking automatically splits conservation contributions to local coastal bodies:
              </p>
              <div className="d-flex justify-content-between small">
                <span className="text-secondary">Provider Payout</span>
                <span className="fw-bold text-primary tabular-nums">{revenueSplit.provider}%</span>
              </div>
              <div className="d-flex justify-content-between small">
                <span className="text-secondary">Beach Management Unit (BMU)</span>
                <span className="fw-semibold text-dark tabular-nums">{revenueSplit.bmu}%</span>
              </div>
              <div className="d-flex justify-content-between small">
                <span className="text-secondary">Community Forest Assoc. (CFA)</span>
                <span className="fw-semibold text-dark tabular-nums">{revenueSplit.cfa}%</span>
              </div>
              <div className="d-flex justify-content-between small">
                <span className="text-secondary">PwaniEco Platform</span>
                <span className="fw-semibold text-dark tabular-nums">{revenueSplit.platform}%</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
