import { useEffect, useMemo, useState } from 'react';
import { BOAT_CHARTERS } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';
import { api, hubCode, mapExperience } from '../api/client';

export default function BoatDiscovery({
  initialKeyword = '',
  initialDestination = 'all',
  onNavigate,
  onSelectBoat,
  onBookService,
}) {
  const [keyword, setKeyword] = useState(initialKeyword || '');
  const [destination, setDestination] = useState(initialDestination || 'all');
  const [category, setCategory] = useState('all');
  const [boats, setBoats] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const hub = destination === 'all' ? '' : hubCode(destination);
        const items = keyword.trim()
          ? (await api.searchExperiences(keyword.trim(), hub)).results
          : await api.experiences({ coastal_hub: hub });
        if (!alive) return;
        setBoats(items.filter((x) => ['BOAT_CHARTER', 'REEF_SNORKEL'].includes(x.category) || x.provider_type === 'BOAT_CAPTAIN').map(mapExperience));
        setLoadError('');
      } catch (err) { if (alive) setLoadError(err.message); }
      finally { if (alive) setLoading(false); }
    }, keyword.trim() ? 350 : 0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [keyword, destination]);

  const filteredBoats = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return (loadError ? BOAT_CHARTERS : boats).filter((boat) => {
      const matchesKw =
        (!loadError && kw) || !kw ||
        boat.name.toLowerCase().includes(kw) ||
        boat.destination.toLowerCase().includes(kw) ||
        boat.captain.toLowerCase().includes(kw) ||
        boat.category.toLowerCase().includes(kw);
      const matchesDest = destination === 'all' || boat.destination === destination;
      const matchesCat = category === 'all' || boat.categoryCode === category ||
        (category === 'BOAT_CHARTER' && boat.category === 'Dhow Cruise') ||
        (category === 'REEF_SNORKEL' && boat.category === 'Snorkelling & Reef');
      return matchesKw && matchesDest && matchesCat;
    });
  }, [boats, loadError, keyword, destination, category]);

  const handleReset = () => {
    setKeyword('');
    setDestination('all');
    setCategory('all');
  };

  return (
    <div className="bg-white">
      <section className="border-bottom py-4 py-lg-5">
        <div className="container">
          <nav aria-label="Breadcrumb" className="small text-secondary mb-2">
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
              onClick={() => onNavigate('homepage')}
              className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
            >
              Marketplace
            </button>
            <span className="mx-2">/</span>
            <span className="text-dark fw-medium">Explore Boats</span>
          </nav>

          <h1 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
            Coastal Boat Charters &amp; Dhow Cruises
          </h1>
          <p className="text-secondary mb-4">
            Book KMA-verified Swahili dhows, reef snorkelling boats, and private charters across Kenya&apos;s coastline.
          </p>
          {loadError && <div className="alert alert-warning py-2 small">Could not load live boat recommendations: {loadError}. Showing sample listings.</div>}
          {!loadError && keyword.trim() && !loading && <p className="small text-primary mb-2">AI ranked live listings for “{keyword.trim()}”.</p>}

          <form onSubmit={(e) => e.preventDefault()} className="row g-3 align-items-end">
            <div className="col-12 col-md-5">
              <label htmlFor="boat-search" className="form-label small fw-semibold">
                Search vessel, captain, or reef
              </label>
              <input
                id="boat-search"
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. Dhow, Kisite, Glass-Bottom..."
                className="form-control"
              />
            </div>
            <div className="col-6 col-md-3">
              <label htmlFor="boat-dest" className="form-label small fw-semibold">
                Destination
              </label>
              <select
                id="boat-dest"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="form-select"
              >
                <option value="all">All Coastal Hubs</option>
                <option value="Diani">Diani</option>
                <option value="Mombasa">Mombasa</option>
                <option value="Watamu">Watamu</option>
                <option value="Kilifi">Kilifi</option>
                <option value="Lamu">Lamu</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="boat-cat" className="form-label small fw-semibold">
                Trip Type
              </label>
              <select
                id="boat-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="form-select"
              >
                <option value="all">All Types</option>
                <option value="BOAT_CHARTER">Boat charter</option>
                <option value="REEF_SNORKEL">Reef snorkelling</option>
              </select>
            </div>
            <div className="col-12 col-md-2">
              <button type="button" onClick={handleReset} className="btn btn-pw-secondary w-100">
                Reset
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="py-4 py-lg-5">
        <div className="container">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-4 border-bottom">
            <p className="text-secondary mb-0 tabular-nums">
              Showing {filteredBoats.length} verified boat charter{filteredBoats.length === 1 ? '' : 's'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
            >
              Looking for a walking tour guide instead? →
            </button>
          </div>

          {loading ? <div className="pw-card p-5 text-center text-secondary">Finding matching coastal boats…</div> : filteredBoats.length === 0 ? (
            <div className="pw-card p-5 text-center">
              <h2 className="h5 fw-semibold mb-2">No boats match your filters</h2>
              <p className="text-secondary small mb-3">
                Try clearing your destination or trip type filter to view all verified coastal vessels.
              </p>
              <button type="button" onClick={handleReset} className="btn btn-pw-primary btn-sm">
                Show All Boats
              </button>
            </div>
          ) : (
            <div className="row g-4">
              {filteredBoats.map((boat) => (
                <div key={boat.id} className="col-12 col-md-6 col-lg-4 d-flex">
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
                        <div className="d-flex align-items-center gap-2 small text-secondary mb-2 tabular-nums">
                          <CoastalImage src={boat.captainPhoto} alt={`Portrait of ${boat.captain}`} className="rounded-circle object-fit-cover border flex-shrink-0" style={{ width: '36px', height: '36px' }} fallbackTitle={boat.captain} />
                          <span>{boat.captain} · Max {boat.capacity} guests · ★ {boat.rating} ({boat.reviewCount})</span>
                        </div>
                        {keyword.trim() && <span className="badge text-bg-primary mb-2">AI relevance {boat.aiMatchScore.toFixed(2)}</span>}
                        <p className="small text-secondary mb-0">
                          Departs {boat.jetty} · {boat.permit}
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
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectBoat(boat.id)}
                          className="btn btn-pw-secondary btn-sm text-nowrap"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() =>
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
                            })
                          }
                          className="btn btn-pw-primary btn-sm text-nowrap"
                        >
                          Book Boat
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
