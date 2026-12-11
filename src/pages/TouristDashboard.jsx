import { useState } from 'react';
import { IMAGES, TOUR_GUIDES, BOAT_CHARTERS } from '../data/pwaniecoData';
import { CoastalImage, QrPassSvg } from '../components/SharedUI';

export default function TouristDashboard({
  bookings,
  sessionUser,
  onNavigate,
  onBookService,
  onMarkReviewed,
}) {
  const [itineraryModalBooking, setItineraryModalBooking] = useState(null);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const totalPaid = bookings.reduce((sum, b) => sum + b.totalKes, 0);
  const conservationImpact = Math.round(totalPaid * 0.18);
  const amina = TOUR_GUIDES[0];
  const wasini = BOAT_CHARTERS[1];

  const handleReviewSubmit = async (e, bookingId) => {
    e.preventDefault();
    try {
      await onMarkReviewed(bookingId, reviewRating, reviewText);
      setReviewingId(null); setReviewText(''); setReviewRating(5);
    } catch (err) { window.alert(err.message); }
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4">
        {/* Header & Switcher */}
        <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
          <div>
            <p className="small fw-semibold text-primary mb-1">
              Tourist: {sessionUser?.name || 'Wanjiku M.'}
            </p>
            <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              My Coastal Trips
            </h1>
            <p className="text-secondary mb-0">
              Manage confirmed bookings, WhatsApp jetty coordination, QR check-in passes, and AI trip matches.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="btn btn-pw-primary btn-sm text-nowrap"
            >
              New Booking
            </button>
            <button
              type="button"
              onClick={() => onNavigate('provider-dashboard')}
              className="btn btn-pw-secondary btn-sm text-nowrap"
            >
              Switch to Provider View
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-dashboard')}
              className="btn btn-pw-secondary btn-sm text-nowrap"
            >
              Admin AI Ops
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="row g-3">
          <div className="col-12 col-sm-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">Confirmed Trips</span>
              <span className="h2 fw-bold text-dark tabular-nums mt-1 d-block mb-0">
                {bookings.length}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">M-Pesa Paid</span>
              <span className="h2 fw-bold text-primary tabular-nums mt-1 d-block mb-0">
                KES {totalPaid.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <div className="pw-card p-4">
              <span className="small fw-semibold text-secondary d-block">
                BMU &amp; CFA Conservation Impact
              </span>
              <span className="h2 fw-bold text-success tabular-nums mt-1 d-block mb-0">
                KES {conservationImpact.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Bookings List */}
        {bookings.length === 0 ? (
          <div className="pw-card p-5 text-center">
            <h2 className="h5 fw-bold mb-2">No coastal trips booked yet</h2>
            <p className="text-secondary small mb-3">
              Explore verified dhow charters or licensed coastal guides to receive your QR jetty pass.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('boats')}
              className="btn btn-pw-primary btn-sm"
            >
              Explore Boats
            </button>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {bookings.map((booking) => (
              <section key={booking.id} className="row g-4 align-items-stretch">
                <div className="col-12 col-lg-8 d-flex">
                  <div className="pw-card p-4 d-flex flex-column justify-content-between gap-4 w-100">
                    <div className="d-flex flex-column flex-sm-row gap-3">
                      <CoastalImage
                        src={booking.image}
                        alt={booking.serviceTitle}
                        className="rounded-3 object-fit-cover flex-shrink-0"
                        style={{ width: '176px', height: '140px' }}
                        fallbackTitle={booking.destination}
                      />
                      <div className="flex-grow-1 d-flex flex-column justify-content-between gap-2">
                        <div>
                          <p className="small mb-1 tabular-nums">
                            <span className="fw-semibold" style={{ color: '#15803D' }}>
                              {booking.status}
                            </span>
                            <span className="mx-2 text-secondary">·</span>
                            <span className="font-mono-code text-primary fw-semibold">
                              {booking.id}
                            </span>
                          </p>
                          <h2 className="h5 fw-bold mb-1">{booking.serviceTitle}</h2>
                          <p className="small text-secondary mb-0 tabular-nums">
                            {booking.destination} · {booking.date} · {booking.guests}{' '}
                            {booking.guests === 1 ? 'Guest' : 'Guests'} · {booking.providerName}
                          </p>
                        </div>

                        <div className="d-flex flex-wrap align-items-center gap-2 pt-2">
                          <a
                            href={`https://wa.me/${booking.whatsapp}?text=${encodeURIComponent(
                              `Jambo ${booking.providerName}, following up on PwaniEco booking ${booking.id}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-pw-success btn-sm d-inline-flex align-items-center gap-2"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '1rem' }} aria-hidden="true">
                              chat
                            </span>
                            <span>WhatsApp Provider (wa.me)</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => setItineraryModalBooking(booking)}
                            className="btn btn-pw-secondary btn-sm"
                          >
                            View Itinerary
                          </button>
                            {booking.reviewAllowed && !booking.reviewed ? (
                            <button
                              type="button"
                              onClick={() =>
                                setReviewingId(reviewingId === booking.id ? null : booking.id)
                              }
                              className="btn btn-pw-secondary btn-sm"
                            >
                              Leave Review
                            </button>
                          ) : (
                            <span className="small fw-semibold text-success">
                              ✓ Review Submitted ({booking.reviewRating}/5)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {reviewingId === booking.id && (
                      <form
                        onSubmit={(e) => handleReviewSubmit(e, booking.id)}
                        className="pw-card-subtle p-3 d-flex flex-column gap-2"
                      >
                        <div className="d-flex align-items-center justify-content-between">
                          <label htmlFor={`rev-${booking.id}`} className="small fw-semibold">
                            Rate your experience
                          </label>
                          <select
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            aria-label="Rating"
                            className="form-select form-select-sm w-auto"
                          >
                            <option value={5}>5 Stars</option>
                            <option value={4}>4 Stars</option>
                            <option value={3}>3 Stars</option>
                          </select>
                        </div>
                        <textarea
                          id={`rev-${booking.id}`}
                          rows="2"
                          required
                          value={reviewText}
                          onChange={(e) => setReviewText(e.target.value)}
                          placeholder="Share feedback on safety, punctuality, and coastal insights..."
                          className="form-control form-control-sm"
                        />
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReviewingId(null)}
                            className="btn btn-pw-secondary btn-sm"
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn btn-pw-primary btn-sm">
                            Submit Review
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="pw-card-subtle p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
                      <div className="d-flex align-items-center gap-2 small">
                        <span className="material-symbols-outlined text-primary" aria-hidden="true">
                          location_on
                        </span>
                        <span>
                          WhatsApp Coordination: Exact jetty pin, tide adjustments &amp; life-jacket sizing shared by {booking.providerName}.
                        </span>
                      </div>
                      <span className="small fw-semibold text-success flex-shrink-0">Synced</span>
                    </div>
                  </div>
                </div>

                {/* QR Check-In Pass */}
                <aside className="col-12 col-lg-4 d-flex">
                  <div className="pw-card p-4 d-flex flex-column align-items-center justify-content-center text-center gap-2 w-100">
                    <span className="small fw-semibold text-primary">Jetty QR Check-In Pass</span>
                    <QrPassSvg code={booking.qrCode} size={108} />
                    <span className="font-mono-code small fw-semibold text-dark">{booking.qrCode}</span>
                    <p className="small text-secondary mb-0">
                      Present at {booking.jetty} 15 minutes before departure.
                    </p>
                  </div>
                </aside>
              </section>
            ))}
          </div>
        )}

        {/* PwaniEco AI Recommendations Near You */}
        <section className="pt-2">
          <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
            <div>
              <h2 className="h4 fw-bold mb-1">PwaniEco AI Recommendations Near You</h2>
              <p className="small text-secondary mb-0">
                Matched by PostGIS coastal proximity, live tide windows, and verified guide availability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className="btn btn-link p-0 fw-semibold text-decoration-none flex-shrink-0"
            >
              Browse All
            </button>
          </div>

          <div className="row g-4">
            <div className="col-12 col-md-6 d-flex">
              <article className="pw-card p-4 d-flex align-items-center justify-content-between gap-3 w-100">
                <div className="d-flex align-items-center gap-3 min-w-0">
                  <CoastalImage
                    src={IMAGES.aminaGuide}
                    alt={amina.name}
                    className="rounded-circle object-fit-cover flex-shrink-0"
                    style={{ width: '64px', height: '64px' }}
                    fallbackTitle={amina.name}
                  />
                  <div className="min-w-0">
                    <p className="small fw-semibold text-primary mb-0">AI Match · 98% Fit</p>
                    <h3 className="h6 fw-bold mb-0">{amina.name} — Mombasa Old Town</h3>
                    <p className="small text-secondary mb-0 tabular-nums">
                      Available Dec 19 · KES {amina.pricePerGuest.toLocaleString()}/guest
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onBookService({
                      serviceId: `${amina.id}:${amina.packages[0].id}`,
                      serviceType: 'guide',
                      serviceTitle: `${amina.name} — ${amina.packages[0].name}`,
                      destination: amina.destination,
                      pricePerGuest: amina.packages[0].price,
                      providerName: amina.name,
                      whatsapp: amina.whatsapp,
                      jetty: amina.packages[0].meetingPoint,
                      image: amina.packages[0].image,
                    })
                  }
                  className="btn btn-pw-primary btn-sm flex-shrink-0"
                >
                  Book
                </button>
              </article>
            </div>

            <div className="col-12 col-md-6 d-flex">
              <article className="pw-card p-4 d-flex align-items-center justify-content-between gap-3 w-100">
                <div className="d-flex align-items-center gap-3 min-w-0">
                  <CoastalImage
                    src={IMAGES.wasiniReef}
                    alt={wasini.name}
                    className="rounded-3 object-fit-cover flex-shrink-0"
                    style={{ width: '64px', height: '64px' }}
                    fallbackTitle={wasini.name}
                  />
                  <div className="min-w-0">
                    <p className="small fw-semibold text-primary mb-0">AI Match · Open Capacity</p>
                    <h3 className="h6 fw-bold mb-0">{wasini.name}</h3>
                    <p className="small text-secondary mb-0 tabular-nums">
                      Available Dec 20 · KES {wasini.pricePerGuest.toLocaleString()}/guest
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onBookService({
                      serviceId: wasini.id,
                      serviceType: 'boat',
                      serviceTitle: wasini.name,
                      destination: wasini.destination,
                      pricePerGuest: wasini.pricePerGuest,
                      providerName: wasini.captain,
                      whatsapp: wasini.whatsapp,
                      jetty: wasini.jetty,
                      image: wasini.image,
                    })
                  }
                  className="btn btn-pw-primary btn-sm flex-shrink-0"
                >
                  Book
                </button>
              </article>
            </div>
          </div>
        </section>
      </div>

      {/* Itinerary Modal */}
      {itineraryModalBooking && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(6, 47, 66, 0.55)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4">
              <div className="modal-header border-bottom">
                <h2 className="modal-title h5 fw-bold">{itineraryModalBooking.serviceTitle}</h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setItineraryModalBooking(null)}
                />
              </div>
              <div className="modal-body small d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Booking Reference</span>
                  <span className="font-mono-code fw-semibold text-primary">{itineraryModalBooking.id}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Provider</span>
                  <span className="fw-semibold">{itineraryModalBooking.providerName}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Meeting / Boarding Point</span>
                  <span className="fw-semibold">{itineraryModalBooking.jetty}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Schedule &amp; Party</span>
                  <span className="tabular-nums">
                    {itineraryModalBooking.date} · {itineraryModalBooking.guests} Guests
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">M-Pesa Total Paid</span>
                  <span className="fw-bold text-primary tabular-nums">
                    KES {itineraryModalBooking.totalKes.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  onClick={() => setItineraryModalBooking(null)}
                  className="btn btn-pw-primary btn-sm"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
