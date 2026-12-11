import { COASTAL_HUBS, IMAGES } from '../data/pwaniecoData';
import { CoastalImage } from '../components/SharedUI';
import { applyRevenueSplit, FALLBACK_REVENUE_SPLIT } from '../api/client';

const HOW_IT_WORKS = [
  {
    icon: 'payments',
    title: 'Book & Pay via M-Pesa',
    desc: 'Choose a verified boat or guide, pick your date and guests, and confirm with M-Pesa — the price per guest is shown up front.',
  },
  {
    icon: 'chat',
    title: 'Coordinate on WhatsApp',
    desc: 'Your confirmation unlocks a direct chat with your captain or guide for the jetty pin, tide timing, and gear prep.',
  },
  {
    icon: 'qr_code_2',
    title: 'Check In with QR',
    desc: 'Show your QR pass at the jetty or meeting point. Your provider scans it to check you in and start the experience.',
  },
  {
    icon: 'star',
    title: 'Review Your Trip',
    desc: 'After the experience, leave a verified review from your Tourist Dashboard to help other travellers and reward great providers.',
  },
];

const VALUES = [
  {
    icon: 'verified',
    title: 'Verified Local Providers',
    desc: 'Captains list with a KMA permit and guides with a TRA licence. Every listing on PwaniEco is a verified boat charter or a licensed guided experience — no middlemen, no informal beach touts.',
  },
  {
    icon: 'eco',
    title: 'Community Revenue Sharing',
    desc: '{community}% of every booking goes back to the coast: {bmu}% to the Beach Management Unit (BMU) and {cfa}% to the Community Forest Association (CFA), alongside the provider’s {provider}% share and {platform}% funding PwaniEco platform operations.',
  },
  {
    icon: 'waves',
    title: 'Built for Coastal Realities',
    desc: 'Tides, reef conditions, and weekend demand change fast on the coast. PwaniEco AI matches bookings to nearby verified boats and guides so popular hubs like Diani stay balanced, not overbooked.',
  },
];

export default function AboutPage({ onNavigate, revenueSplit = FALLBACK_REVENUE_SPLIT }) {
  const totalBoats = COASTAL_HUBS.reduce((sum, hub) => sum + hub.boatsCount, 0);
  const totalGuides = COASTAL_HUBS.reduce((sum, hub) => sum + hub.guidesCount, 0);

  const stats = [
    { value: COASTAL_HUBS.length, label: 'Coastal hubs' },
    { value: totalBoats, label: 'Verified boats' },
    { value: totalGuides, label: 'Licensed guides' },
    { value: `${revenueSplit.community}%`, label: 'Shared with BMU & CFA' },
  ];

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section
        className="border-bottom py-5"
        style={{ background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)' }}
      >
        <div className="container py-lg-2">
          <div style={{ maxWidth: '760px' }}>
            <p className="small fw-semibold text-primary mb-2">About PwaniEco</p>
            <h1
              className="fw-bold mb-3 text-balance"
              style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.75rem)', letterSpacing: '-0.02em' }}
            >
              Connecting Travellers with the People Who Know the Coast Best
            </h1>
            <p className="text-secondary mb-0" style={{ lineHeight: 1.7 }}>
              PwaniEco is an AI-powered marketplace for Kenya&apos;s coastline. It brings verified dhow
              captains and licensed local tour guides together with travellers in Mombasa, Diani,
              Watamu, Kilifi, and Lamu — replacing ad-hoc beach bargaining with transparent per-guest
              pricing, M-Pesa payment, WhatsApp coordination, and QR jetty check-in.
            </p>
          </div>

          <div className="row g-3 mt-1">
            {stats.map((stat) => (
              <div key={stat.label} className="col-6 col-lg-3 d-flex">
                <div className="pw-card p-3 p-md-4 w-100 text-center text-sm-start">
                  <p className="h3 fw-bold text-primary mb-1 tabular-nums">{stat.value}</p>
                  <p className="small text-secondary mb-0">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Two Services */}
      <section className="py-5 bg-white">
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '640px' }}>
            <h2 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
              Two Ways to Experience the Coast
            </h2>
            <p className="text-secondary mb-0">
              Every listing on PwaniEco is focused exclusively on verified boat charters and local
              guided experiences.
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
                      Traditional Swahili dhow cruises, private speedboats, Kisite reef snorkelling
                      excursions, glass-bottom coral trips, and deep-sea fishing charters — each
                      captain operating a KMA-permitted vessel.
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
                      Walk Mombasa Old Town and Lamu&apos;s UNESCO alleys with TRA-licensed historians,
                      sample Swahili street food, and explore Arabuko Sokoke and Mida Creek with
                      guides who call the coast home.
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

      {/* How It Works */}
      <section className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '640px' }}>
            <h2 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
              How PwaniEco Works
            </h2>
            <p className="text-secondary mb-0">
              From first search to verified review, every step is built for smooth coastal bookings.
            </p>
          </div>

          <div className="row g-3">
            {HOW_IT_WORKS.map((step, index) => (
              <div key={step.title} className="col-12 col-sm-6 col-lg-3 d-flex">
                <div className="pw-card p-4 d-flex flex-column gap-2 w-100">
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <div
                      className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
                      style={{ width: '40px', height: '40px', backgroundColor: '#1D4ED8' }}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">{step.icon}</span>
                    </div>
                    <span className="small fw-bold text-primary tabular-nums">0{index + 1}</span>
                  </div>
                  <h3 className="h6 fw-semibold mb-1">{step.title}</h3>
                  <p className="small text-secondary mb-0">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What We Stand For */}
      <section className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '640px' }}>
            <h2 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
              What We Stand For
            </h2>
            <p className="text-secondary mb-0">
              PwaniEco exists so tourism income reaches the captains, guides, and coastal communities
              who protect and share Kenya&apos;s shore.
            </p>
          </div>

          <div className="row g-3">
            {VALUES.map((value) => (
              <div key={value.title} className="col-12 col-lg-4 d-flex">
                <div className="pw-card p-4 d-flex flex-column gap-2 w-100">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-3 text-white mb-1"
                    style={{ width: '40px', height: '40px', backgroundColor: '#00A6A6', color: '#002020' }}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">{value.icon}</span>
                  </div>
                  <h3 className="h6 fw-semibold mb-1">{value.title}</h3>
                  <p className="small text-secondary mb-0">{applyRevenueSplit(value.desc, revenueSplit)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Coastal Hubs */}
      <section className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '640px' }}>
            <h2 className="fw-bold mb-2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.125rem)' }}>
              Five Coastal Hubs, One Marketplace
            </h2>
            <p className="text-secondary mb-0">
              Trusted operators and guides across Kenya&apos;s premier ocean destinations. Select a hub
              to see its boats.
            </p>
          </div>

          <div className="row g-3">
            {COASTAL_HUBS.map((hub) => (
              <div key={hub.id} className="col-12 col-sm-6 col-lg d-flex">
                <button
                  type="button"
                  onClick={() => onNavigate('boats', { destination: hub.id })}
                  className="pw-card pw-card-hover p-3 text-start w-100"
                >
                  <span className="fw-semibold d-block mb-1">{hub.name}</span>
                  <span className="small text-secondary tabular-nums">
                    {hub.boatsCount} boats · {hub.guidesCount} guides
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Next Steps */}
      <section className="py-5 border-top bg-white">
        <div className="container py-lg-2">
          <div className="pw-card p-4 p-md-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-4">
            <div>
              <h2 className="h4 fw-bold mb-2">Questions before you set sail?</h2>
              <p className="text-secondary mb-0" style={{ maxWidth: '520px' }}>
                Read our frequently asked questions, or talk to the PwaniEco team about bookings,
                listing your boat or guiding services, and partnerships.
              </p>
            </div>
            <div className="d-flex flex-column flex-sm-row gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('faqs')}
                className="btn btn-pw-secondary d-inline-flex align-items-center justify-content-center gap-2"
              >
                <span className="material-symbols-outlined" aria-hidden="true">help</span>
                <span>Read FAQs</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="btn btn-pw-primary d-inline-flex align-items-center justify-content-center gap-2"
              >
                <span className="material-symbols-outlined" aria-hidden="true">mail</span>
                <span>Contact Us</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
