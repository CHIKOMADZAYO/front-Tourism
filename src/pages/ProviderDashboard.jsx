import { useMemo, useState } from 'react';
import { downloadKycDocument } from '../api/client';

const dateValue = (date) => date ? new Date(`${date}T00:00:00`) : null;
const formatKes = (amount) => `KES ${Number(amount || 0).toLocaleString()}`;

export default function ProviderDashboard({ proposals = [], confirmedProviderBookings = [], sessionUser, bookings = [], experiences = [], onAcceptProposal, onDeclineProposal, onDecideBooking, onCompleteBooking, onNavigate }) {
  const [scheduleFilter, setScheduleFilter] = useState('upcoming');
  const isCaptain = sessionUser?.role === 'BOAT_CAPTAIN';
  const roleLabel = isCaptain ? 'Boat captain' : 'Tour guide';
  const pendingProposals = proposals.filter((proposal) => proposal.status === 'pending');
  const bookingRequests = bookings.filter((booking) => booking.bookingStatus === 'PENDING_PROVIDER');
  const [busyBookingId, setBusyBookingId] = useState(null);
  const respondToBooking = async (booking, decision) => {
    setBusyBookingId(booking.backendId);
    try { await onDecideBooking(booking.backendId, decision); }
    catch (error) { window.alert(error.message); }
    finally { setBusyBookingId(null); }
  };
  const markComplete = async (booking) => {
    setBusyBookingId(booking.backendId);
    try { await onCompleteBooking(booking.backendId); }
    catch (error) { window.alert(error.message); }
    finally { setBusyBookingId(null); }
  };
  const schedule = useMemo(() => [...confirmedProviderBookings]
    .filter((booking) => scheduleFilter === 'all' || (scheduleFilter === 'upcoming' ? ['CONFIRMED', 'CHECKED_IN'].includes(booking.status) : booking.status === 'COMPLETED'))
    .sort((a, b) => (dateValue(a.date)?.getTime() || 0) - (dateValue(b.date)?.getTime() || 0)), [confirmedProviderBookings, scheduleFilter]);
  const listedSchedule = useMemo(() => bookings
    .filter((booking) => ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(booking.bookingStatus))
    .filter((booking) => scheduleFilter === 'all' || (scheduleFilter === 'upcoming' ? ['CONFIRMED', 'CHECKED_IN'].includes(booking.bookingStatus) : booking.bookingStatus === 'COMPLETED'))
    .sort((a, b) => (dateValue(a.date)?.getTime() || 0) - (dateValue(b.date)?.getTime() || 0)), [bookings, scheduleFilter]);
  const paidBookings = bookings.filter((booking) => booking.bookingStatus === 'CONFIRMED' || booking.bookingStatus === 'CHECKED_IN' || booking.bookingStatus === 'COMPLETED');
  const earnedKes = paidBookings.reduce((sum, booking) => sum + Number(booking.providerPayoutKes || 0), 0);
  const completedBookings = bookings.filter((booking) => booking.bookingStatus === 'COMPLETED').length;
  const pendingVerification = !sessionUser?.user?.is_verified;
  const profile = sessionUser?.user?.provider_profile || sessionUser?.user?.provider_credentials || {};

  return (
    <main className="bg-light py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4">
        <header className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          <div>
            <p className="small fw-semibold text-primary mb-1">PROVIDER WORKSPACE · {roleLabel.toUpperCase()}</p>
            <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>Good to see you, {sessionUser?.name || 'provider'}</h1>
            <p className="text-secondary mb-0">Review requests, prepare for upcoming trips, and track recorded payouts.</p>
          </div>
          <button type="button" onClick={() => onNavigate('provider-experiences')} className="btn btn-pw-primary text-nowrap">Manage experiences</button>
        </header>

        {pendingVerification && <section className="pw-card p-4 border-start border-4 border-warning d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3"><div><h2 className="h5 fw-bold mb-1">Finish provider verification</h2><p className="small text-secondary mb-0">Complete your account review to make eligible experiences bookable.</p></div><button type="button" onClick={() => onNavigate('provider-onboarding')} className="btn btn-pw-primary btn-sm">Continue verification</button></section>}

        <section className="row g-3" aria-label="Provider activity summary">
          <div className="col-12 col-sm-6 col-lg-3"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary">Requests needing response</span><strong className="h2 d-block mt-2 mb-0 text-primary">{pendingProposals.length + bookingRequests.length}</strong></div></div>
          <div className="col-12 col-sm-6 col-lg-3"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary">Upcoming confirmed trips</span><strong className="h2 d-block mt-2 mb-0">{confirmedProviderBookings.filter((booking) => ['CONFIRMED', 'CHECKED_IN'].includes(booking.status)).length}</strong></div></div>
          <div className="col-12 col-sm-6 col-lg-3"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary">Recorded provider payouts</span><strong className="h2 d-block mt-2 mb-0 text-success">{formatKes(earnedKes)}</strong><span className="small text-secondary">From successful payments with recorded allocations</span></div></div>
          <div className="col-12 col-sm-6 col-lg-3"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary">Completed trips</span><strong className="h2 d-block mt-2 mb-0">{completedBookings}</strong></div></div>
        </section>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-7 d-flex flex-column gap-4">
            <section className="pw-card p-4 d-flex flex-column gap-3" aria-labelledby="requests-heading">
              <div className="d-flex justify-content-between align-items-start gap-3"><div><p className="small fw-bold text-primary mb-1">ACTION REQUIRED</p><h2 id="requests-heading" className="h4 fw-bold mb-1">Requests and dispatch proposals</h2><p className="small text-secondary mb-0">Review the trip and payout details before responding.</p></div><span className="badge text-bg-warning">{pendingProposals.length + bookingRequests.length} pending</span></div>
              {proposals.length === 0 ? <div className="pw-card-subtle p-4 text-center"><p className="fw-semibold mb-1">No dispatch requests right now</p><p className="small text-secondary mb-0">New proposals will appear here when they’re sent to your account.</p></div> : proposals.map((proposal) => <article key={proposal.id} className="pw-card-subtle p-3"><div className="d-flex flex-column flex-sm-row justify-content-between gap-3"><div className="min-w-0"><span className="small fw-semibold text-primary">{proposal.badge}</span><h3 className="h6 fw-bold mt-1 mb-1">{proposal.title}</h3><p className="small text-secondary mb-1">{proposal.schedule}</p>{proposal.touristName && <p className="small text-secondary mb-0">Booking reference: {proposal.touristName}</p>}</div><div className="d-flex align-items-start gap-2 flex-shrink-0">{proposal.status === 'pending' ? <><button type="button" onClick={() => Promise.resolve(onAcceptProposal(proposal.id)).catch((error) => window.alert(error.message))} className="btn btn-pw-primary btn-sm">Accept</button><button type="button" onClick={() => Promise.resolve(onDeclineProposal(proposal.id)).catch((error) => window.alert(error.message))} className="btn btn-pw-secondary btn-sm">Decline</button></> : <span className={`badge ${proposal.status === 'accepted' ? 'text-bg-success' : 'text-bg-secondary'}`}>{proposal.status}</span>}</div></div></article>)}
              {bookingRequests.length === 0 ? <p className="small text-secondary mb-0">No direct booking requests to review.</p> : bookingRequests.map((booking) => <article key={booking.backendId} className="pw-card-subtle p-3"><div className="d-flex flex-column flex-sm-row justify-content-between gap-3"><div><span className="small fw-semibold text-primary">Booking {booking.id}</span><h3 className="h6 fw-bold mt-1 mb-1">{booking.serviceTitle}</h3><p className="small text-secondary mb-1">{booking.touristName} · {booking.guests} guests · {booking.date}</p><p className="small text-secondary mb-0">Total {formatKes(booking.totalKes)}. The tourist pays a deposit after you approve.</p></div><div className="d-flex align-items-start gap-2"><button type="button" disabled={busyBookingId === booking.backendId} onClick={() => respondToBooking(booking, 'APPROVE')} className="btn btn-pw-primary btn-sm">Approve</button><button type="button" disabled={busyBookingId === booking.backendId} onClick={() => respondToBooking(booking, 'REJECT')} className="btn btn-pw-secondary btn-sm">Decline</button></div></div></article>)}
            </section>

            <section className="pw-card p-4 d-flex flex-column gap-3" aria-labelledby="schedule-heading">
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-end gap-2"><div><p className="small fw-bold text-primary mb-1">TRIP PLANNING</p><h2 id="schedule-heading" className="h4 fw-bold mb-0">Booking schedule</h2></div><label className="visually-hidden" htmlFor="schedule-filter">Filter schedule</label><select id="schedule-filter" className="form-select form-select-sm" style={{ maxWidth: 180 }} value={scheduleFilter} onChange={(event) => setScheduleFilter(event.target.value)}><option value="upcoming">Upcoming</option><option value="completed">Completed</option><option value="all">All confirmed trips</option></select></div>
              {listedSchedule.length === 0 ? <div className="pw-card-subtle p-4 text-center"><p className="fw-semibold mb-1">No trips in this view</p><p className="small text-secondary mb-0">Confirmed bookings will appear here with their schedule and meeting details.</p></div> : listedSchedule.map((booking) => <article key={booking.backendId} className="border rounded-3 p-3"><div className="d-flex flex-column flex-sm-row justify-content-between gap-3"><div><div className="d-flex flex-wrap align-items-center gap-2"><span className="font-mono-code small fw-semibold text-primary">{booking.id}</span><span className={`badge ${booking.bookingStatus === 'COMPLETED' ? 'text-bg-secondary' : 'text-bg-success'}`}>{booking.bookingStatus === 'CHECKED_IN' ? 'Checked in' : booking.bookingStatus === 'COMPLETED' ? 'Completed' : 'Confirmed'}</span></div><h3 className="h6 fw-bold mt-2 mb-1">{booking.serviceTitle}</h3><p className="small text-secondary mb-1">{booking.touristName} · {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}</p><p className="small text-secondary mb-0">{[booking.date, booking.timeSlot, booking.jetty].filter(Boolean).join(' · ')}</p></div><div className="d-flex flex-column align-items-sm-end gap-2"><span className="small fw-semibold">{formatKes(booking.totalKes)}</span>{booking.whatsapp && <a href={`https://wa.me/${booking.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-pw-success btn-sm">Message guest</a>}{booking.bookingStatus !== 'COMPLETED' && <button type="button" disabled={busyBookingId === booking.backendId} onClick={() => markComplete(booking)} className="btn btn-pw-secondary btn-sm">Mark experience complete</button>}</div></div></article>)}
            </section>
          </div>

          <aside className="col-12 col-lg-5 d-flex flex-column gap-4">
            <section className="pw-card p-4 d-flex flex-column gap-3"><div><p className="small fw-bold text-primary mb-1">YOUR LISTINGS</p><h2 className="h5 fw-bold mb-1">Experiences</h2><p className="small text-secondary mb-0">Manage the services shown to travellers.</p></div><div className="d-flex justify-content-between"><span className="text-secondary">Total experiences</span><strong>{experiences.length}</strong></div><div className="d-flex justify-content-between"><span className="text-secondary">Active listings</span><strong>{experiences.filter((item) => item.is_active).length}</strong></div><button type="button" onClick={() => onNavigate('provider-experiences')} className="btn btn-pw-secondary btn-sm align-self-start">Manage listings</button></section>

            <section className="pw-card p-4 d-flex flex-column gap-3"><div><p className="small fw-bold text-primary mb-1">ACCOUNT DETAILS</p><h2 className="h5 fw-bold mb-0">{isCaptain ? 'Vessel and safety' : 'Guide profile'}</h2></div>{isCaptain ? <><Detail label="Vessel" value={profile.vessel_name || profile.vessel_registration} /><Detail label="Registration" value={profile.vessel_registration} /><Detail label="KMA permit" value={profile.kma_certificate_number} /><Detail label="Safety gear" value={profile.safety_gear_certified === true ? 'Certified' : profile.safety_gear_certified === false ? 'Not certified' : ''} /></> : <><Detail label="TRA licence" value={profile.guiding_license} /><Detail label="Destination" value={sessionUser?.user?.hub_name || sessionUser?.user?.coastal_hub} /><Detail label="Verification" value={sessionUser?.user?.is_verified ? 'Verified' : 'Pending'} /></>}{sessionUser?.user?.kyc_documents?.length > 0 && <div className="d-flex flex-wrap gap-2">{sessionUser.user.kyc_documents.map((document) => <button key={document.doc_type} type="button" className="btn btn-link btn-sm p-0" onClick={() => downloadKycDocument(sessionUser.user.id, document.doc_type, document.original_filename).catch((error) => window.alert(error.message))}>View {document.doc_type_display}</button>)}</div>}{pendingVerification && <button type="button" onClick={() => onNavigate('provider-onboarding')} className="btn btn-pw-secondary btn-sm align-self-start">Update verification details</button>}</section>

            <section className="pw-card p-4 d-flex flex-column gap-2"><p className="small fw-bold text-primary mb-0">PAYOUT BREAKDOWN</p><h2 className="h5 fw-bold mb-2">Recorded allocations</h2><div className="d-flex justify-content-between small"><span className="text-secondary">Provider share</span><strong>{formatKes(earnedKes)}</strong></div><p className="small text-secondary mb-0">Only successful payments with recorded provider allocations are included.</p></section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Detail({ label, value }) {
  if (!value) return null;
  return <div className="d-flex justify-content-between gap-3 small"><span className="text-secondary">{label}</span><span className="fw-semibold text-end">{value}</span></div>;
}
