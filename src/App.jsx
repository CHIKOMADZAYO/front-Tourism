import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Footer, Navbar, PageSkeleton, PreFooterCta } from './components/SharedUI';
import OperationsShell from './components/OperationsShell';
import { api, clearTokens, getRevenueSplit, loadRevenueSplit, mapAdminUser, mapBooking, mapDispatch, mapHeatmap, saveTokens } from './api/client';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const HomepageMarketplace = lazy(() => import('./pages/HomepageMarketplace'));
const BoatDiscovery = lazy(() => import('./pages/BoatDiscovery'));
const BoatDetails = lazy(() => import('./pages/BoatDetails'));
const GuideDiscovery = lazy(() => import('./pages/GuideDiscovery'));
const GuideProfile = lazy(() => import('./pages/GuideProfile'));
const BookingFlow = lazy(() => import('./pages/BookingFlow'));
const SignUpRoleSelection = lazy(() => import('./pages/SignUpRoleSelection'));
const TouristDashboard = lazy(() => import('./pages/TouristDashboard'));
const ProviderDashboard = lazy(() => import('./pages/ProviderDashboard'));
const ProviderExperiences = lazy(() => import('./pages/ProviderExperiences'));
const ProviderOnboarding = lazy(() => import('./pages/ProviderOnboarding'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const FaqsPage = lazy(() => import('./pages/FaqsPage'));
const TripChatbot = lazy(() => import('./components/TripChatbot'));

const STORAGE_KEY = 'pwanieco_state_v1';

function loadStoredState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const PAGE_PATHS = {
  landing: '/',
  homepage: '/marketplace',
  boats: '/boats',
  guides: '/guides',
  booking: '/booking',
  auth: '/auth',
  about: '/about',
  contact: '/contact',
  faqs: '/faqs',
  'tourist-dashboard': '/dashboard/tourist',
  'provider-dashboard': '/dashboard/provider',
  'provider-experiences': '/dashboard/provider/experiences',
  'provider-onboarding': '/dashboard/provider/onboarding',
  'admin-dashboard': '/dashboard/admin',
};

const PAGE_TITLES = {
  landing: {
    title: 'PwaniEco â€” Kenyan Coast Boat & Tour Guide Marketplace',
    description: 'Kenyan Coast boat charter and licensed local tour guide marketplace with smart AI matching, M-Pesa community splits, WhatsApp coordination, and QR jetty check-in.',
  },
  homepage: {
    title: 'Explore the Coast â€” PwaniEco Marketplace',
    description: 'Browse verified dhow captains and licensed coastal tour guides across Mombasa, Diani, Watamu, Kilifi and Lamu.',
  },
  boats: {
    title: 'Boat Charters & Dhow Tours â€” PwaniEco',
    description: 'Charter verified dhows and boats on the Kenyan Coast with transparent KES pricing and M-Pesa payment.',
  },
  'boat-details': {
    title: 'Boat Details â€” PwaniEco',
    description: 'Vessel capacity, safety gear, jetty meeting point and transparent community revenue split.',
  },
  guides: {
    title: 'Licensed Local Tour Guides â€” PwaniEco',
    description: 'Book verified local guides for Old Town walks, mangrove eco-tours, snorkelling trips and more.',
  },
  'guide-profile': {
    title: 'Guide Profile â€” PwaniEco',
    description: 'Guide bio, specialties, languages, packages and verified booking reviews.',
  },
  booking: {
    title: 'Book Your Experience â€” PwaniEco',
    description: 'Confirm guests, date and time slot, then pay securely with M-Pesa and get a QR jetty check-in pass.',
  },
  auth: {
    title: 'Sign In / Sign Up â€” PwaniEco',
    description: 'Create a tourist, tour guide or boat captain account on the Kenyan Coast marketplace.',
  },
  'tourist-dashboard': {
    title: 'Your Trips â€” PwaniEco',
    description: 'Your bookings, QR check-in passes and reviews.',
  },
  'provider-dashboard': {
    title: 'Provider Dashboard â€” PwaniEco',
    description: 'Incoming dispatches, confirmed bookings and WhatsApp coordination for providers.',
  },
  'provider-experiences': {
    title: 'Your Experiences â€” PwaniEco',
    description: 'Manage your boat charters and guided experiences.',
  },
  'provider-onboarding': {
    title: 'Provider Onboarding â€” PwaniEco',
    description: 'Submit KYC documents and verify your profile to start receiving bookings.',
  },
  'admin-dashboard': {
    title: 'Admin Dashboard â€” PwaniEco',
    description: 'Demand heatmap, provider verification and platform administration.',
  },
  about: {
    title: 'About PwaniEco',
    description: 'How PwaniEco connects tourists directly with verified coastal captains and guides, with fair M-Pesa revenue splits.',
  },
  contact: {
    title: 'Contact PwaniEco',
    description: 'Questions about a booking or becoming a provider? Get in touch with the PwaniEco team.',
  },
  faqs: {
    title: 'FAQs â€” PwaniEco',
    description: 'M-Pesa payments, QR check-in, cancellation and safety answers for the Kenyan Coast marketplace.',
  },
};

function pageKeyFromPath(pathname) {
  if (pathname === '/') return 'landing';
  if (pathname === '/marketplace') return 'homepage';
  if (pathname.startsWith('/boats')) return pathname === '/boats' ? 'boats' : 'boat-details';
  if (pathname.startsWith('/guides')) return pathname === '/guides' ? 'guides' : 'guide-profile';
  if (pathname === '/booking') return 'booking';
  if (pathname === '/auth') return 'auth';
  if (pathname.startsWith('/dashboard/provider/experiences')) return 'provider-experiences';
  if (pathname.startsWith('/dashboard/provider/onboarding')) return 'provider-onboarding';
  if (pathname.startsWith('/dashboard/provider')) return 'provider-dashboard';
  if (pathname.startsWith('/dashboard/admin')) return 'admin-dashboard';
  if (pathname.startsWith('/dashboard')) return 'tourist-dashboard';
  if (pathname === '/about') return 'about';
  if (pathname === '/contact') return 'contact';
  if (pathname === '/faqs') return 'faqs';
  return 'landing';
}

function ProtectedRoute({ allowedRoles, authReady, hasToken, role, homePath, children }) {
  if (!authReady) return <PageSkeleton />;
  if (!hasToken || !allowedRoles.includes(role)) {
    return <Navigate to={hasToken ? homePath : '/auth'} replace />;
  }
  return children;
}

function DashboardHome({ authReady, hasToken, homePath }) {
  if (!authReady) return <PageSkeleton />;
  return <Navigate to={hasToken ? homePath : '/auth'} replace />;
}

function BoatDetailsRoute({ revenueSplit, onNavigate, onBookService }) {
  const { boatId } = useParams();
  return <BoatDetails boatId={boatId} revenueSplit={revenueSplit} onNavigate={onNavigate} onBookService={onBookService} />;
}

function GuideProfileRoute({ onNavigate, onBookService }) {
  const { guideId } = useParams();
  return <GuideProfile guideId={guideId} onNavigate={onNavigate} onBookService={onBookService} />;
}

export default function App() {
  const saved = loadStoredState();

  const navigate = useNavigate();
  const location = useLocation();
  const activePage = pageKeyFromPath(location.pathname);
  const [boatDestinationFilter, setBoatDestinationFilter] = useState('all');
  const [boatSearchKeyword, setBoatSearchKeyword] = useState('');
  const [guideDestinationFilter, setGuideDestinationFilter] = useState('all');
  const [guideSearchKeyword, setGuideSearchKeyword] = useState('');
  const [selectedBoatId, setSelectedBoatId] = useState('bahari-breeze-dhow');
  const [selectedGuideId, setSelectedGuideId] = useState('amina-hassan');
  const [draftBooking, setDraftBooking] = useState(null);

  const [sessionUser, setSessionUser] = useState({ name: '', role: 'guest', phone: '', email: '' });
  const [authReady, setAuthReady] = useState(!window.localStorage.getItem('pwanieco_access_token'));
  const [bookings, setBookings] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [verificationAudit, setVerificationAudit] = useState([]);
  const [adminComplaints, setAdminComplaints] = useState([]);
  const [adminExperiences, setAdminExperiences] = useState([]);
  const [dataError, setDataError] = useState('');
  const [dispatched, setDispatched] = useState(Boolean(saved?.dispatched));
  const [revenueSplit, setRevenueSplit] = useState(() => getRevenueSplit());

  useEffect(() => {
    loadRevenueSplit().then(setRevenueSplit);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ dispatched }));
    } catch {
      // Ignore storage quota errors
    }
  }, [dispatched]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const refreshBookings = async () => {
    const result = await api.bookings();
    setBookings(result.map(mapBooking));
  };

  const refreshBookingPaymentStatuses = async () => {
    const pending = bookings.filter((booking) => booking.payments?.some((payment) => payment.status === 'INITIATED'));
    if (pending.length === 0) return;
    const updated = await Promise.all(pending.map(async (booking) => {
      try { return mapBooking(await api.bookingPaymentStatus(booking.backendId)); }
      catch { return booking; }
    }));
    setBookings((current) => current.map((booking) => updated.find((item) => item.backendId === booking.backendId) || booking));
  };

  useEffect(() => {
    if (activePage !== 'provider-dashboard') return undefined;
    const timer = window.setInterval(() => refreshBookings().catch(() => {}), 10000);
    return () => window.clearInterval(timer);
  }, [activePage]);

  useEffect(() => {
    const token = window.localStorage.getItem('pwanieco_access_token');
    if (!token) return;
    let alive = true;
    (async () => {
      try {
        const me = await api.me();
        
        const [rawBookings, rawDispatches, rawHeat, rawUsers, rawStats, rawAudit, rawComplaints, rawExperiences] = await Promise.all([
          me.role === 'TOUR_GUIDE' || me.role === 'BOAT_CAPTAIN'
            ? (me.is_verified ? api.bookings() : Promise.resolve([]))
            : api.bookings(),
          ['TOUR_GUIDE', 'BOAT_CAPTAIN', 'ADMIN'].includes(me.role) ? api.dispatches().catch(() => []) : Promise.resolve([]),
          api.heatmap(),
          me.role === 'ADMIN' ? api.adminUsers().catch(() => []) : Promise.resolve([]),
          me.role === 'ADMIN' ? api.adminStats().catch(() => null) : Promise.resolve(null),
          me.role === 'ADMIN' ? api.adminVerificationAudit().catch(() => []) : Promise.resolve([]),
          me.role === 'ADMIN' ? api.complaints().catch(() => []) : Promise.resolve([]),
          me.role === 'ADMIN' ? api.adminExperiences().catch(() => []) : Promise.resolve([]),
        ]);
        if (!alive) return;
        setSessionUser({ user: me, name: `${me.first_name} ${me.last_name}`.trim() || me.username, role: me.role, phone: me.phone_number, email: me.email });
        setBookings(rawBookings.map(mapBooking)); setProposals(rawDispatches.map(mapDispatch));
        setHeatmap(mapHeatmap(rawHeat));
        setAdminUsers(rawUsers.map(mapAdminUser));
        setVerifications(rawUsers.filter((u) => ['TOUR_GUIDE','BOAT_CAPTAIN'].includes(u.role)).map(mapAdminUser));
        setAdminStats(rawStats);
        setVerificationAudit(rawAudit);
        setAdminComplaints(rawComplaints);
        setAdminExperiences(rawExperiences);
        setDataError('');
      } catch (err) {
        if (err.status === 400 || err.status === 401) clearTokens();
        if (alive) { setSessionUser({ name: '', role: 'guest', phone: '', email: '' }); setDataError(err.message); }
      } finally { if (alive) setAuthReady(true); }
    })();
    return () => { alive = false; };
  }, []);

  const homePortal = (role = sessionUser.role, isVerified = sessionUser.user?.is_verified) => {
    if (role === 'TOURIST') return 'tourist-dashboard';
    if (role === 'TOUR_GUIDE' || role === 'BOAT_CAPTAIN') return isVerified ? 'provider-dashboard' : 'provider-onboarding';
    if (role === 'ADMIN') return 'admin-dashboard';
    return 'landing';
  };

  const handleNavigate = (page, options = {}) => {
    const role = sessionUser.role;
    const requiredRoles = {
      'tourist-dashboard': ['TOURIST'],
      'provider-dashboard': ['TOUR_GUIDE', 'BOAT_CAPTAIN'],
      'provider-experiences': ['TOUR_GUIDE', 'BOAT_CAPTAIN'],
      'provider-onboarding': ['TOUR_GUIDE', 'BOAT_CAPTAIN'],
      'admin-dashboard': ['ADMIN'],
    };
    if (requiredRoles[page]) {
      if (!authReady) return;
      if (!window.localStorage.getItem('pwanieco_access_token') || !requiredRoles[page].includes(role)) {
        navigate(window.localStorage.getItem('pwanieco_access_token') ? PAGE_PATHS[homePortal()] || '/' : '/auth');
        return;
      }
    }
    if (page === 'boats') {
      setBoatDestinationFilter(options.destination || 'all');
      setBoatSearchKeyword(options.keyword || '');
    }
    if (page === 'guides') {
      setGuideDestinationFilter(options.destination || 'all');
      setGuideSearchKeyword(options.keyword || '');
    }
    if (page === 'boat-details') {
      navigate(`/boats/${selectedBoatId}`);
      return;
    }
    if (page === 'guide-profile') {
      navigate(`/guides/${selectedGuideId}`);
      return;
    }
    navigate(PAGE_PATHS[page] || '/');
  };

  const handleSearchMarketplace = ({ target, keyword, destination }) => {
    if (target === 'guides') {
      handleNavigate('guides', { keyword, destination });
    } else {
      handleNavigate('boats', { keyword, destination });
    }
  };

  const handleSelectBoat = (boatId) => {
    setSelectedBoatId(boatId);
    navigate(`/boats/${boatId}`);
  };

  const handleSelectGuide = (guideId) => {
    setSelectedGuideId(guideId);
    navigate(`/guides/${guideId}`);
  };

  const handleBookService = (serviceDraft) => {
    setDraftBooking(serviceDraft);
    if (!window.localStorage.getItem('pwanieco_access_token')) {
      navigate('/auth');
      return;
    }
    navigate('/booking');
  };

  const handleCreateBooking = async (payload) => {
    const result = await api.createBooking({ experience: payload.serviceId, scheduled_date: payload.date, guest_count: payload.guests, time_slot: payload.timeSlot || '08:30 EAT (Morning Tide)', special_notes: payload.notes || '' });
    const created = mapBooking(result.booking);
    setBookings((prev) => [created, ...prev]);
    return created;
  };

  const handleDecideBooking = async (bookingId, decision) => {
    await api.decideBooking(bookingId, decision);
    await refreshBookings();
  };

  const handlePayBooking = async (bookingId, phoneNumber) => {
    const result = await api.payBooking(bookingId, phoneNumber);
    await refreshBookings();
    return result;
  };

  const handleCancelBooking = async (bookingId) => {
    await api.cancelBooking(bookingId);
    await refreshBookings();
  };

  const handleCompleteBooking = async (bookingId) => {
    await api.completeBooking(bookingId);
    await refreshBookings();
  };

  const handleMarkReviewed = async (bookingId, rating, text) => {
    const booking = bookings.find((b) => String(b.id) === String(bookingId) || String(b.backendId) === String(bookingId));
    if (!booking?.backendId) throw new Error('Could not find the server booking ID.');
    await api.reviewBooking(booking.backendId, rating, text);
    await refreshBookings();
  };

  const handleCompleteAuth = ({ user, tokens }) => {
    saveTokens(tokens);
    setSessionUser({ user, name: `${user.first_name} ${user.last_name}`.trim() || user.username, role: user.role, phone: user.phone_number, email: user.email });
    setAuthReady(true);
    setDataError('');
    if (user.role === 'TOURIST') navigate('/dashboard/tourist');
    if (user.role === 'TOUR_GUIDE' || user.role === 'BOAT_CAPTAIN') {
      navigate(user.is_verified ? '/dashboard/provider' : '/dashboard/provider/onboarding');
    }
    if (user.role === 'ADMIN') {
      Promise.all([api.heatmap(), api.adminUsers(), api.adminStats(), api.adminVerificationAudit(), api.complaints(), api.adminExperiences()])
        .then(([rawHeat, rawUsers, stats, audit, complaints, experiences]) => {
          setHeatmap(mapHeatmap(rawHeat));
          setAdminUsers(rawUsers.map(mapAdminUser));
          setVerifications(rawUsers.filter((u) => ['TOUR_GUIDE','BOAT_CAPTAIN'].includes(u.role)).map(mapAdminUser));
          setAdminStats(stats);
          setVerificationAudit(audit);
          setAdminComplaints(complaints);
          setAdminExperiences(experiences);
        })
        .catch((err) => setDataError(err.message));
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // api.logout() clears tokens in a finally block; always reset local session below.
      clearTokens();
    }
    setSessionUser({ name: '', role: 'guest', phone: '', email: '' });
    setBookings([]);
    setProposals([]);
    setVerifications([]);
    setAdminUsers([]);
    setAdminStats(null);
    setVerificationAudit([]);
    setDataError('');
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAcceptProposal = async (proposalId) => {
    await api.respondDispatch(proposalId, 'ACCEPT');
    setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: 'accepted' } : p)));
  };

  const handleDeclineProposal = async (proposalId) => {
    await api.respondDispatch(proposalId, 'DECLINE');
    setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: 'declined' } : p)));
  };

  const handleApproveDispatch = async () => {
    const result = await api.heatmap();
    setHeatmap(mapHeatmap(result)); setDispatched(true);
  };

  const handleVerifyProvider = async (verId, safetyGearCertified, reason = '') => {
    await api.verifyUser(verId, !reason, safetyGearCertified, reason);
    const [users, audit] = await Promise.all([api.adminUsers(), api.adminVerificationAudit()]);
    setAdminUsers(users.map(mapAdminUser));
    setVerifications(users.filter((u) => ['TOUR_GUIDE','BOAT_CAPTAIN'].includes(u.role)).map(mapAdminUser));
    setVerificationAudit(audit);
  };

  const handleCreateAdmin = async (payload) => {
    await api.createAdminUser(payload);
    const users = await api.adminUsers();
    setAdminUsers(users.map(mapAdminUser));
  };

  const handleResolveComplaint = async (id, payload) => {
    await api.resolveComplaint(id, payload);
    setAdminComplaints(await api.complaints());
  };

  const handleModerateExperience = async (id, approved) => {
    const updated = await api.updateExperience(id, { is_approved_by_admin: approved });
    setAdminExperiences((items) => items.map((item) => item.id === id ? updated : item));
  };

  const handleSaveRevenueSplit = async (payload) => {
    const data = await api.adminRevenueSplit(payload);
    const next = { provider: data.provider_percent, bmu: data.bmu_percent, cfa: data.cfa_percent, platform: data.platform_percent, community: data.community_percent, total: data.total_percent };
    setRevenueSplit(next);
    return data;
  };

  const toWaDigits = (rawPhone) => {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
    return digits;
  };

  const confirmedProviderBookings = bookings
    .filter((booking) => ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(booking.bookingStatus))
    .map((booking) => ({
      id: booking.id,
      backendId: booking.backendId,
      title: `${booking.touristName || 'Guest'} · ${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
      subtitle: [booking.date, booking.timeSlot, booking.serviceTitle, booking.destination].filter(Boolean).join(' · '),
      touristName: booking.touristName || 'Guest', whatsapp: toWaDigits(booking.touristPhone),
      date: booking.date, timeSlot: booking.timeSlot, serviceTitle: booking.serviceTitle,
      guests: booking.guests, totalKes: booking.totalKes, paymentStatus: booking.status,
      status: booking.bookingStatus, backendId: booking.backendId, jetty: booking.jetty,
    }));
  const hasToken = Boolean(window.localStorage.getItem('pwanieco_access_token'));
  const homePath = PAGE_PATHS[homePortal(sessionUser.role, sessionUser.user?.is_verified)] || '/';
  const pageMeta = PAGE_TITLES[activePage] || PAGE_TITLES.landing;
  const withSuspense = (element) => <Suspense fallback={<PageSkeleton />}>{element}</Suspense>;
  const useOperationsShell = ['admin-dashboard', 'provider-dashboard', 'provider-experiences', 'provider-onboarding'].includes(activePage);

  const showPreFooter = [
    'landing',
    'homepage',
    'boats',
    'boat-details',
    'guides',
    'guide-profile',
    'booking',
    'about',
    'faqs',
  ].includes(activePage);

  return (
    <div className="min-vh-100 d-flex flex-column bg-white">
      <title>{pageMeta.title}</title>
      <meta name="description" content={pageMeta.description} />
      <a className="skip-link" href="#main-content">Skip to content</a>
      {!useOperationsShell && <Navbar activePage={activePage} onNavigate={handleNavigate} sessionUser={sessionUser} onLogout={handleLogout} authReady={authReady} />}

      {useOperationsShell && <OperationsShell role={sessionUser.role} user={sessionUser} activePage={activePage} onNavigate={handleNavigate} onLogout={handleLogout} />}
      <main className={`flex-grow-1 ${useOperationsShell ? 'ops-main-layout' : ''}`} id="main-content" tabIndex={-1}>
        {dataError && <div className="container pt-3"><div className="alert alert-danger py-2 small" role="alert">API error: {dataError}</div></div>}
        <Routes>
          <Route path="/" element={withSuspense(<LandingPage onNavigate={handleNavigate} revenueSplit={revenueSplit} />)} />
          <Route
            path="/marketplace"
            element={withSuspense(
              <HomepageMarketplace
                onNavigate={handleNavigate}
                onSearchMarketplace={handleSearchMarketplace}
                onSelectBoat={handleSelectBoat}
                onSelectGuide={handleSelectGuide}
              />
            )}
          />
          <Route
            path="/boats"
            element={withSuspense(
              <BoatDiscovery
                key={`${boatDestinationFilter}:${boatSearchKeyword}`}
                initialKeyword={boatSearchKeyword}
                initialDestination={boatDestinationFilter}
                onNavigate={handleNavigate}
                onSelectBoat={handleSelectBoat}
                onBookService={handleBookService}
              />
            )}
          />
          <Route
            path="/boats/:boatId"
            element={withSuspense(
              <BoatDetailsRoute revenueSplit={revenueSplit} onNavigate={handleNavigate} onBookService={handleBookService} />
            )}
          />
          <Route
            path="/guides"
            element={withSuspense(
              <GuideDiscovery
                key={`${guideDestinationFilter}:${guideSearchKeyword}`}
                initialKeyword={guideSearchKeyword}
                initialDestination={guideDestinationFilter}
                onNavigate={handleNavigate}
                onSelectGuide={handleSelectGuide}
              />
            )}
          />
          <Route
            path="/guides/:guideId"
            element={withSuspense(<GuideProfileRoute onNavigate={handleNavigate} onBookService={handleBookService} />)}
          />
          <Route
            path="/booking"
            element={withSuspense(
              <BookingFlow
                key={draftBooking?.serviceId || 'default-booking'}
                draftBooking={draftBooking}
                sessionUser={sessionUser}
                revenueSplit={revenueSplit}
                onNavigate={handleNavigate}
                onCreateBooking={handleCreateBooking}
              />
            )}
          />
          <Route
            path="/auth"
            element={withSuspense(<SignUpRoleSelection onNavigate={handleNavigate} onCompleteAuth={handleCompleteAuth} />)}
          />
          <Route path="/dashboard" element={<DashboardHome authReady={authReady} hasToken={hasToken} homePath={homePath} />} />
          <Route
            path="/dashboard/tourist"
            element={(
              <ProtectedRoute allowedRoles={['TOURIST']} authReady={authReady} hasToken={hasToken} role={sessionUser.role} homePath={homePath}>
                {withSuspense(
                  <TouristDashboard
                    bookings={bookings}
                    sessionUser={sessionUser}
                    onNavigate={handleNavigate}
                    onBookService={handleBookService}
                    onMarkReviewed={handleMarkReviewed}
                    onPayBooking={handlePayBooking}
                    onCancelBooking={handleCancelBooking}
                    onRefreshBookings={refreshBookingPaymentStatuses}
                  />
                )}
              </ProtectedRoute>
            )}
          />
          <Route
            path="/dashboard/provider"
            element={(
              <ProtectedRoute
                allowedRoles={['TOUR_GUIDE', 'BOAT_CAPTAIN']}
                authReady={authReady}
                hasToken={hasToken}
                role={sessionUser.role}
                homePath={homePath}
              >
                {withSuspense(
                  <ProviderDashboard
                    proposals={proposals}
                    confirmedProviderBookings={confirmedProviderBookings}
                    sessionUser={sessionUser}
                    bookings={bookings}
                    revenueSplit={revenueSplit}
                    onDecideBooking={handleDecideBooking}
                    onCompleteBooking={handleCompleteBooking}
                    onAcceptProposal={handleAcceptProposal}
                    onDeclineProposal={handleDeclineProposal}
                    onNavigate={handleNavigate}
                  />
                )}
              </ProtectedRoute>
            )}
          />
          <Route
            path="/dashboard/provider/experiences"
            element={(
              <ProtectedRoute
                allowedRoles={['TOUR_GUIDE', 'BOAT_CAPTAIN']}
                authReady={authReady}
                hasToken={hasToken}
                role={sessionUser.role}
                homePath={homePath}
              >
                {withSuspense(<ProviderExperiences sessionUser={sessionUser} onNavigate={handleNavigate} />)}
              </ProtectedRoute>
            )}
          />
          <Route
            path="/dashboard/provider/onboarding"
            element={(
              <ProtectedRoute
                allowedRoles={['TOUR_GUIDE', 'BOAT_CAPTAIN']}
                authReady={authReady}
                hasToken={hasToken}
                role={sessionUser.role}
                homePath={homePath}
              >
                {withSuspense(<ProviderOnboarding sessionUser={sessionUser} onNavigate={handleNavigate} />)}
              </ProtectedRoute>
            )}
          />
          <Route
            path="/dashboard/admin"
            element={(
              <ProtectedRoute allowedRoles={['ADMIN']} authReady={authReady} hasToken={hasToken} role={sessionUser.role} homePath={homePath}>
                {withSuspense(
                  <AdminDashboard
                    heatmap={heatmap}
                    users={adminUsers}
                    onCreateAdmin={handleCreateAdmin}
                    verifications={verifications}
                    stats={adminStats}
                    auditLog={verificationAudit}
                    complaints={adminComplaints}
                    experiences={adminExperiences}
                    revenueSplit={revenueSplit}
                    dispatched={dispatched}
                    proposals={proposals}
                    onApproveDispatch={handleApproveDispatch}
                    onVerifyProvider={handleVerifyProvider}
                    onResolveComplaint={handleResolveComplaint}
                    onModerateExperience={handleModerateExperience}
                    onSaveRevenueSplit={handleSaveRevenueSplit}
                    onNavigate={handleNavigate}
                  />
                )}
              </ProtectedRoute>
            )}
          />
          <Route path="/about" element={withSuspense(<AboutPage onNavigate={handleNavigate} revenueSplit={revenueSplit} />)} />
          <Route path="/contact" element={withSuspense(<ContactPage onNavigate={handleNavigate} sessionUser={sessionUser} />)} />
          <Route path="/faqs" element={withSuspense(<FaqsPage onNavigate={handleNavigate} revenueSplit={revenueSplit} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {showPreFooter && <PreFooterCta onNavigate={handleNavigate} />}
      {!useOperationsShell && <Footer onNavigate={handleNavigate} />}
      <Suspense fallback={null}>
        <TripChatbot
          sessionUser={sessionUser}
          activePage={activePage}
          onNavigate={handleNavigate}
          onSelectBoat={handleSelectBoat}
          onSelectGuide={handleSelectGuide}
        />
      </Suspense>
    </div>
  );
}
