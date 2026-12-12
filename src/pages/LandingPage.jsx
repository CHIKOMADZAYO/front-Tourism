import { useEffect, useState } from 'react';
import { COASTAL_HUBS, IMAGES } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';

const HERO_SLIDES = [
  {
    src: IMAGES.heroDhow,
    alt: 'Traditional Swahili wooden dhow sailing on turquoise waters along the Kenyan Coast',
    title: 'Kenyan Coast Dhow',
  },
  {
    src: IMAGES.sunsetDhow,
    alt: 'Traditional sunset dhow cruise on the Indian Ocean',
    title: 'Sunset Dhow Cruise',
  },
  {
    src: IMAGES.dianiHub,
    alt: 'Diani Beach on the Kenyan Coast',
    title: 'Diani',
  },
  {
    src: IMAGES.watamuHub,
    alt: 'Watamu Marine Park on the Kenyan Coast',
    title: 'Watamu',
  },
  {
    src: IMAGES.lamuHub,
    alt: 'Lamu Island and Shela channel on the Kenyan Coast',
    title: 'Lamu',
  },
];

const HERO_AUTOPLAY_MS = 5000;

import { FALLBACK_REVENUE_SPLIT } from '../api/client';

export default function LandingPage({ onNavigate, revenueSplit = FALLBACK_REVENUE_SPLIT }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, HERO_AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  return (
    <div>
      {/* Full-Bleed Hero Carousel */}
      <section
        className="pw-hero d-flex align-items-center text-white"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        aria-roledescription="carousel"
        aria-label="Kenyan Coast highlights"
      >
        {HERO_SLIDES.map((slide, index) => (
          <div
            key={slide.title}
            className={`position-absolute top-0 start-0 w-100 h-100 pw-hero-slide ${index === activeSlide ? 'is-active' : ''}`}
            aria-hidden={index !== activeSlide}
          >
            <CoastalImage
              src={slide.src}
              alt={index === activeSlide ? slide.alt : ''}
              className="w-100 h-100 object-fit-cover"
              fallbackTitle={slide.title}
              fetchPriority={index === 0 ? 'high' : undefined}
              width={1600}
              height={900}
            />
          </div>
        ))}
        <div className="position-absolute top-0 start-0 w-100 h-100 pw-hero-scrim-v" />
        <div className="position-absolute top-0 start-0 w-100 h-100 pw-hero-scrim-h" />

        <div className="container position-relative py-5" style={{ paddingTop: '6.5rem', paddingBottom: '4.5rem', zIndex: 10 }}>
          <div style={{ maxWidth: '680px' }}>
            <p className="small fw-semibold mb-3 d-inline-flex align-items-center gap-2" style={{ color: '#E7F5F5' }}>
              <span className="material-symbols-outlined" style={{ color: '#00A6A6' }} aria-hidden="true">
                auto_awesome
              </span>
              <span>AI-Powered Kenyan Coast Marketplace</span>
            </p>

            <h1
              className="fw-bold mb-3 text-balance"
              style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.25rem)', lineHeight: 1.15, letterSpacing: '-0.02em' }}
            >
              Book Boats &amp; Local Guides Across Kenya&apos;s Coast.
            </h1>

            <p className="fs-5 mb-4" style={{ color: 'rgba(255,255,255,0.9)', lineHeight: 1.6, maxWidth: '600px' }}>
              Connect directly with verified dhow captains and licensed coastal tour guides in Mombasa, Diani, Watamu, Kilifi, and Lamu—backed by smart AI matching, M-Pesa, and WhatsApp coordination.
            </p>

            <div className="d-flex flex-wrap align-items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('homepage')}
                className="btn btn-pw-primary d-inline-flex align-items-center gap-2 px-4 py-2"
              >
                <span className="material-symbols-outlined" aria-hidden="true">storefront</span>
                <span>Open Marketplace</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('boats')}
                className="btn btn-light fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
                style={{ color: '#1D4ED8', borderRadius: '10px' }}
              >
                <span className="material-symbols-outlined" aria-hidden="true">sailing</span>
                <span>Explore Boats</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guides')}
                className="btn btn-outline-light fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
                style={{ borderRadius: '10px' }}
              >
                <span className="material-symbols-outlined" aria-hidden="true">explore</span>
                <span>Find a Tour Guide</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className="position-absolute bottom-0 end-0 d-flex align-items-center gap-2 p-3 p-md-4"
          style={{ zIndex: 11 }}
          role="group"
          aria-label="Choose hero image"
        >
          {HERO_SLIDES.map((slide, index) => (
            <button
              key={slide.title}
              type="button"
              onClick={() => setActiveSlide(index)}
              aria-label={`Show ${slide.title}`}
              aria-current={index === activeSlide ? 'true' : undefined}
              className={`pw-hero-indicator ${index === activeSlide ? 'is-active' : ''}`}
            />
          ))}
        </div>
      </section>

      {/* Two Core Services Split Spotlight */}
      <section id="services" className="py-5 bg-white">
        <div className="container py-lg-3">
          <div className="mb-4" style={{ maxWidth: '640px' }}>
            <h2 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
              Two Ways to Experience the Coast
            </h2>
            <p className="text-secondary mb-0">
              Every listing on PwaniEco is focused exclusively on verified boat charters and local guided experiences.
            </p>
          </div>

          <div className="row g-4">
            <div className="col-12 col-lg-6 d-flex">
              <article className="pw-card overflow-hidden d-flex flex-column w-100">
                <div style={{ aspectRatio: '16 / 9', overflow: 'hidden' }}>
                  <CoastalImage
                    src={IMAGES.sunsetDhow}
                    alt="Traditional sunset dhow cruise on the Indian Ocean"
                    className="w-100 h-100 object-fit-cover"
                    fallbackTitle="Coastal Boat Charters"
                  />
                </div>
                <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between gap-3">
                  <div>
                    <p className="small fw-semibold text-primary mb-1">01. Marine &amp; Charters</p>
                    <h3 className="h4 fw-semibold mb-2">Coastal Boat Bookings</h3>
                    <p className="text-secondary small mb-0">
                      Traditional Swahili dhow cruises, private speedboats, Kisite reef snorkelling excursions, glass-bottom coral trips, and deep-sea fishing charters.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('boats')}
                      className="btn btn-pw-primary btn-sm d-inline-flex align-items-center gap-2"
                    >
                      <span>Browse Boat Trips</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }} aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            </div>

            <div className="col-12 col-lg-6 d-flex">
              <article className="pw-card overflow-hidden d-flex flex-column w-100">
                <div style={{ aspectRatio: '16 / 9', overflow: 'hidden' }}>
                  <CoastalImage
                    src={IMAGES.aminaGuide}
                    alt="Licensed coastal tour guide leading a walk in Mombasa Old Town"
                    className="w-100 h-100 object-fit-cover"
                    style={{ objectPosition: 'top center' }}
                    fallbackTitle="Coastal Tour Guides"
                  />
                </div>
                <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between gap-3">
                  <div>
                    <p className="small fw-semibold text-primary mb-1">02. Local Experts</p>
                    <h3 className="h4 fw-semibold mb-2">Coastal Tour Guide Bookings</h3>
                    <p className="text-secondary small mb-0">
                      Walk Mombasa Old Town and Lamu UNESCO alleys with licensed historians, sample Swahili street food, and explore Arabuko Sokoke and Mida Creek.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('guides')}
                      className="btn btn-pw-primary btn-sm d-inline-flex align-items-center gap-2"
                    >
                      <span>Find a Local Guide</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }} aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* PwaniEco AI & Post-Booking Workflow */}
      <section id="ai-platform" className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '640px' }}>
            <h2 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
              Built for Smooth Coastal Bookings
            </h2>
            <p className="text-secondary mb-0">
              Smart AI allocation, instant M-Pesa splits, direct WhatsApp coordination, and digital QR jetty check-in.
            </p>
          </div>

          <div className="row g-3">
            {[
              {
                icon: 'psychology',
                title: 'PwaniEco AI Matching',
                desc: 'PostGIS proximity & OR-Tools dispatch find verified boats or guides even during peak weekends.',
              },
              {
                icon: 'payments',
                title: 'M-Pesa & Eco Split',
                desc: `Seamless M-Pesa checkout that shares revenue with Providers (${revenueSplit.provider}%), BMU (${revenueSplit.bmu}%), CFA (${revenueSplit.cfa}%), and PwaniEco platform (${revenueSplit.platform}%).`,
              },
              {
                icon: 'chat',
                title: 'WhatsApp Coordination',
                desc: 'Automatically unlocks a direct wa.me link for jetty pins, tide adjustments, and gear prep.',
              },
              {
                icon: 'qr_code_2',
                title: 'QR Jetty Check-In',
                desc: 'Board with a scannable pass and leave verified traveller reviews once your trip wraps.',
              },
            ].map((item) => (
              <div key={item.title} className="col-12 col-sm-6 col-lg-3 d-flex">
                <div className="pw-card p-4 d-flex flex-column gap-2 w-100">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-3 text-white mb-1"
                    style={{ width: '40px', height: '40px', backgroundColor: '#1D4ED8' }}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>
                  </div>
                  <h3 className="h6 fw-semibold mb-1">{item.title}</h3>
                  <p className="small text-secondary mb-0">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Five Coastal Hubs */}
      <section id="coast-hubs" className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-2 mb-4">
            <div>
              <h2 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
                Explore Five Coastal Hubs
              </h2>
              <p className="text-secondary mb-0">
                Trusted operators and guides across Kenya&apos;s premier ocean destinations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('homepage')}
              className="btn btn-link p-0 fw-semibold text-decoration-none text-primary"
            >
              Open Full Marketplace
            </button>
          </div>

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
                    <h3 className="h5 fw-bold mb-0">{hub.name}</h3>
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

      {/* Choose Your PwaniEco Portal */}
      <section id="roles" className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <h2 className="h4 fw-bold mb-4">Choose Your PwaniEco Portal</h2>
          <div className="row g-3">
            {[
              {
                title: 'Tourist Dashboard',
                desc: 'View QR passes, WhatsApp links, and AI trip matches.',
                cta: 'Open Tourist View',
                page: 'tourist-dashboard',
              },
              {
                title: 'Provider Portal (Captains & Guides)',
                desc: 'Accept AI dispatch alerts and track M-Pesa payouts.',
                cta: 'Open Provider Portal',
                page: 'provider-dashboard',
              },
              {
                title: 'Admin AI Operations',
                desc: 'Monitor Green/Yellow/Red heatmaps and verifications.',
                cta: 'Open Admin Ops',
                page: 'admin-dashboard',
              },
            ].map((portal) => (
              <div key={portal.page} className="col-12 col-md-4 d-flex">
                <button
                  type="button"
                  onClick={() => onNavigate(portal.page)}
                  className="pw-card pw-card-hover p-4 text-start d-flex flex-column justify-content-between gap-3 w-100"
                >
                  <div>
                    <h3 className="h6 fw-semibold text-dark mb-1">{portal.title}</h3>
                    <p className="small text-secondary mb-0">{portal.desc}</p>
                  </div>
                  <span className="small fw-semibold text-primary">{portal.cta} →</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
