import { useEffect, useMemo, useState } from 'react';
import { CoastalImage, QrPassSvg } from '../components/SharedUI';

const isUpcoming = (booking) => {
  const date = new Date(`${booking.date}T23:59:59`);
  return Number.isNaN(date.getTime()) || date >= new Date();
};

const statusLabel = (booking) => {
  const status = String(booking.status || '').toLowerCase();
  if (status.includes('cancel')) return 'Cancelled';
  if (status.includes('pending') || status.includes('await')) return 'Awaiting payment';
  return isUpcoming(booking) ? 'Confirmed Â· upcoming' : 'Completed';
};

export default function TouristDashboard({ bookings, sessionUser, onNavigate, onBookService, onMarkReviewed, onPayBooking, onCancelBooking, onRefreshBookings }) {
  const [itineraryModalBooking, setItineraryModalBooking] = useState(null);
  const [qrModalBooking, setQrModalBooking] = useState(null);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [tripFilter, setTripFilter] = useState('all');
  const [tripSearch, setTripSearch] = useState('');
  const [payingBookingId, setPayingBookingId] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [cancellingBookingId, setCancellingBookingId] = useState(null);

  useEffect(() => {
    if (!bookings.some((booking) => booking.payments?.some((payment) => payment.status === 'INITIATED'))) return undefined;
    const timer = window.setInterval(() => onRefreshBookings?.().catch(() => {}), 15000);
    return () => window.clearInterval(timer);
  }, [bookings, onRefreshBookings]);

  const sortedBookings = useMemo(() => [...bookings].sort((a, b) => new Date(a.date) - new Date(b.date)), [bookings]);
  const upcoming = sortedBookings.filter((booking) => isUpcoming(booking) && !statusLabel(booking).includes('Cancelled'));
  const nextTrip = upcoming[0];
  const visibleBookings = sortedBookings.filter((booking) => {
    const upcomingTrip = isUpcoming(booking) && !statusLabel(booking).includes('Cancelled');
    const matchesFilter = tripFilter === 'all' || (tripFilter === 'upcoming' ? upcomingTrip : !upcomingTrip);
    const query = tripSearch.trim().toLowerCase();
    const matchesSearch = !query || [booking.serviceTitle, booking.destination, booking.id, booking.providerName].some((value) => String(value || '').toLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  });
  const totalPaid = bookings.reduce((sum, booking) => sum + Number(booking.paidTotalKes || 0), 0);
  const communityContribution = bookings.reduce((sum, booking) => sum + Number(booking.communityContributionKes || 0), 0);

  const handleReviewSubmit = async (e, bookingId) => {
    e.preventDefault();
    try {
      await onMarkReviewed(bookingId, reviewRating, reviewText);
      setReviewingId(null); setReviewText(''); setReviewRating(5);
    } catch (err) { window.alert(err.message); }
  };

  const handlePay = async (booking) => {
    setPayingBookingId(booking.backendId);
    setPaymentMessage('');
    try {
      const result = await onPayBooking(booking.backendId, sessionUser?.phone || booking.touristPhone);
      setPaymentMessage(result?.mode === 'daraja_stk_push' ? 'M-Pesa prompt sent. Approve it on your phone; the booking will update once payment is confirmed.' : 'Payment confirmed.');
      await onRefreshBookings?.();
    } catch (error) {
      setPaymentMessage(error.message);
    } finally {
      setPayingBookingId(null);
    }
  };

  const handleCancel = async (booking) => {
    const paid = Number(booking.paidTotalKes || 0);
    const refundNote = paid > 0 ? ` You have paid KES ${paid.toLocaleString()}; cancelling will not automatically refund that amount. Contact support about the payment.` : '';
    if (!window.confirm(`Cancel booking ${booking.id}?${refundNote}`)) return;
    setCancellingBookingId(booking.backendId);
    setPaymentMessage('');
    try {
      await onCancelBooking(booking.backendId);
      setPaymentMessage(`Booking ${booking.id} was cancelled.`);
    } catch (error) {
      setPaymentMessage(error.message);
    } finally {
      setCancellingBookingId(null);
    }
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4">
        <header className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          <div>
            <p className="small fw-semibold text-primary mb-1">Welcome, {sessionUser?.name || 'traveller'}</p>
            <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>My Coastal Trips</h1>
            <p className="text-secondary mb-0">Your upcoming coastal experiences, booking details, and check-in passes.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" onClick={() => onNavigate('booking')} className="btn btn-pw-primary btn-sm text-nowrap">New Booking</button>
            {sessionUser?.canSwitchRole && <button type="button" onClick={() => onNavigate('provider-dashboard')} className="btn btn-pw-secondary btn-sm text-nowrap">Provider View</button>}
          </div>
        </header>

        {nextTrip && (
          <section className="pw-card p-4 p-lg-5" aria-labelledby="next-trip-title">
            <div className="row g-4 align-items-center">
              <div className="col-12 col-md-7">
                <p className="small fw-bold text-primary mb-2">YOUR NEXT TRIP</p>
                <h2 id="next-trip-title" className="h3 fw-bold mb-2">{nextTrip.serviceTitle}</h2>
                <p className="text-secondary mb-3">{nextTrip.destination} Â· {nextTrip.date} Â· {nextTrip.guests} {nextTrip.guests === 1 ? 'guest' : 'guests'}</p>
                <p className="mb-1"><strong>Meet at:</strong> {nextTrip.jetty}</p>
                <p className="small text-secondary mb-3">Arrive 15 minutes before departure. Contact {nextTrip.providerName} to confirm the exact meeting pin and any tide updates.</p>
                <div className="d-flex flex-wrap gap-2">
                  <button type="button" className="btn btn-pw-primary btn-sm" onClick={() => setItineraryModalBooking(nextTrip)}>View trip details</button>
                  {nextTrip.whatsapp && <a href={`https://wa.me/${nextTrip.whatsapp}?text=${encodeURIComponent(`Jambo ${nextTrip.providerName}, following up on PwaniEco booking ${nextTrip.id}.`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-pw-success btn-sm">Message provider</a>}
                  {nextTrip.qrCode && <button type="button" className="btn btn-pw-secondary btn-sm" onClick={() => setQrModalBooking(nextTrip)}>Show check-in pass</button>}
                </div>
              </div>
              <div className="col-12 col-md-5"><CoastalImage src={nextTrip.image} alt={nextTrip.serviceTitle} className="rounded-3 object-fit-cover w-100" style={{ height: '220px' }} fallbackTitle={nextTrip.destination} /></div>
            </div>
          </section>
        )}

        <div className="row g-3">
          <div className="col-12 col-sm-4"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary d-block">Upcoming Trips</span><span className="h2 fw-bold text-dark tabular-nums mt-1 d-block mb-0">{upcoming.length}</span></div></div>
                  <div className="col-12 col-sm-4"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary d-block">Paid so far</span><span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">KES {totalPaid.toLocaleString()}</span></div></div>
          <div className="col-12 col-sm-4"><div className="pw-card p-4 h-100"><span className="small fw-semibold text-secondary d-block">Recorded community contribution</span><span className="h2 fw-bold text-success tabular-nums mt-1 d-block mb-1">KES {communityContribution.toLocaleString()}</span><span className="small text-secondary">Based on contribution amounts recorded for your bookings.</span></div></div>
        </div>

        <section aria-labelledby="bookings-title">
          <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3">
            <div><h2 id="bookings-title" className="h4 fw-bold mb-1">Your bookings</h2><p className="small text-secondary mb-0">Find trip details by destination, provider, or booking reference.</p></div>
            <div className="d-flex flex-column flex-sm-row gap-2">
              <label className="visually-hidden" htmlFor="trip-filter">Filter trips</label>
              <select id="trip-filter" value={tripFilter} onChange={(e) => setTripFilter(e.target.value)} className="form-select form-select-sm"><option value="all">All trips</option><option value="upcoming">Upcoming</option><option value="past">Past and cancelled</option></select>
              <label className="visually-hidden" htmlFor="trip-search">Search bookings</label>
              <input id="trip-search" value={tripSearch} onChange={(e) => setTripSearch(e.target.value)} className="form-control form-control-sm" placeholder="Search trips" />
            </div>
          </div>
          {bookings.length === 0 ? (
            <div className="pw-card p-5 text-center"><h3 className="h5 fw-bold mb-2">Your next coastal trip starts here</h3><p className="text-secondary small mb-3">Browse verified boats and local guides across Kenyaâ€™s coast.</p><div className="d-flex justify-content-center flex-wrap gap-2"><button type="button" onClick={() => onNavigate('boats')} className="btn btn-pw-primary btn-sm">Explore Boats</button><button type="button" onClick={() => onNavigate('guides')} className="btn btn-pw-secondary btn-sm">Find a Guide</button></div></div>
          ) : visibleBookings.length === 0 ? <div className="pw-card p-4 text-center text-secondary">No bookings match those filters.</div> : (
            <div className="d-flex flex-column gap-4">
              {visibleBookings.map((booking) => (
                <section key={booking.id} className="row g-4 align-items-stretch">
                  <div className="col-12 col-lg-8 d-flex"><div className="pw-card p-4 d-flex flex-column justify-content-between gap-4 w-100">
                    <div className="d-flex flex-column flex-sm-row gap-3"><CoastalImage src={booking.image} alt={booking.serviceTitle} className="rounded-3 object-fit-cover flex-shrink-0" style={{ width: '176px', height: '140px' }} fallbackTitle={booking.destination} />
                      <div className="flex-grow-1 d-flex flex-column justify-content-between gap-2"><div><p className="small mb-1 tabular-nums"><span className="badge text-bg-light">{statusLabel(booking)}</span><span className="mx-2 text-secondary">Â·</span><span className="font-mono-code text-primary fw-semibold">{booking.id}</span></p><h3 className="h5 fw-bold mb-1">{booking.serviceTitle}</h3><p className="small text-secondary mb-0">{booking.destination} Â· {booking.date} Â· {booking.guests} {booking.guests === 1 ? 'Guest' : 'Guests'} Â· {booking.providerName}</p></div>
                        <div className="d-flex flex-wrap align-items-center gap-2 pt-2">{booking.whatsapp && <a href={`https://wa.me/${booking.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-pw-success btn-sm">Message provider</a>}<button type="button" onClick={() => setItineraryModalBooking(booking)} className="btn btn-pw-secondary btn-sm">View details</button>{!['CANCELLED', 'CHECKED_IN', 'COMPLETED'].includes(booking.bookingStatus) && <button type="button" disabled={cancellingBookingId === booking.backendId} onClick={() => handleCancel(booking)} className="btn btn-outline-danger btn-sm">{cancellingBookingId === booking.backendId ? 'Cancelling…' : 'Cancel booking'}</button>}{booking.reviewAllowed && !booking.reviewed ? <button type="button" onClick={() => setReviewingId(reviewingId === booking.id ? null : booking.id)} className="btn btn-pw-secondary btn-sm">Leave Review</button> : booking.reviewed ? <span className="small fw-semibold text-success">Review submitted ({booking.reviewRating}/5)</span> : null}</div>
                      </div>
                    </div>
                    <div className="pw-card-subtle p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3"><div className="small"><div><strong>Paid:</strong> KES {Number(booking.paidTotalKes || 0).toLocaleString()} of KES {Number(booking.totalKes || 0).toLocaleString()}</div>{booking.balanceDueKes > 0 && <div className="text-secondary">{booking.bookingStatus === 'APPROVED_AWAITING_PAYMENT' ? `Deposit due: KES ${Number(booking.depositDueKes || 0).toLocaleString()}` : booking.bookingStatus === 'COMPLETED' ? `Balance due: KES ${Number(booking.balanceDueKes).toLocaleString()}` : 'Payment becomes available after provider approval.'}</div>}{booking.latestPaymentStatus === 'INITIATED' && <div className="text-warning-emphasis">M-Pesa request pending. Check your phone and approve the STK prompt.</div>}{booking.latestPaymentStatus === 'FAILED' && booking.latestPaymentFailure && <div className="text-danger">Last M-Pesa attempt failed: {booking.latestPaymentFailure}</div>}{booking.latestMpesaQuery?.description && <div className="text-secondary">Daraja status: {booking.latestMpesaQuery.description}</div>}</div>{(booking.bookingStatus === 'APPROVED_AWAITING_PAYMENT' || booking.bookingStatus === 'COMPLETED' && booking.balanceDueKes > 0) && booking.latestPaymentStatus !== 'INITIATED' && <button type="button" disabled={payingBookingId === booking.backendId} onClick={() => handlePay(booking)} className="btn btn-pw-primary btn-sm">{payingBookingId === booking.backendId ? 'Starting M-Pesa…' : booking.bookingStatus === 'APPROVED_AWAITING_PAYMENT' ? `Pay deposit · KES ${Number(booking.depositDueKes || 0).toLocaleString()}` : `Pay balance · KES ${Number(booking.balanceDueKes).toLocaleString()}`}</button>}</div>
                    {reviewingId === booking.id && <form onSubmit={(e) => handleReviewSubmit(e, booking.id)} className="pw-card-subtle p-3 d-flex flex-column gap-2"><div className="d-flex align-items-center justify-content-between"><label htmlFor={`rev-${booking.id}`} className="small fw-semibold">Rate your experience</label><select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))} aria-label="Rating" className="form-select form-select-sm w-auto"><option value={5}>5 Stars</option><option value={4}>4 Stars</option><option value={3}>3 Stars</option></select></div><textarea id={`rev-${booking.id}`} rows="2" required value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="Share feedback on safety, punctuality, and coastal insights..." className="form-control form-control-sm" /><div className="d-flex justify-content-end gap-2"><button type="button" onClick={() => setReviewingId(null)} className="btn btn-pw-secondary btn-sm">Cancel</button><button type="submit" className="btn btn-pw-primary btn-sm">Submit Review</button></div></form>}
                    <div className="pw-card-subtle p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2"><span className="small">{booking.whatsapp ? `Coordinate availability, meeting details, and tide updates with ${booking.providerName}.` : booking.bookingStatus === 'PENDING_PROVIDER' ? 'WhatsApp opens when the provider approves this request.' : 'Provider contact is not available for this booking yet.'}</span><span className="small fw-semibold text-success flex-shrink-0">{booking.whatsapp ? 'WhatsApp open' : 'Awaiting approval'}</span></div>
                  </div></div>
                  <aside className="col-12 col-lg-4 d-flex"><div className="pw-card p-4 d-flex flex-column align-items-center justify-content-center text-center gap-2 w-100"><span className="small fw-semibold text-primary">Jetty check-in pass</span>{booking.qrCode ? <><QrPassSvg code={booking.qrCode} size={108} /><span className="font-mono-code small fw-semibold text-dark">{booking.qrCode}</span><p className="small text-secondary mb-1">{booking.jetty} · arrive 15 minutes before departure.</p><button type="button" className="btn btn-pw-secondary btn-sm" onClick={() => setQrModalBooking(booking)}>Enlarge pass</button></> : <p className="small text-secondary mb-0">The pass unlocks after the deposit is confirmed.</p>}</div></aside>
                </section>
              ))}
            </div>
          )}
        </section>

        <section className="pt-2"><div className="d-flex align-items-center justify-content-between gap-3 mb-3"><div><h2 className="h4 fw-bold mb-1">Discover coastal experiences</h2><p className="small text-secondary mb-0">Browse current boat and guide listings to find your next trip.</p></div><div className="d-flex gap-2"><button type="button" onClick={() => onNavigate('boats')} className="btn btn-pw-secondary btn-sm">Browse boats</button><button type="button" onClick={() => onNavigate('guides')} className="btn btn-pw-primary btn-sm">Browse guides</button></div></div>
        </section>
      </div>

      {(itineraryModalBooking || qrModalBooking) && (() => { const booking = itineraryModalBooking || qrModalBooking; const qrOnly = Boolean(qrModalBooking); return <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" style={{ backgroundColor: 'rgba(6, 47, 66, 0.55)' }} onClick={() => { setItineraryModalBooking(null); setQrModalBooking(null); }}><div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}><div className="modal-content border-0 rounded-4"><div className="modal-header border-bottom"><h2 className="modal-title h5 fw-bold">{qrOnly ? 'Jetty check-in pass' : booking.serviceTitle}</h2><button type="button" className="btn-close" aria-label="Close" onClick={() => { setItineraryModalBooking(null); setQrModalBooking(null); }} /></div><div className="modal-body small d-flex flex-column gap-3">{qrOnly && booking.qrCode && <div className="text-center"><QrPassSvg code={booking.qrCode} size={220} /><p className="font-mono-code fw-bold mt-2 mb-0">{booking.qrCode}</p></div>}<div className="d-flex justify-content-between gap-3"><span className="text-secondary">Booking reference</span><span className="font-mono-code fw-semibold text-primary">{booking.id}</span></div><div className="d-flex justify-content-between gap-3"><span className="text-secondary">Provider</span><span className="fw-semibold">{booking.providerName}</span></div><div className="d-flex justify-content-between gap-3"><span className="text-secondary">Meeting point</span><span className="fw-semibold text-end">{booking.jetty || 'Available after deposit'}</span></div><div className="d-flex justify-content-between gap-3"><span className="text-secondary">Schedule &amp; party</span><span className="text-end">{booking.date} · {booking.guests} guests</span></div><div className="d-flex justify-content-between gap-3"><span className="text-secondary">Payment status</span><span className="fw-semibold">{booking.status}</span></div><div className="d-flex justify-content-between gap-3"><span className="text-secondary">Total</span><span className="fw-bold text-primary">KES {Number(booking.totalKes || 0).toLocaleString()}</span></div><p className="text-secondary mb-0">{booking.whatsapp ? 'Arrive 15 minutes before departure. Contact your provider to confirm the exact meeting pin.' : 'Provider contact and meeting details will appear after the deposit is confirmed.'}</p></div><div className="modal-footer border-top"><button type="button" onClick={() => { setItineraryModalBooking(null); setQrModalBooking(null); }} className="btn btn-pw-primary btn-sm">Done</button></div></div></div></div>; })()}
    </div>
  );
}

