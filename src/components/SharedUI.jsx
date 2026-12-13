import { useEffect, useRef, useState } from 'react';
import { IMAGES } from '../data/pwaniecoData';

const ROLE_LABELS = {
  TOURIST: 'Tourist',
  TOUR_GUIDE: 'Tour Guide',
  BOAT_CAPTAIN: 'Boat Captain',
  ADMIN: 'Admin',
};

function getInitials(name, email) {
  const source = (name || email || '').trim();
  if (!source) return '?';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

export function PwaniLogo({ variant = 'light' }) {
  const isDarkBg = variant === 'dark';
  return (
    <span className="d-inline-flex align-items-center gap-2 text-decoration-none">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={isDarkBg ? '#00A6A6' : '#1D4ED8'} />
        <path d="M16 6L23 20H16V6Z" fill="#FFFFFF" />
        <path d="M15 9L9 20H15V9Z" fill={isDarkBg ? '#E7F5F5' : '#DBEAFE'} />
        <path
          d="M6 22.5C8.5 24 11.5 24 14 22.5C16.5 21 19.5 21 22 22.5C23.5 23.4 25 23.6 26 23.3"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="fw-bold text-nowrap"
        style={{
          fontSize: '1.25rem',
          letterSpacing: '-0.02em',
          color: isDarkBg ? '#FFFFFF' : '#1D4ED8',
        }}
      >
        PwaniEco
      </span>
    </span>
  );
}

export function CoastalImage({
  src,
  alt,
  className = '',
  style = {},
  fallbackTitle = 'Kenyan Coast',
  fetchPriority,
  width = 800,
  height = 600,
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`pw-img-fallback d-flex flex-column align-items-center justify-content-center p-3 text-center ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <span className="material-symbols-outlined mb-1" style={{ fontSize: '2rem', opacity: 0.9 }} aria-hidden="true">
          sailing
        </span>
        <span className="small fw-semibold" style={{ opacity: 0.92 }}>
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={fetchPriority === 'high' ? 'eager' : 'lazy'}
      fetchPriority={fetchPriority}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="container py-5 placeholder-glow" aria-hidden="true">
      <div className="placeholder col-5 mb-3" style={{ height: '2.25rem' }} />
      <div className="placeholder col-8 mb-4" style={{ height: '1rem' }} />
      <div className="row g-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="col-md-4">
            <div className="pw-card overflow-hidden">
              <div className="placeholder w-100" style={{ height: '12rem' }} />
              <div className="p-3">
                <div className="placeholder col-9 mb-2" />
                <div className="placeholder col-6" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <span className="visually-hidden">Loading…</span>
    </div>
  );
}

export function ListingSkeletons({ count = 6 }) {
  return (
    <div className="row g-4 placeholder-glow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="col-md-6 col-lg-4">
          <div className="pw-card overflow-hidden h-100">
            <div className="placeholder w-100" style={{ height: '12rem' }} />
            <div className="p-3">
              <div className="placeholder col-9 mb-2" />
              <div className="placeholder col-6 mb-2" />
              <div className="placeholder col-4" />
            </div>
          </div>
        </div>
      ))}
      <span className="visually-hidden">Loading listings…</span>
    </div>
  );
}

export function QrPassSvg({ code = 'QR-PWN-4821', size = 104 }) {
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) % 997;
  }
  const cells = [];
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const isCorner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const active = isCorner || ((r * 7 + c + hash) % 3 !== 0);
      if (active) {
        cells.push(<rect key={`${r}-${c}`} x={8 + c * 12} y={8 + r * 12} width="10" height="10" rx="1.5" fill="#062F42" />);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Jetty check-in QR pass for ${code}`}
      className="bg-white rounded-3 border"
    >
      <rect width="100" height="100" rx="8" fill="#FFFFFF" />
      {cells}
    </svg>
  );
}

export function Navbar({ activePage, onNavigate, sessionUser, onLogout, authReady }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const isTransparent = activePage === 'landing';
  const role = sessionUser?.role;
  const isTourist = role === 'TOURIST';
  const isProvider = role === 'TOUR_GUIDE' || role === 'BOAT_CAPTAIN';
  const isAdmin = role === 'ADMIN';
  const isLoggedIn = Boolean(role && role !== 'guest');
  const authPending = authReady === false;
  const displayName = sessionUser?.name || sessionUser?.email || 'Account';
  const firstName = displayName.split(/\s+/)[0] || 'Account';
  const roleLabel = ROLE_LABELS[role] || 'Guest';
  const initials = getInitials(sessionUser?.name, sessionUser?.email);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountOpen]);

  const handleLink = (page, extra) => {
    setMobileOpen(false);
    setAccountOpen(false);
    onNavigate(page, extra);
  };

  const handleLogoutClick = () => {
    setMobileOpen(false);
    setAccountOpen(false);
    if (onLogout) onLogout();
  };

  const primaryAction = isTourist
    ? { label: 'My Trips', page: 'tourist-dashboard' }
    : isProvider
      ? { label: 'Provider Portal', page: 'provider-dashboard' }
      : isAdmin
        ? { label: 'Admin Portal', page: 'admin-dashboard' }
        : { label: 'Book / Sign Up', page: 'auth' };

  return (
    <header
      className={`sticky-top ${isTransparent ? 'pw-header-transparent' : 'pw-header-solid'}`}
      style={isTransparent ? { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 40 } : { zIndex: 40 }}
    >
      <div className="container py-2">
        <div className="d-flex align-items-center justify-content-between gap-4" style={{ minHeight: '48px' }}>
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleLink('landing')}
            className="btn btn-link p-0 border-0 text-decoration-none flex-shrink-0"
          >
            <PwaniLogo variant={isTransparent ? 'dark' : 'light'} />
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav aria-label="Primary navigation" className="d-none d-lg-flex align-items-center gap-3">
            <button
              type="button"
              onClick={() => handleLink('homepage')}
              className={`btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'homepage'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleLink('boats')}
              className={`btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'boats' || activePage === 'boat-details'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              Explore Boats
            </button>
            <button
              type="button"
              onClick={() => handleLink('guides')}
              className={`btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'guides' || activePage === 'guide-profile'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              Find a Guide
            </button>
            {isTourist && <button
              type="button"
              onClick={() => handleLink('tourist-dashboard')}
              className={`btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'tourist-dashboard'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              Tourist Trips
            </button>}
            {isProvider && <button
              type="button"
              onClick={() => handleLink('provider-dashboard')}
              className={`btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'provider-dashboard'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              Provider Portal
            </button>}
            <button
              type="button"
              onClick={() => handleLink('about')}
              className={`d-none d-xl-inline-block btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'about'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              About
            </button>
            <button
              type="button"
              onClick={() => handleLink('faqs')}
              className={`d-none d-xl-inline-block btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'faqs'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              FAQs
            </button>
            <button
              type="button"
              onClick={() => handleLink('contact')}
              className={`d-none d-xl-inline-block btn btn-link p-0 pw-nav-link ${
                isTransparent
                  ? 'text-white'
                  : activePage === 'contact'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action / Account Chip + Mobile Menu Trigger */}
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {isLoggedIn ? (
              <div className="position-relative d-none d-sm-block" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-controls="account-menu"
                  aria-label={`Account menu for ${displayName}, ${roleLabel}`}
                  className="btn btn-pw-secondary btn-sm d-inline-flex align-items-center gap-2 text-nowrap"
                >
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-bold flex-shrink-0"
                    style={{ width: '28px', height: '28px', fontSize: '0.75rem', backgroundColor: '#1D4ED8' }}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <span className="lh-sm text-start">
                    <span className="d-block fw-semibold">{firstName}</span>
                    <span className="d-block small text-secondary">{roleLabel}</span>
                  </span>
                  <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }} aria-hidden="true">
                    {accountOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {accountOpen && (
                  <div
                    id="account-menu"
                    role="menu"
                    aria-label="Account menu"
                    className="position-absolute end-0 top-100 mt-2 bg-white border rounded-3 shadow p-2"
                    style={{ minWidth: '248px', zIndex: 1050 }}
                  >
                    <div className="px-2 py-2 border-bottom mb-2">
                      <p className="fw-semibold text-dark mb-0">{displayName}</p>
                      {sessionUser?.email && (
                        <p className="small text-secondary mb-1 text-break">{sessionUser.email}</p>
                      )}
                      <span className="pw-status-info small fw-semibold rounded-pill px-2 py-1 d-inline-block">
                        {roleLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLink(primaryAction.page)}
                      className="btn btn-link w-100 text-start text-dark text-decoration-none fw-semibold d-inline-flex align-items-center gap-2 px-2"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }} aria-hidden="true">
                        {isTourist ? 'travel' : isAdmin ? 'admin_panel_settings' : 'dashboard'}
                      </span>
                      <span>{primaryAction.label}</span>
                    </button>
                    {isProvider && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleLink('provider-onboarding')}
                        className="btn btn-link w-100 text-start text-dark text-decoration-none fw-semibold d-inline-flex align-items-center gap-2 px-2"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }} aria-hidden="true">
                          upload_file
                        </span>
                        <span>Upload KYC documents</span>
                      </button>
                    )}
                    <div className="border-top mt-2 pt-2">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogoutClick}
                        className="btn btn-link w-100 text-start text-danger text-decoration-none fw-semibold d-inline-flex align-items-center gap-2 px-2"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }} aria-hidden="true">
                          logout
                        </span>
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : authPending ? (
              <button
                type="button"
                disabled
                aria-label="Checking sign-in status"
                className="btn btn-pw-secondary btn-sm text-nowrap d-none d-sm-inline-flex align-items-center"
              >
                Checking…
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleLink(primaryAction.page)}
                className="btn btn-pw-primary btn-sm text-nowrap d-none d-sm-inline-flex align-items-center"
              >
                {primaryAction.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className={`btn btn-sm d-lg-none d-inline-flex align-items-center justify-content-center ${
                isTransparent ? 'btn-outline-light' : 'btn-pw-secondary'
              }`}
              style={{ minWidth: '40px', minHeight: '40px' }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {mobileOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="d-lg-none bg-white border rounded-3 p-3 mt-2 shadow-sm">
            <div className="d-flex flex-column gap-2">
              {isLoggedIn && (
                <div className="d-flex align-items-center gap-3 border-bottom pb-3 mb-1">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-bold flex-shrink-0"
                    style={{ width: '40px', height: '40px', backgroundColor: '#1D4ED8' }}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <span className="lh-sm" style={{ minWidth: 0 }}>
                    <span className="fw-semibold text-dark d-block">{displayName}</span>
                    {sessionUser?.email && (
                      <span className="small text-secondary d-block text-break">{sessionUser.email}</span>
                    )}
                    <span className="pw-status-info small fw-semibold rounded-pill px-2 py-1 d-inline-block mt-1">
                      {roleLabel}
                    </span>
                  </span>
                </div>
              )}
              <button type="button" onClick={() => handleLink('landing')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Home
              </button>
              <button type="button" onClick={() => handleLink('homepage')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Marketplace
              </button>
              <button type="button" onClick={() => handleLink('boats')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Explore Boats
              </button>
              <button type="button" onClick={() => handleLink('guides')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Find a Guide
              </button>
              {isTourist && <button type="button" onClick={() => handleLink('tourist-dashboard')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Tourist Trips
              </button>}
              {isProvider && <button type="button" onClick={() => handleLink('provider-dashboard')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Provider Portal
              </button>}
              <button type="button" onClick={() => handleLink('about')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                About Us
              </button>
              <button type="button" onClick={() => handleLink('faqs')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                FAQs
              </button>
              <button type="button" onClick={() => handleLink('contact')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Contact Us
              </button>
              {isAdmin && <button type="button" onClick={() => handleLink('admin-dashboard')} className="btn btn-link text-start text-dark text-decoration-none fw-semibold">
                Admin AI Ops
              </button>}
              {isLoggedIn ? (
                <>
                  <button type="button" onClick={() => handleLink(primaryAction.page)} className="btn btn-pw-primary w-100 mt-1">
                    {primaryAction.label}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="btn btn-pw-secondary w-100 d-inline-flex align-items-center justify-content-center gap-2"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }} aria-hidden="true">
                      logout
                    </span>
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => handleLink('auth')} className="btn btn-pw-primary w-100 mt-1">
                  Sign Up / Switch Role
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export function PreFooterCta({ onNavigate }) {
  return (
    <section className="pw-prefooter border-top py-5 text-white">
      <CoastalImage
        src={IMAGES.dianiHub}
        alt=""
        className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
        style={{ opacity: 0.2 }}
        fallbackTitle=""
      />
      <div
        className="position-absolute top-0 start-0 w-100 h-100"
        style={{
          background: 'linear-gradient(90deg, rgba(6, 47, 66, 0.94) 0%, rgba(7, 59, 80, 0.88) 50%, rgba(6, 47, 66, 0.94) 100%)',
        }}
      />
      <div className="container position-relative py-4 text-center">
        <div className="mx-auto" style={{ maxWidth: '640px' }}>
          <p className="small fw-semibold mb-2" style={{ color: '#E7F5F5' }}>
            Kenyan Coast Experiences
          </p>
          <h2 className="fw-bold mb-3 text-balance" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
            Ready to Explore the Kenyan Coast?
          </h2>
          <p className="mb-4" style={{ color: 'rgba(255, 255, 255, 0.85)' }}>
            Discover unforgettable boat experiences and connect with local guides who know the coast best.
          </p>
          <div className="d-flex flex-column flex-sm-row justify-content-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('boats')}
              className="btn btn-pw-primary d-inline-flex align-items-center justify-content-center gap-2 px-4 py-2"
            >
              <span className="material-symbols-outlined" aria-hidden="true">directions_boat</span>
              <span>Explore Boats</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className="btn btn-light fw-semibold d-inline-flex align-items-center justify-content-center gap-2 px-4 py-2"
              style={{ color: '#062F42', borderRadius: '10px' }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">explore</span>
              <span>Find a Tour Guide</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer({ onNavigate }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="pw-footer pt-5 pb-4">
      <div className="container">
        <div className="row g-4 pb-5 border-bottom border-light border-opacity-25">
          <div className="col-12 col-md-6 col-lg-4">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="btn btn-link p-0 border-0 text-decoration-none mb-3"
            >
              <PwaniLogo variant="dark" />
            </button>
            <p className="small mb-0" style={{ color: 'rgba(255,255,255,0.75)', maxWidth: '300px' }}>
              Discover the beauty of the Kenyan Coast. Book unique boat experiences and explore unforgettable destinations with trusted local guides.
            </p>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h3 className="h6 fw-semibold text-white mb-3">Explore</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li>
                <button type="button" onClick={() => onNavigate('homepage')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Marketplace
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('boats')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Explore Boats
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('guides')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Find a Tour Guide
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('booking')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Book Experience
                </button>
              </li>
            </ul>
          </div>

          <div className="col-6 col-md-3 col-lg-3">
            <h3 className="h6 fw-semibold text-white mb-3">Popular Destinations</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              {['Mombasa', 'Diani', 'Watamu', 'Kilifi', 'Lamu'].map((hub) => (
                <li key={hub}>
                  <button
                    type="button"
                    onClick={() => onNavigate('boats', { destination: hub })}
                    className="btn btn-link p-0 text-start text-decoration-none"
                    style={{ color: 'rgba(255,255,255,0.78)' }}
                  >
                    {hub}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-12 col-lg-3">
            <h3 className="h6 fw-semibold text-white mb-3">Company &amp; Support</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('faqs')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  FAQs
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('auth')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Sign Up / Role Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('tourist-dashboard')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Tourist Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('provider-dashboard')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Provider Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin-dashboard')} className="btn btn-link p-0 text-start text-decoration-none" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  Admin AI Operations
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="row align-items-center g-3 py-4 border-bottom border-light border-opacity-25">
          <div className="col-12 col-lg-6">
            <h3 className="h6 fw-bold text-white mb-1">Get Coastal Inspiration</h3>
            <p className="small mb-0" style={{ color: 'rgba(255,255,255,0.75)' }}>
              Discover new experiences, destinations, and seasonal tide updates from the Kenyan Coast.
            </p>
          </div>
          <div className="col-12 col-lg-6">
            {subscribed ? (
              <div className="alert alert-success py-2 px-3 mb-0 small fw-semibold" role="status">
                Subscribed! Coastal tide &amp; guide highlights will arrive in your inbox.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="d-flex flex-column flex-sm-row gap-2">
                <label htmlFor="footer-newsletter" className="visually-hidden">
                  Email address
                </label>
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="form-control bg-transparent text-white border-light border-opacity-25"
                />
                <button
                  type="submit"
                  className="btn fw-semibold text-nowrap px-4"
                  style={{ backgroundColor: '#00A6A6', color: '#002020', borderRadius: '10px' }}
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="pt-3 d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 small" style={{ color: 'rgba(255,255,255,0.72)' }}>
          <span>© 2026 PwaniEco &amp; PwaniExplore. All rights reserved. Photos via <a href="https://unsplash.com" target="_blank" rel="noreferrer" style={{ color: 'rgba(255,255,255,0.85)' }}>Unsplash</a>.</span>
          <span>M-Pesa · WhatsApp · QR Jetty Check-In</span>
        </div>
      </div>
    </footer>
  );
}
