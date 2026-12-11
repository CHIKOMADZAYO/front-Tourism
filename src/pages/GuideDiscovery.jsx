import { useEffect, useMemo, useState } from 'react';
import { TOUR_GUIDES } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';
import { api, hubCode, mapGuideExperiences } from '../api/client';

const SPECIALTIES = [
  { value: 'GUIDED_TOUR', label: 'Guided eco-tours' },
  { value: 'MANGROVE_ECO', label: 'Mangrove eco-tours' },
];

export default function GuideDiscovery({
  initialKeyword = '',
  initialDestination = 'all',
  onNavigate,
  onSelectGuide,
}) {
  const [keyword, setKeyword] = useState(initialKeyword || '');
  const [destination, setDestination] = useState(initialDestination || 'all');
  const [selectedSpecs, setSelectedSpecs] = useState([]);
  const [language, setLanguage] = useState('all');
  const [minYears, setMinYears] = useState(0);
  const [guides, setGuides] = useState([]);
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
        setGuides(mapGuideExperiences(items.filter((x) => !['BOAT_CHARTER', 'REEF_SNORKEL'].includes(x.category) && x.provider_type !== 'BOAT_CAPTAIN')));
        setLoadError('');
      } catch (err) { if (alive) setLoadError(err.message); }
      finally { if (alive) setLoading(false); }
    }, keyword.trim() ? 350 : 0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [keyword, destination]);

  const toggleSpec = (specValue) => {
    setSelectedSpecs((prev) =>
      prev.includes(specValue) ? prev.filter((item) => item !== specValue) : [...prev, specValue]
    );
  };

  const resetFilters = () => {
    setKeyword('');
    setDestination('all');
    setSelectedSpecs([]);
    setLanguage('all');
    setMinYears(0);
  };

  const filteredGuides = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return (loadError ? TOUR_GUIDES : guides).filter((guide) => {
      const searchable = `${guide.name} ${guide.location} ${guide.summary} ${guide.languages.join(' ')}`.toLowerCase();
      const matchesKw = (!loadError && kw) || !kw || searchable.includes(kw);
      const matchesDest = destination === 'all' || guide.destination === destination;
      const matchesLang = Boolean(loadError) ? language === 'all' || guide.languages.includes(language) : true;
      const matchesExp = Boolean(loadError) ? guide.experienceYears >= minYears : true;
      const matchesSpecs =
        selectedSpecs.length === 0 || selectedSpecs.some((spec) => guide.specialties.includes(spec));
      return matchesKw && matchesDest && matchesLang && matchesExp && matchesSpecs;
    });
  }, [guides, loadError, keyword, destination, selectedSpecs, language, minYears]);

  return (
    <div className="bg-white">
      {/* Header & Search */}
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
            <span className="text-dark fw-medium">Find a Tour Guide</span>
          </nav>

          <h1 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
            Local Coastal Tour Guides
          </h1>
          <p className="text-secondary mb-4">
            Book verified Swahili historians, food guides, and nature specialists across Mombasa, Diani, Watamu, Kilifi, and Lamu.
          </p>
          {loadError && <div className="alert alert-warning py-2 small">Could not load live guide recommendations: {loadError}. Showing sample listings.</div>}
          {!loadError && keyword.trim() && !loading && <p className="small text-primary mb-2">AI ranked live listings for “{keyword.trim()}”.</p>}

          <form onSubmit={(e) => e.preventDefault()} className="row g-3 align-items-end">
            <div className="col-12 col-md-5">
              <label htmlFor="guide-keyword" className="form-label small fw-semibold">
                Search guide, language, or tour
              </label>
              <input
                id="guide-keyword"
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. Old Town, Swahili Food, French..."
                className="form-control"
              />
            </div>
            <div className="col-12 col-sm-6 col-md-4">
              <label htmlFor="guide-dest" className="form-label small fw-semibold">
                Destination
              </label>
              <select
                id="guide-dest"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="form-select"
              >
                <option value="all">All Coastal Destinations</option>
                <option value="Mombasa">Mombasa</option>
                <option value="Watamu">Watamu</option>
                <option value="Kilifi">Kilifi</option>
                <option value="Lamu">Lamu</option>
                <option value="Diani">Diani</option>
              </select>
            </div>
            <div className="col-12 col-sm-6 col-md-3">
              <button
                type="submit"
                className="btn btn-pw-primary w-100 d-inline-flex align-items-center justify-content-center gap-2"
              >
                <span className="material-symbols-outlined" aria-hidden="true">search</span>
                <span>Find Guides</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="py-4 py-lg-5">
        <div className="container">
          <div className="row g-4 align-items-start">
            {/* Filter Sidebar */}
            <aside className="col-12 col-lg-3">
              <div className="pw-card p-4 d-flex flex-column gap-4">
                <div className="d-flex align-items-center justify-content-between">
                  <h2 className="h5 fw-bold mb-0">Filters</h2>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
                  >
                    Reset
                  </button>
                </div>

                <div>
                  <h3 className="small fw-semibold mb-2">Tour Speciality</h3>
                  <div className="d-flex flex-column gap-2">
                    {SPECIALTIES.map((spec) => (
                      <div key={spec.value} className="form-check">
                        <input
                          id={`spec-${spec.value}`}
                          type="checkbox"
                          checked={selectedSpecs.includes(spec.value)}
                          onChange={() => toggleSpec(spec.value)}
                          className="form-check-input"
                        />
                        <label htmlFor={`spec-${spec.value}`} className="form-check-label small">
                          {spec.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-top">
                  <label htmlFor="guide-lang" className="form-label small fw-semibold">
                    Languages
                  </label>
                  <select
                    id="guide-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="form-select"
                    disabled={!loadError}
                  >
                    <option value="all">Any Language</option>
                    <option value="English">English</option>
                    <option value="Swahili">Swahili</option>
                    <option value="French">French</option>
                    <option value="Italian">Italian</option>
                    <option value="Arabic">Arabic</option>
                  </select>
                </div>

                <div className="pt-3 border-top">
                  <label htmlFor="guide-exp" className="form-label small fw-semibold">
                    Experience
                  </label>
                  <select
                    id="guide-exp"
                    value={minYears}
                    onChange={(e) => setMinYears(Number(e.target.value))}
                    className="form-select"
                    disabled={!loadError}
                  >
                    <option value={0}>Any experience</option>
                    <option value={5}>5+ years</option>
                    <option value={8}>8+ years</option>
                  </select>
                  {!loadError && <p className="small text-secondary mt-2 mb-0">Language and experience years aren’t included in live listings yet.</p>}
                </div>
              </div>
            </aside>

            {/* Guides Grid */}
            <div className="col-12 col-lg-9">
              <p className="text-secondary pb-3 mb-4 border-bottom tabular-nums">
                Showing {filteredGuides.length} verified local tour guide{filteredGuides.length === 1 ? '' : 's'}
              </p>

              {loading ? <div className="pw-card p-5 text-center text-secondary">Finding matching local guides…</div> : filteredGuides.length === 0 ? (
                <div className="pw-card p-5 text-center">
                  <h2 className="h5 fw-semibold mb-2">No guides match these criteria</h2>
                  <p className="text-secondary small mb-3">
                    Clear one or more filters to browse all verified coastal guides.
                  </p>
                  <button type="button" onClick={resetFilters} className="btn btn-pw-primary btn-sm">
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="row g-4">
                  {filteredGuides.map((guide) => (
                    <div key={guide.id} className="col-12 col-md-6 d-flex">
                      <article className="pw-card p-4 d-flex flex-column justify-content-between gap-3 w-100">
                        <div>
                          <div className="d-flex align-items-start gap-3 mb-3">
                            <CoastalImage
                              src={guide.avatar}
                              alt={guide.name}
                              className="rounded-circle object-fit-cover border flex-shrink-0"
                              style={{ width: '64px', height: '64px' }}
                              fallbackTitle={guide.name}
                            />
                            <div className="min-w-0">
                              <div className="d-flex align-items-center gap-1">
                                <h3 className="h5 fw-bold mb-0">{guide.name}</h3>
                                <span
                                  className="material-symbols-outlined text-primary"
                                  style={{ fontSize: '1.1rem', fontVariationSettings: "'FILL' 1" }}
                                  aria-label="Verified guide"
                                >
                                  verified
                                </span>
                              </div>
                              <p className="small text-secondary mb-1 tabular-nums">
                                {guide.location} · {guide.experienceYears} yrs experience
                              </p>
                              {keyword.trim() && <span className="badge text-bg-primary mb-1">AI relevance {guide.aiMatchScore.toFixed(2)}</span>}
                              <p className="small fw-semibold text-dark mb-0 tabular-nums">
                                ★ {guide.rating.toFixed(1)} ({guide.reviewCount} reviews)
                              </p>
                            </div>
                          </div>

                          <p className="small text-secondary mb-0">
                            Languages: {guide.languages.join(', ')}. {guide.summary}
                          </p>
                        </div>

                        <div className="pt-3 border-top d-flex align-items-center justify-content-between">
                          <div>
                            <span className="small text-secondary d-block">From</span>
                            <span className="fw-bold text-primary tabular-nums">
                              KES {guide.pricePerGuest.toLocaleString()}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectGuide(guide.id)}
                            className="btn btn-pw-primary btn-sm text-nowrap"
                          >
                            View Profile
                          </button>
                        </div>
                      </article>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
