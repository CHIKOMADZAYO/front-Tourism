import { useState } from 'react';

const formatDuration = (seconds) => {
  if (seconds == null) return 'No data yet';
  const minutes = Math.round(Number(seconds) / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
};

export default function AdminDashboard({
  heatmap,
  verifications,
  stats,
  auditLog = [],
  dispatched,
  onApproveDispatch,
  onVerifyProvider,
  onNavigate,
}) {
  const [hubFilter, setHubFilter] = useState('all');

  const pendingCount = verifications.filter((v) => !v.verified).length;
  const communityPool = Number(stats?.bmu_conservation_kes || 0) + Number(stats?.cfa_community_kes || 0);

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
    <div className="bg-white py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4">
        {/* Title */}
        <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          <div>
            <p className="small fw-semibold text-primary mb-1">Administrator · Coastal Operations</p>
            <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              AI Demand &amp; Allocation Dashboard
            </h1>
            <p className="text-secondary mb-0">
              Monitor live coastal demand heatmaps, regional boat/guide shortages, AI redistribution, and M-Pesa revenue splits.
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

        {/* Metrics Row */}
        <div className="row g-3">
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">Total Bookings</span>
              <span className="h2 fw-bold text-dark tabular-nums mt-1 d-block mb-0">
                {stats?.total_bookings ?? 0}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">AI Allocated Bookings</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {stats?.ai_allocated_bookings ?? 0}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">Pending Verifications</span>
              <span className="h2 fw-bold tabular-nums mt-1 d-block mb-0" style={{ color: '#C2410C' }}>
                {pendingCount}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">BMU &amp; CFA Contributions</span>
              <span className="h2 fw-bold text-success tabular-nums mt-1 d-block mb-0">
                KES {communityPool.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">AI Dispatch Acceptance Rate</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {stats?.ai_dispatch_acceptance_rate_pct == null ? '—' : `${stats.ai_dispatch_acceptance_rate_pct}%`}
              </span>
              <span className="small text-secondary">{stats?.ai_dispatch_accepted_count ?? 0} accepted from {stats?.ai_dispatch_decided_count ?? 0} provider decisions</span>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">Avg. AI Time to Assign</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                {formatDuration(stats?.average_ai_time_to_assign_seconds)}
              </span>
              <span className="small text-secondary">Booking created to provider acceptance</span>
            </div>
          </div>
        </div>

        {/* Live Demand Heatmap */}
        <section className="pw-card p-4 d-flex flex-column gap-3">
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <h2 className="h5 fw-bold mb-1">Live Coastal Demand Heatmap &amp; Regional Shortages</h2>
              <p className="small text-secondary mb-0">
                Balanced = healthy capacity · Busy = high booking velocity · Shortage = vessel/guide overflow alert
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

          <div className="row g-3">
            {visibleHeatmap.map((item) => (
              <div key={item.id} className="col-12 col-sm-6 col-lg-4">
                <div className="p-3 rounded-3 border d-flex align-items-center justify-content-between gap-2">
                  <div>
                    <h3 className="h6 fw-bold mb-1">{item.hub}</h3>
                    <p className="small text-secondary mb-0 tabular-nums">
                      {item.boats} boats · {item.bookedPct}% booked
                    </p>
                  </div>
                  <span
                    className={`small fw-semibold px-3 py-1 rounded-2 text-nowrap ${getStatusClass(
                      item.level
                    )}`}
                  >
                    {item.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* AI Redistribution & Verifications */}
        <div className="row g-4 align-items-stretch">
          <section className="col-12 col-lg-6 d-flex">
            <div className="pw-card p-4 d-flex flex-column gap-3 w-100">
              <h2 className="h5 fw-bold mb-0">AI Redistribution Recommendations</h2>
              <div className="pw-card-subtle p-3 d-flex flex-column gap-3">
                <div>
                  <span className="small fw-semibold text-primary d-block">
                    OR-Tools Matchmaking Proposal
                  </span>
                  <h3 className="h6 fw-bold mb-1">Dispatch 3 Watamu Guides to Diani Overflow</h3>
                  <p className="small text-secondary mb-0">
                    14 unallocated sunset requests in Diani can be fulfilled within 25 min travel radius.
                  </p>
                </div>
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
                      {ver.missingDocuments?.length > 0 && <p className="small text-danger mb-0">Missing: {ver.missingDocuments.join(', ')}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={ver.verified || ver.missingDocuments?.length > 0}
                      onClick={() => Promise.resolve(onVerifyProvider(ver.id)).catch((err) => window.alert(err.message))}
                      className={`btn btn-sm flex-shrink-0 ${
                        ver.verified ? 'btn-pw-success' : 'btn-pw-primary'
                      }`}
                    >
                      {ver.verified ? 'Verified' : ver.missingDocuments?.length ? 'Documents needed' : 'Verify'}
                    </button>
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
