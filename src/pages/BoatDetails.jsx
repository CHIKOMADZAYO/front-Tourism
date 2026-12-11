import { useEffect, useState } from 'react';
import { BOAT_CHARTERS } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';
import { api, FALLBACK_REVENUE_SPLIT, mapExperience } from '../api/client';

export default function BoatDetails({ boatId, revenueSplit = FALLBACK_REVENUE_SPLIT, onNavigate, onBookService }) {
  const [liveBoat, setLiveBoat] = useState(null);
  useEffect(() => { if (/^\d+$/.test(String(boatId))) api.experiences().then((items) => setLiveBoat(mapExperience(items.find((x) => String(x.id) === String(boatId))))).catch(() => {}); }, [boatId]);
  const boat = liveBoat || BOAT_CHARTERS.find((b) => b.id === boatId) || BOAT_CHARTERS[0];
  const [date, setDate] = useState('2026-12-18');
  const [slot, setSlot] = useState('16:00');
  const [guests, setGuests] = useState(2);

  const estimatedTotal = boat.pricePerGuest * guests;
  const providerPayout = Math.round(estimatedTotal * (revenueSplit.provider / 100));
  const bmuShare = Math.round(estimatedTotal * (revenueSplit.bmu / 100));
  const cfaShare = Math.round(estimatedTotal * (revenueSplit.cfa / 100));
  const platformShare = estimatedTotal - providerPayout - bmuShare - cfaShare;

  const guestCounts = [1, 2, 4, 6, 8, 10].filter((n) => n <= boat.capacity);

  const handleBookBoat = () => {
    onBookService({
      serviceId: boat.id,
      serviceType: 'boat',
      serviceTitle: boat.name,
      destination: boat.destination,
      pricePerGuest: boat.pricePerGuest,
      providerName: boat.captain,
      whatsapp: boat.whatsapp,
      jetty: boat.jetty,
      image: boat.image,
      date,
      guests,
      notes: `Preferred departure: ${slot === '08:30' ? '08:30 AM Morning Tide' : '04:00 PM Sunset Sail'}.`,
    });
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container">
        <nav aria-label="Breadcrumb" className="small text-secondary mb-4">
          <button
            type="button"
            onClick={() => onNavigate('homepage')}
            className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
          >
            Marketplace
          </button>
          <span className="mx-2">/</span>
          <button
            type="button"
            onClick={() => onNavigate('boats')}
            className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
          >
            Explore Boats
          </button>
          <span className="mx-2">/</span>
          <span className="text-dark fw-medium">{boat.name}</span>
        </nav>

        <div className="row g-4 align-items-start">
          {/* Left Vessel Gallery, Specs, Safety & Captain */}
          <div className="col-12 col-lg-8 d-flex flex-column gap-4">
            <div className="rounded-4 overflow-hidden border" style={{ aspectRatio: '16 / 9' }}>
              <CoastalImage
                src={boat.image}
                alt={boat.name}
                className="w-100 h-100 object-fit-cover"
                fallbackTitle={boat.name}
              />
            </div>

            <section className="pw-card p-4">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <p className="small fw-semibold text-primary mb-0">
                  {boat.destination} · {boat.category}
                </p>
                <span className="small text-secondary">·</span>
                <span className="small fw-semibold text-success d-inline-flex align-items-center gap-1">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '1rem', fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  KMA Inspected Vessel
                </span>
              </div>

              <h1 className="h2 fw-bold mb-2">{boat.name}</h1>
              <p className="small text-secondary mb-3 tabular-nums">
                Operated by {boat.captain} · ★ {boat.rating.toFixed(1)} ({boat.reviewCount} verified reviews)
              </p>

              <div className="row g-3 pt-3 border-top">
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Departure Jetty</span>
                  <span className="small fw-semibold text-dark">{boat.jetty}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Max Capacity</span>
                  <span className="small fw-semibold text-dark tabular-nums">{boat.capacity} Guests</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Duration</span>
                  <span className="small fw-semibold text-dark tabular-nums">{boat.duration}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Safety Permit</span>
                  <span className="font-mono-code small fw-semibold text-dark">{boat.permit}</span>
                </div>
              </div>
            </section>

            {/* Inclusions & Safety Gear */}
            <div className="row g-4">
              <div className="col-12 col-md-6 d-flex">
                <section className="pw-card p-4 w-100">
                  <h2 className="h5 fw-bold mb-3">Trip Highlights &amp; Inclusions</h2>
                  <ul className="list-unstyled d-flex flex-column gap-2 small text-secondary mb-0">
                    {boat.highlights.map((hl) => (
                      <li key={hl} className="d-flex align-items-start gap-2">
                        <span className="material-symbols-outlined text-primary flex-shrink-0" style={{ fontSize: '1.1rem' }} aria-hidden="true">
                          check_circle
                        </span>
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="col-12 col-md-6 d-flex">
                <section className="pw-card p-4 w-100">
                  <h2 className="h5 fw-bold mb-3">Safety Gear &amp; Captain Bio</h2>
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <CoastalImage src={boat.captainPhoto} alt={`Portrait of ${boat.captain}`} className="rounded-circle object-fit-cover border flex-shrink-0" style={{ width: '64px', height: '64px' }} fallbackTitle={boat.captain} />
                    <span className="small fw-semibold">{boat.captain}</span>
                  </div>
                  <p className="small text-secondary mb-2">
                    {boat.captain} is a licensed coastal skipper registered with the local Beach Management Unit (BMU) in {boat.destination}.
                  </p>
                  <ul className="list-unstyled d-flex flex-column gap-2 small text-secondary mb-0">
                    <li className="d-flex justify-content-between">
                      <span>Life Jackets (Adult &amp; Child)</span>
                      <span className="fw-semibold text-success tabular-nums">{boat.capacity} Ready</span>
                    </li>
                    <li className="d-flex justify-content-between">
                      <span>VHF Marine Radio &amp; First Aid</span>
                      <span className="fw-semibold text-success">Onboard</span>
                    </li>
                    <li className="d-flex justify-content-between">
                      <span>WhatsApp Jetty Coordination</span>
                      <span className="fw-semibold text-primary">Included</span>
                    </li>
                  </ul>
                </section>
              </div>
            </div>
          </div>

          {/* Right Sticky Boat Booking Panel */}
          <aside className="col-12 col-lg-4">
            <div className="pw-card p-4 shadow-sm position-sticky" style={{ top: '5.25rem' }}>
              <div className="d-flex align-items-baseline justify-content-between mb-3">
                <h2 className="h5 fw-bold mb-0">Book This Vessel</h2>
                <span className="fw-bold text-primary tabular-nums">
                  KES {boat.pricePerGuest.toLocaleString()} / guest
                </span>
              </div>

              <div className="d-flex flex-column gap-3">
                <div>
                  <label htmlFor="bd-date" className="form-label small fw-semibold">
                    Departure Date
                  </label>
                  <input
                    id="bd-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div>
                  <label htmlFor="bd-slot" className="form-label small fw-semibold">
                    Tide Window
                  </label>
                  <select
                    id="bd-slot"
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                    className="form-select"
                  >
                    <option value="08:30">08:30 AM — Morning Tide</option>
                    <option value="16:00">04:00 PM — Sunset Sail</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="bd-guests" className="form-label small fw-semibold">
                    Participants
                  </label>
                  <select
                    id="bd-guests"
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="form-select"
                  >
                    {guestCounts.map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pw-card-subtle p-3 d-flex flex-column gap-1">
                  <span className="small fw-semibold">M-Pesa Community Split</span>
                  <div className="d-flex justify-content-between small text-secondary tabular-nums">
                    <span>Captain Payout ({revenueSplit.provider}%)</span>
                    <span>KES {providerPayout.toLocaleString()}</span>
                  </div>
                  <div className="d-flex justify-content-between small text-secondary tabular-nums">
                    <span>BMU &amp; CFA Conservation ({revenueSplit.community}%)</span>
                    <span>KES {(bmuShare + cfaShare).toLocaleString()}</span>
                  </div>
                  <div className="d-flex justify-content-between small text-secondary tabular-nums">
                    <span>PwaniEco Platform ({revenueSplit.platform}%)</span>
                    <span>KES {platformShare.toLocaleString()}</span>
                  </div>
                </div>

                <div className="pt-3 border-top d-flex align-items-center justify-content-between">
                  <span className="small text-secondary">Estimated total</span>
                  <span className="h5 fw-bold text-primary mb-0 tabular-nums">
                    KES {estimatedTotal.toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleBookBoat}
                  className="btn btn-pw-primary w-100 py-2"
                >
                  Continue to Checkout
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
