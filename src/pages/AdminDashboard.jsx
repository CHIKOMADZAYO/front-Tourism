import { useState } from 'react';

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
  stats,
  auditLog = [],
  dispatched,
  proposals = [],
  onApproveDispatch,
  onVerifyProvider,
  onNavigate,
}) {
  const [hubFilter, setHubFilter] = useState('all');

  const pendingCount = verifications.filter((v) => !v.verified).length;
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
