import { useState } from 'react';
import { BOAT_CHARTERS, COASTAL_HUBS, TOUR_GUIDES } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';

export default function HomepageMarketplace({
  onNavigate,
  onSearchMarketplace,
  onSelectBoat,
  onSelectGuide,
}) {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [destination, setDestination] = useState('all');
  const [serviceKind, setServiceKind] = useState('boats');

  const featuredBoats = BOAT_CHARTERS.slice(0, 3);
  const topGuides = TOUR_GUIDES.slice(0, 3);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onSearchMarketplace({
      target: serviceKind,
      keyword: searchKeyword.trim(),
      destination,
    });
  };

  return (
    <div className="bg-white">
      {/* Marketplace Search Hero */}
      <section
        className="border-bottom py-5"
        style={{ background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)' }}
      >
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '700px' }}>
            <p className="small fw-semibold text-primary mb-2">
              PwaniEco Marketplace · Boats &amp; Local Guides
            </p>
            <h1
              className="fw-bold mb-2 text-balance"
              style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.75rem)', letterSpacing: '-0.02em' }}
            >
              Find Your Next Coastal Experience
            </h1>
            <p className="text-secondary mb-0">
              Search verified Swahili dhows, reef charters, and TRA-licensed guides across Mombasa, Diani, Watamu, Kilifi, and Lamu.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="pw-card p-3 p-md-4 shadow-sm">
            <div className="row g-3 align-items-end">
              <div className="col-12 col-md-4">
                <label htmlFor="hp-keyword" className="form-label small fw-semibold">
                  Search boat, reef, or guide
                </label>
                <input
                  id="hp-keyword"
                  type="search"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="e.g. Dhow sunset, Old Town, Kisite..."
                  className="form-control"
                />
              </div>
              <div className="col-6 col-md-3">
                <label htmlFor="hp-dest" className="form-label small fw-semibold">
                  Coastal Hub
                </label>
                <select
                  id="hp-dest"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="form-select"
                >
                  <option value="all">All Coastal Hubs</option>
                  <option value="Mombasa">Mombasa</option>
                  <option value="Diani">Diani</option>
                  <option value="Watamu">Watamu</option>
                  <option value="Kilifi">Kilifi</option>
                  <option value="Lamu">Lamu</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label htmlFor="hp-kind" className="form-label small fw-semibold">
                  Category
                </label>
                <select
                  id="hp-kind"
                  value={serviceKind}
                  onChange={(e) => setServiceKind(e.target.value)}
                  className="form-select"
                >
                  <option value="boats">Boats &amp; Charters</option>
                  <option value="guides">Local Tour Guides</option>
                </select>
              </div>
              <div className="col-12 col-md-2">
                <button
                  type="submit"
                  className="btn btn-pw-primary w-100 d-inline-flex align-items-center justify-content-center gap-2"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">search</span>
                  <span>Search</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Boats */}
      <section className="py-5">
        <div className="container">
          <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-2 mb-4">
            <div>
              <h2 className="h3 fw-bold mb-1">Featured Coastal Boats</h2>
              <p className="small text-secondary mb-0">
                KMA-inspected dhows, glass-bottom coral boats, and snorkelling charters.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('boats')}
              className="btn btn-link p-0 fw-semibold text-decoration-none text-nowrap"
            >
              View all boats ({BOAT_CHARTERS.length}) →
            </button>
          </div>

          <div className="row g-4">
            {featuredBoats.map((boat) => (
              <div key={boat.id} className="col-12 col-md-4 d-flex">
                <article className="pw-card overflow-hidden d-flex flex-column justify-content-between w-100">
                  <div>
                    <div style={{ aspectRatio: '16 / 10', overflow: 'hidden' }}>
                      <CoastalImage
                        src={boat.image}
                        alt={boat.name}
                        className="w-100 h-100 object-fit-cover"
                        fallbackTitle={boat.destination}
                      />
                    </div>
                    <div className="p-4">
                      <p className="small text-secondary mb-1 tabular-nums">
                        {boat.destination} · {boat.category} · {boat.duration}
                      </p>
                      <h3 className="h5 fw-bold mb-1">{boat.name}</h3>
                      <p className="small text-secondary mb-0 tabular-nums">
                        {boat.captain} · ★ {boat.rating} ({boat.reviewCount})
                      </p>
                    </div>
                  </div>
                  <div className="px-4 py-3 border-top d-flex align-items-center justify-content-between gap-2">
                    <div>
                      <span className="small text-secondary d-block">Per guest</span>
                      <span className="fw-bold text-primary tabular-nums">
                        KES {boat.pricePerGuest.toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectBoat(boat.id)}
                      className="btn btn-pw-primary btn-sm text-nowrap"
                    >
                      View Details
                    </button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top Local Tour Guides */}
      <section className="py-5 border-top">
        <div className="container">
          <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-2 mb-4">
            <div>
              <h2 className="h3 fw-bold mb-1">Top Local Tour Guides</h2>
              <p className="small text-secondary mb-0">
                TRA-licensed historians, Swahili culinary hosts, and coastal naturalists.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className="btn btn-link p-0 fw-semibold text-decoration-none text-nowrap"
            >
              View all guides ({TOUR_GUIDES.length}) →
            </button>
          </div>

          <div className="row g-4">
            {topGuides.map((guide) => (
              <div key={guide.id} className="col-12 col-md-4 d-flex">
                <article className="pw-card p-4 d-flex flex-column justify-content-between gap-3 w-100">
                  <div>
                    <div className="d-flex align-items-center gap-3 mb-3">
                      <CoastalImage
                        src={guide.avatar}
                        alt={guide.name}
                        className="rounded-circle object-fit-cover border flex-shrink-0"
                        style={{ width: '56px', height: '56px' }}
                        fallbackTitle={guide.name}
                      />
                      <div className="min-w-0">
                        <h3 className="h6 fw-bold mb-0">{guide.name}</h3>
                        <p className="small text-secondary mb-0 tabular-nums">
                          {guide.destination} · ★ {guide.rating.toFixed(1)} ({guide.reviewCount})
                        </p>
                      </div>
                    </div>
                    <p className="small text-secondary mb-0">
                      Languages: {guide.languages.join(', ')}. {guide.summary}
                    </p>
                  </div>
                  <div className="pt-3 border-top d-flex align-items-center justify-content-between">
                    <span className="fw-bold text-primary tabular-nums">
                      KES {guide.pricePerGuest.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectGuide(guide.id)}
                      className="btn btn-pw-secondary btn-sm text-nowrap"
                    >
                      View Profile
                    </button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Coastal Hubs */}
      <section className="py-5 border-top">
        <div className="container">
          <h2 className="h4 fw-bold mb-3">Browse by Coastal Hub</h2>
          <div className="row g-3 row-cols-2 row-cols-sm-3 row-cols-lg-5">
            {COASTAL_HUBS.map((hub) => (
              <div key={hub.id} className="col">
                <button
                  type="button"
                  onClick={() => onNavigate('boats', { destination: hub.id })}
                  className="pw-hub-card w-100 border-0 p-0 text-start"
                >
                  <CoastalImage
                    src={hub.image}
                    alt={hub.name}
                    className="w-100 h-100 object-fit-cover"
                    fallbackTitle={hub.name}
                  />
                  <div className="position-absolute top-0 start-0 w-100 h-100 pw-hub-scrim" />
                  <div className="position-absolute bottom-0 start-0 end-0 p-3 text-white">
                    <h3 className="h6 fw-bold mb-0">{hub.name}</h3>
                    <p className="small mb-0 tabular-nums" style={{ color: 'rgba(255,255,255,0.88)' }}>
                      {hub.boatsCount} boats · {hub.guidesCount} guides
                    </p>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
