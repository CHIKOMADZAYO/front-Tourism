import { useEffect, useState } from 'react';
import { TOUR_GUIDES } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';
import { api, mapExperience } from '../api/client';

export default function GuideProfile({ guideId, onNavigate, onBookService }) {
  const [liveGuide, setLiveGuide] = useState(null);
  useEffect(() => { if (String(guideId).startsWith('guide-')) api.experiences().then((items) => { const matches = items.filter((x) => `guide-${x.provider}` === String(guideId)); if (matches.length) setLiveGuide(mapExperience(matches[0])); }).catch(() => {}); }, [guideId]);
  const guide = liveGuide || TOUR_GUIDES.find((g) => g.id === guideId) || TOUR_GUIDES[0];
  const [selectedPkgId, setSelectedPkgId] = useState(guide.packages[0].id);
  const [date, setDate] = useState('2026-12-19');
  const [startTime, setStartTime] = useState('09:00');
  const [guests, setGuests] = useState(2);
  const [meetingPoint, setMeetingPoint] = useState(guide.packages[0].meetingPoint);

  useEffect(() => {
    const firstPkg = guide.packages[0];
    setSelectedPkgId(firstPkg.id);
    setMeetingPoint(firstPkg.meetingPoint);
  }, [guide]);

  const activePkg = guide.packages.find((p) => p.id === selectedPkgId) || guide.packages[0];
  const estimatedTotal = activePkg.price * guests;

  const handleSelectPackage = (pkg) => {
    setSelectedPkgId(pkg.id);
    setMeetingPoint(pkg.meetingPoint);
  };

  const handleProceed = () => {
    onBookService({
      serviceId: `${guide.id}:${activePkg.id}`,
      serviceType: 'guide',
      serviceTitle: `${guide.name} — ${activePkg.name}`,
      destination: guide.destination,
      pricePerGuest: activePkg.price,
      providerName: guide.name,
      whatsapp: guide.whatsapp,
      jetty: meetingPoint,
      image: activePkg.image,
      date,
      guests,
      notes: `Preferred start: ${startTime === '09:00' ? '09:00 AM' : '03:00 PM'}. Meeting point: ${meetingPoint}`,
    });
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container">
        <nav aria-label="Breadcrumb" className="small text-secondary mb-4">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
          >
            Home
          </button>
          <span className="mx-2">/</span>
          <button
            type="button"
            onClick={() => onNavigate('guides')}
            className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
          >
            Find a Guide
          </button>
          <span className="mx-2">/</span>
          <span className="text-dark fw-medium">{guide.name}</span>
        </nav>

        <div className="row g-4 align-items-start">
          {/* Left Profile & Packages */}
          <div className="col-12 col-lg-8 d-flex flex-column gap-4">
            <section className="pw-card p-4 d-flex flex-column flex-sm-row align-items-start gap-4">
              <CoastalImage
                src={guide.avatar}
                alt={`Portrait of ${guide.name}`}
                className="rounded-circle object-fit-cover border flex-shrink-0"
                style={{ width: '112px', height: '112px' }}
                fallbackTitle={guide.name}
              />
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <h1 className="h2 fw-bold mb-0">{guide.name}</h1>
                  <span className="small fw-semibold text-primary d-inline-flex align-items-center gap-1">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '1.05rem', fontVariationSettings: "'FILL' 1" }}
                      aria-hidden="true"
                    >
                      verified
                    </span>
                    Verified Guide
                  </span>
                </div>
                <p className="small text-secondary mb-2 tabular-nums">
                  {guide.location} · ★ {guide.rating.toFixed(1)} ({guide.reviewCount} reviews)
                </p>
                <p className="mb-0 text-dark" style={{ lineHeight: 1.6 }}>
                  {guide.bio}
                </p>
              </div>
            </section>

            {/* Guide Specs */}
            <section className="pw-card p-4">
              <div className="row g-3">
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Languages</span>
                  <span className="small fw-semibold text-dark">{guide.languages.join(', ')}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Experience</span>
                  <span className="small fw-semibold text-dark tabular-nums">{guide.experienceYears} Years</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Qualification</span>
                  <span className="small fw-semibold text-dark">{guide.qualification}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="small text-secondary d-block">Destinations</span>
                  <span className="small fw-semibold text-dark">{guide.destinationsLabel}</span>
                </div>
              </div>
            </section>

            {/* Available Tour Packages */}
            <section>
              <h2 className="h4 fw-bold mb-3">Available Tour Packages</h2>
              <div className="row g-4">
                {guide.packages.map((pkg) => {
                  const isSelected = pkg.id === activePkg.id;
                  return (
                    <div key={pkg.id} className="col-12 col-md-6 d-flex">
                      <article
                        className={`pw-card overflow-hidden d-flex flex-column justify-content-between w-100 ${
                          isSelected ? 'border-primary' : ''
                        }`}
                        style={isSelected ? { borderWidth: '2px' } : undefined}
                      >
                        <div>
                          <div style={{ aspectRatio: '4 / 3', overflow: 'hidden' }}>
                            <CoastalImage
                              src={pkg.image}
                              alt={pkg.name}
                              className="w-100 h-100 object-fit-cover"
                              fallbackTitle={pkg.name}
                            />
                          </div>
                          <div className="p-4">
                            <p className="small text-secondary mb-1 tabular-nums">
                              {guide.destination} · {pkg.duration} · Max {pkg.maxGuests} guests
                            </p>
                            <h3 className="h6 fw-bold mb-1">{pkg.name}</h3>
                            <p className="small text-secondary mb-0">{pkg.description}</p>
                          </div>
                        </div>
                        <div className="px-4 py-3 border-top d-flex align-items-center justify-content-between">
                          <span className="fw-bold text-primary tabular-nums">
                            KES {pkg.price.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSelectPackage(pkg)}
                            className={`btn btn-sm ${isSelected ? 'btn-pw-success' : 'btn-pw-primary'}`}
                          >
                            {isSelected ? 'Selected' : 'Select Package'}
                          </button>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Sticky Booking Panel */}
          <aside className="col-12 col-lg-4">
            <div className="pw-card p-4 shadow-sm position-sticky" style={{ top: '5.25rem' }}>
              <h2 className="h5 fw-bold mb-3">Book This Guide</h2>

              <div className="d-flex flex-column gap-3">
                <div>
                  <label htmlFor="pkg-select" className="form-label small fw-semibold">
                    Tour package
                  </label>
                  <select
                    id="pkg-select"
                    value={activePkg.id}
                    onChange={(e) => {
                      const found = guide.packages.find((p) => p.id === e.target.value);
                      if (found) handleSelectPackage(found);
                    }}
                    className="form-select"
                  >
                    {guide.packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} (KES {pkg.price.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="guide-date" className="form-label small fw-semibold">
                    Date
                  </label>
                  <input
                    id="guide-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div>
                  <label htmlFor="guide-time" className="form-label small fw-semibold">
                    Preferred start time
                  </label>
                  <select
                    id="guide-time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="form-select"
                  >
                    <option value="09:00">09:00 AM — Morning Walk</option>
                    <option value="15:00">03:00 PM — Afternoon Walk</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="guide-guests" className="form-label small fw-semibold">
                    Participants
                  </label>
                  <select
                    id="guide-guests"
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

                <div>
                  <label htmlFor="guide-meeting" className="form-label small fw-semibold">
                    Meeting point
                  </label>
                  <input
                    id="guide-meeting"
                    type="text"
                    value={meetingPoint}
                    onChange={(e) => setMeetingPoint(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div className="pt-3 border-top d-flex align-items-center justify-content-between">
                  <span className="small text-secondary">Estimated price</span>
                  <span className="h5 fw-bold text-primary mb-0 tabular-nums">
                    KES {estimatedTotal.toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleProceed}
                  className="btn btn-pw-primary w-100 py-2"
                >
                  Book This Guide
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
