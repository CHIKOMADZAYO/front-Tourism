import { useEffect, useState } from 'react';
import { QrPassSvg } from '../components/SharedUI';
import { api, FALLBACK_REVENUE_SPLIT } from '../api/client';

export default function BookingFlow({ draftBooking, sessionUser, revenueSplit = FALLBACK_REVENUE_SPLIT, onNavigate, onCreateBooking }) {
  const [allOptions, setAllOptions] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState(draftBooking?.serviceId || '');

  useEffect(() => {
    api.experiences()
      .then((items) => setAllOptions(items.map((exp) => {
        const isBoat = ['BOAT_CHARTER', 'REEF_SNORKEL'].includes(exp.category) || exp.provider_type === 'BOAT_CAPTAIN';
        const destination = ({ DIANI: 'Diani', MOMBASA: 'Mombasa', WATAMU: 'Watamu', KILIFI: 'Kilifi', MALINDI: 'Malindi', LAMU: 'Lamu' })[exp.coastal_hub] || exp.hub_name || exp.coastal_hub;
        return {
          serviceId: String(exp.id),
          serviceType: isBoat ? 'boat' : 'guide',
          serviceTitle: `${isBoat ? 'Boat' : 'Guide'}: ${exp.title}`,
          shortTitle: exp.title,
          destination,
          pricePerGuest: Number(exp.price_kes),
          providerName: exp.provider_name,
          whatsapp: '',
          jetty: exp.jetty_meeting_point,
          image: exp.image_url || '',
        };
      })))
      .catch((error) => setServicesError(error.message))
      .finally(() => setServicesLoading(false));
  }, []);

  useEffect(() => {
    if (!allOptions.length || allOptions.some((option) => option.serviceId === selectedServiceId)) return;
    const nestedId = String(selectedServiceId).match(/(?:^|:)(\d+)$/)?.[1];
    if (nestedId && allOptions.some((option) => option.serviceId === nestedId)) {
      setSelectedServiceId(nestedId);
    } else if (!draftBooking?.serviceId && !selectedServiceId) {
      setSelectedServiceId(allOptions[0].serviceId);
    } else if (selectedServiceId) {
      setSelectedServiceId('');
    }
  }, [allOptions, draftBooking?.serviceId, selectedServiceId]);

  const [date, setDate] = useState(draftBooking?.date || '2026-12-18');
  const [guests, setGuests] = useState(draftBooking?.guests || 2);
  const [fullName, setFullName] = useState(
    sessionUser && sessionUser.name && sessionUser.role !== 'guest' ? sessionUser.name : ''
  );
  const [phone, setPhone] = useState(
    sessionUser && sessionUser.phone ? sessionUser.phone : ''
  );
  const [email, setEmail] = useState(
    sessionUser && sessionUser.email ? sessionUser.email : ''
  );
  const [notes, setNotes] = useState(draftBooking?.notes || '');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!confirmedBooking?.backendId) return;
    const poll = async () => {
      try {
        const current = await api.bookingPaymentStatus(confirmedBooking.backendId);
        if (current.mpesa_payment?.status === 'SUCCESS') setConfirmedBooking((prev) => ({ ...prev, ...{
          status: 'M-Pesa Confirmed', qrCode: current.qr_checkin_code || prev.qrCode,
          whatsapp: current.whatsapp_coordination?.wa_me_url ? current.whatsapp_coordination.wa_me_url.match(/wa\.me\/(\d+)/)?.[1] || '' : prev.whatsapp,
        } }));
      } catch { /* Payment status can be checked again from the dashboard. */ }
    };
    const timer = window.setInterval(poll, 5000);
    return () => window.clearInterval(timer);
  }, [confirmedBooking?.backendId]);

  const activeService = allOptions.find((o) => o.serviceId === selectedServiceId);
  const totalKes = (activeService?.pricePerGuest || 0) * guests;
  const providerPayout = Math.round(totalKes * (revenueSplit.provider / 100));
  const bmuShare = Math.round(totalKes * (revenueSplit.bmu / 100));
  const cfaShare = Math.round(totalKes * (revenueSplit.cfa / 100));
  const platformShare = totalKes - providerPayout - bmuShare - cfaShare;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeService) return;
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setErrorMsg('Please fill in your full name, M-Pesa phone number, and email address.');
      return;
    }
    setErrorMsg(''); setBusy(true);
    try {
    const created = await onCreateBooking({
      serviceId: activeService.serviceId,
      serviceType: activeService.serviceType,
      serviceTitle: activeService.shortTitle,
      destination: activeService.destination,
      date,
      guests,
      totalKes,
      providerName: activeService.providerName,
      whatsapp: activeService.whatsapp,
      jetty:
        draftBooking?.serviceId === activeService.serviceId && draftBooking?.jetty
          ? draftBooking.jetty
          : activeService.jetty,
      image: activeService.image,
      touristName: fullName.trim(),
      touristPhone: phone.trim(),
      notes: notes.trim(),
    });
    const payment = await api.payBooking(created.backendId, phone.trim());
    setConfirmedBooking({ ...created, status: payment.payment?.status || created.status });
    } catch (err) { setErrorMsg(err.message); }
    finally { setBusy(false); }
  };

  if (!activeService) {
    return (
      <div className="bg-white py-4 py-lg-5">
        <div className="container" style={{ maxWidth: '680px' }}>
          <h1 className="h3 fw-bold mb-3">Choose an experience</h1>
          {servicesLoading && (
            <div className="placeholder-glow" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="placeholder col-12 mb-2" style={{ height: '2.5rem' }} />
              ))}
              <span className="visually-hidden">Loading available experiences…</span>
            </div>
          )}
          {servicesError && <p className="text-danger">{servicesError}</p>}
          {!servicesLoading && !servicesError && allOptions.length > 0 && (
            <>
              <p className="text-secondary">This selection is no longer linked to a listed experience. Choose one from the current listings to continue.</p>
              <select className="form-select" value={selectedServiceId} onChange={(event) => setSelectedServiceId(event.target.value)}>
                <option value="">Select an experience</option>
                {allOptions.map((option) => <option key={option.serviceId} value={option.serviceId}>{option.serviceTitle} - {option.destination}</option>)}
              </select>
            </>
          )}
          {!servicesLoading && !servicesError && allOptions.length === 0 && <p>No experiences are currently available to book.</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container" style={{ maxWidth: '1040px' }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
          <div>
            <h1 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              Complete Your Booking Request
            </h1>
            <p className="text-secondary mb-0">
              Submit your coastal boat or tour guide request—providers confirm availability directly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('boats')}
            className="btn btn-link p-0 fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }} aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Marketplace</span>
          </button>
        </div>

        <div className="row g-4 align-items-start">
          {/* Left Form or Confirmation */}
          <div className="col-12 col-lg-7 d-flex flex-column gap-4">
            <div
              className="p-3 rounded-3 border d-flex align-items-start gap-3"
              style={{ backgroundColor: '#EFF6FF', borderColor: '#DDE3E9' }}
            >
              <span className="material-symbols-outlined text-primary flex-shrink-0" aria-hidden="true">
                auto_awesome
              </span>
              <div>
                <h2 className="h6 fw-bold mb-1" style={{ color: '#1E3A8A' }}>
                  PwaniEco AI Smart Matchmaking Active
                </h2>
                <p className="small text-secondary mb-0">
                  If your selected boat or guide reaches capacity, our geospatial AI automatically recommends verified nearby alternatives in Diani, Mombasa, or Watamu.
                </p>
              </div>
            </div>

            {!confirmedBooking ? (
              <form onSubmit={handleSubmit} className="pw-card p-4 d-flex flex-column gap-4">
                {errorMsg && (
                  <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <h2 className="h5 fw-bold mb-3">1. Service &amp; Schedule</h2>
                  <div className="row g-3">
                    <div className="col-12">
                      <label htmlFor="bf-service" className="form-label small fw-semibold">
                        Selected experience
                      </label>
                      <select
                        id="bf-service"
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        className="form-select"
                      >
                        {allOptions.map((opt) => (
                          <option key={opt.serviceId} value={opt.serviceId}>
                            {opt.serviceTitle} (KES {opt.pricePerGuest.toLocaleString()}/guest)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="bf-date" className="form-label small fw-semibold">
                        Date
                      </label>
                      <input
                        id="bf-date"
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="bf-guests" className="form-label small fw-semibold">
                        Participants
                      </label>
                      <select
                        id="bf-guests"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="form-select"
                      >
                        {[1, 2, 4, 6, 8].map((count) => (
                          <option key={count} value={count}>
                            {count} {count === 1 ? 'Guest' : 'Guests'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-top">
                  <h2 className="h5 fw-bold mb-3">2. Tourist Details &amp; M-Pesa Number</h2>
                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <label htmlFor="bf-name" className="form-label small fw-semibold">
                        Full name
                      </label>
                      <input
                        id="bf-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Wanjiku Mwangi"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="bf-phone" className="form-label small fw-semibold">
                        M-Pesa &amp; WhatsApp number
                      </label>
                      <input
                        id="bf-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+254 712 345 678"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="bf-email" className="form-label small fw-semibold">
                        Email address
                      </label>
                      <input
                        id="bf-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="wanjiku@example.co.ke"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="bf-notes" className="form-label small fw-semibold">
                        Special requests (optional)
                      </label>
                      <textarea
                        id="bf-notes"
                        rows="2"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Dietary preferences, hotel pickup, or child life-jacket sizes..."
                        className="form-control"
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-pw-primary w-100 py-2">
                  {busy ? 'Submitting request…' : 'Submit Request & Pay via M-Pesa'}
                </button>
              </form>
            ) : (
              <section className="pw-card p-4 d-flex flex-column gap-4" aria-live="polite">
                <div className="d-flex align-items-start justify-content-between gap-3">
                  <div>
                    <p className="small fw-semibold mb-1" style={{ color: confirmedBooking.status === 'M-Pesa Confirmed' ? '#15803D' : '#B45309' }}>
                      {confirmedBooking.status === 'M-Pesa Confirmed' ? 'M-Pesa Confirmed -- WhatsApp Unlocked' : `Booking status: ${confirmedBooking.status}`}
                    </p>
                    <h2 className="h4 fw-bold mb-1">Booking Confirmed</h2>
                    <p className="small text-secondary mb-0">
                      Reference: <span className="font-mono-code text-primary fw-semibold">{confirmedBooking.id}</span>
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-success" style={{ fontSize: '2.25rem' }} aria-hidden="true">
                    check_circle
                  </span>
                </div>

                <div className="row g-3 pt-3 border-top">
                  <div className="col-12 col-sm-6 d-flex">
                    <div
                      className="p-3 rounded-3 border d-flex flex-column justify-content-between gap-3 w-100"
                      style={{ backgroundColor: 'rgba(220, 252, 231, 0.4)', borderColor: '#DDE3E9' }}
                    >
                      <div>
                        <h3 className="h6 fw-bold mb-1">WhatsApp Coordination</h3>
                        <p className="small text-secondary mb-0">
                          Plan exact jetty pin, tide adjustments, and safety gear directly with {confirmedBooking.providerName}.
                        </p>
                      </div>
                      <a
                        href={confirmedBooking.whatsapp ? `https://wa.me/${confirmedBooking.whatsapp}?text=${encodeURIComponent(
                          `Jambo ${confirmedBooking.providerName}, I just confirmed PwaniEco booking ${confirmedBooking.id} for ${confirmedBooking.date}.`
                        )}` : '#'}
                        aria-disabled={!confirmedBooking.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-pw-success btn-sm d-inline-flex align-items-center justify-content-center gap-2"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '1rem' }} aria-hidden="true">
                          chat
                        </span>
                        <span>{confirmedBooking.whatsapp ? 'Open wa.me Chat' : 'WhatsApp unlocks after payment'}</span>
                      </a>
                    </div>
                  </div>

                  <div className="col-12 col-sm-6 d-flex">
                    <div className="pw-card-subtle p-3 d-flex align-items-center justify-content-between gap-3 w-100">
                      <div>
                        <h3 className="h6 fw-bold mb-1">QR Check-In Pass</h3>
                        <p className="small text-secondary mb-1">Show at {confirmedBooking.jetty}</p>
                        <span className="font-mono-code small text-primary fw-semibold">{confirmedBooking.qrCode}</span>
                      </div>
                      <QrPassSvg code={confirmedBooking.qrCode} size={76} />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-top">
                  <h3 className="h6 fw-bold mb-2">Booking Status Timeline</h3>
                  <ol className="list-unstyled d-flex flex-column gap-2 small mb-0">
                    <li className="fw-semibold" style={{ color: '#15803D' }}>
                      1. {confirmedBooking.status === 'M-Pesa Confirmed' ? 'Approved & M-Pesa Payment Confirmed' : 'Booking request submitted'}
                    </li>
                    <li className="fw-semibold text-primary">
                      2. WhatsApp Coordination Unlocked (wa.me)
                    </li>
                    <li className="text-secondary">
                      3. Jetty QR Check-In &amp; Experience Delivery
                    </li>
                    <li className="text-secondary">
                      4. Submit Verified Review &amp; Rating
                    </li>
                  </ol>
                </div>

                <div className="d-flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('tourist-dashboard')}
                    className="btn btn-pw-primary btn-sm"
                  >
                    Open Tourist Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="btn btn-pw-secondary btn-sm"
                  >
                    Make Another Booking
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Right Summary */}
          <aside className="col-12 col-lg-5">
            <div className="pw-card p-4 d-flex flex-column gap-3">
              <h2 className="h5 fw-bold mb-0">Booking Summary</h2>

              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex justify-content-between gap-3">
                  <span className="text-secondary">Experience</span>
                  <span className="fw-semibold text-end">{activeService.shortTitle}</span>
                </div>
                <div className="d-flex justify-content-between gap-3">
                  <span className="text-secondary">Date</span>
                  <span className="tabular-nums">{date}</span>
                </div>
                <div className="d-flex justify-content-between gap-3">
                  <span className="text-secondary">Participants</span>
                  <span className="tabular-nums">
                    {guests} {guests === 1 ? 'Guest' : 'Guests'}
                  </span>
                </div>
                <div className="d-flex justify-content-between gap-3">
                  <span className="text-secondary">Meeting Point</span>
                  <span className="text-end">
                    {draftBooking?.serviceId === activeService.serviceId && draftBooking?.jetty
                      ? draftBooking.jetty
                      : activeService.jetty}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-top d-flex align-items-center justify-content-between">
                <span className="fw-semibold">Total (M-Pesa)</span>
                <span className="h4 fw-bold text-primary mb-0 tabular-nums">
                  KES {totalKes.toLocaleString()}
                </span>
              </div>

              <div className="pw-card-subtle p-3 d-flex flex-column gap-1">
                <span className="small fw-semibold mb-1">Community Revenue Sharing (M-Pesa Split)</span>
                <div className="d-flex justify-content-between small text-secondary tabular-nums">
                  <span>Captain / Tour Guide Payout ({revenueSplit.provider}%)</span>
                  <span>KES {providerPayout.toLocaleString()}</span>
                </div>
                <div className="d-flex justify-content-between small text-secondary tabular-nums">
                  <span>Beach Management Unit (BMU - {revenueSplit.bmu}%)</span>
                  <span>KES {bmuShare.toLocaleString()}</span>
                </div>
                <div className="d-flex justify-content-between small text-secondary tabular-nums">
                  <span>Community Forest Assoc. (CFA - {revenueSplit.cfa}%)</span>
                  <span>KES {cfaShare.toLocaleString()}</span>
                </div>
                <div className="d-flex justify-content-between small text-secondary tabular-nums">
                  <span>PwaniEco Platform ({revenueSplit.platform}%)</span>
                  <span>KES {platformShare.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
