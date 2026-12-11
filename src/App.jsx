import { useEffect, useState } from 'react';
import { Footer, Navbar, PreFooterCta } from './components/SharedUI';
import TripChatbot from './components/TripChatbot';
import LandingPage from './pages/LandingPage';
import HomepageMarketplace from './pages/HomepageMarketplace';
import BoatDiscovery from './pages/BoatDiscovery';
import BoatDetails from './pages/BoatDetails';
import GuideDiscovery from './pages/GuideDiscovery';
import GuideProfile from './pages/GuideProfile';
import BookingFlow from './pages/BookingFlow';
import SignUpRoleSelection from './pages/SignUpRoleSelection';
import TouristDashboard from './pages/TouristDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import ProviderExperiences from './pages/ProviderExperiences';
import ProviderOnboarding from './pages/ProviderOnboarding';
import AdminDashboard from './pages/AdminDashboard';
import { api, clearTokens, getRevenueSplit, loadRevenueSplit, mapAdminUser, mapBooking, mapDispatch, mapHeatmap, saveTokens } from './api/client';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import FaqsPage from './pages/FaqsPage';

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

export default function App() {
  const saved = loadStoredState();

  const [activePage, setActivePage] = useState('landing');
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
  const [adminStats, setAdminStats] = useState(null);
  const [verificationAudit, setVerificationAudit] = useState([]);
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

  const refreshBookings = async () => {
    const result = await api.bookings();
    setBookings(result.map(mapBooking));
  };

  useEffect(() => {
    const token = window.localStorage.getItem('pwanieco_access_token');
    if (!token) return;
    let alive = true;
    (async () => {
      try {
        const me = await api.me();
        const [rawBookings, rawDispatches, rawHeat, rawUsers, rawStats, rawAudit] = await Promise.all([
          api.bookings(),
          ['TOUR_GUIDE', 'BOAT_CAPTAIN', 'ADMIN'].includes(me.role) ? api.dispatches().catch(() => []) : Promise.resolve([]),
          api.heatmap(),
          me.role === 'ADMIN' ? api.adminUsers().catch(() => []) : Promise.resolve([]),
          me.role === 'ADMIN' ? api.adminStats().catch(() => null) : Promise.resolve(null),
          me.role === 'ADMIN' ? api.adminVerificationAudit().catch(() => []) : Promise.resolve([]),
        ]);
        if (!alive) return;
        setSessionUser({ user: me, name: `${me.first_name} ${me.last_name}`.trim() || me.username, role: me.role, phone: me.phone_number, email: me.email });
        setBookings(rawBookings.map(mapBooking)); setProposals(rawDispatches.map(mapDispatch));
        setHeatmap(mapHeatmap(rawHeat));
        setVerifications(rawUsers.filter((u) => ['TOUR_GUIDE','BOAT_CAPTAIN'].includes(u.role)).map(mapAdminUser));
        setAdminStats(rawStats);
        setVerificationAudit(rawAudit);
        setDataError('');
      } catch (err) {
        if (err.status === 400 || err.status === 401) clearTokens();
        if (alive) { setSessionUser({ name: '', role: 'guest', phone: '', email: '' }); setDataError(err.message); }
      } finally { if (alive) setAuthReady(true); }
    })();
    return () => { alive = false; };
  }, []);

  const homePortal = (role = sessionUser.role) => {
    if (role === 'TOURIST') return 'tourist-dashboard';
    if (role === 'TOUR_GUIDE' || role === 'BOAT_CAPTAIN') return 'provider-dashboard';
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
        setActivePage(window.localStorage.getItem('pwanieco_access_token') ? homePortal() : 'auth');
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
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    handleNavigate('boat-details');
  };

  const handleSelectGuide = (guideId) => {
    setSelectedGuideId(guideId);
    handleNavigate('guide-profile');
  };

  const handleBookService = (serviceDraft) => {
    setDraftBooking(serviceDraft);
    if (!window.localStorage.getItem('pwanieco_access_token')) {
      handleNavigate('auth');
      return;
    }
    handleNavigate('booking');
  };

  const handleCreateBooking = async (payload) => {
    const result = await api.createBooking({ experience: payload.serviceId, scheduled_date: payload.date, guest_count: payload.guests, time_slot: payload.timeSlot || '08:30 EAT (Morning Tide)', special_notes: payload.notes || '' });
    const created = mapBooking(result.booking);
    setBookings((prev) => [created, ...prev]);
    return created;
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
    if (user.role === 'TOURIST') setActivePage('tourist-dashboard');
    if (user.role === 'ADMIN') {
      Promise.all([api.heatmap(), api.adminUsers(), api.adminStats(), api.adminVerificationAudit()])
        .then(([rawHeat, rawUsers, stats, audit]) => {
          setHeatmap(mapHeatmap(rawHeat));
          setVerifications(rawUsers.filter((u) => ['TOUR_GUIDE','BOAT_CAPTAIN'].includes(u.role)).map(mapAdminUser));
          setAdminStats(stats);
          setVerificationAudit(audit);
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
    setAdminStats(null);
    setVerificationAudit([]);
    setDataError('');
    setActivePage('landing');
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

  const handleVerifyProvider = async (verId) => {
    await api.verifyUser(verId, true);
    const [users, audit] = await Promise.all([api.adminUsers(), api.adminVerificationAudit()]);
    setVerifications(users.filter((u) => ['TOUR_GUIDE','BOAT_CAPTAIN'].includes(u.role)).map(mapAdminUser));
    setVerificationAudit(audit);
  };

  const toWaDigits = (rawPhone) => {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
    return digits || '254712345678';
  };

  const confirmedProviderBookings = [
    ...bookings.map((b) => ({
      id: b.id,
      title: `${b.touristName || 'Wanjiku Mwangi'} · ${b.guests} Guests`,
      subtitle: `${b.date} · M-Pesa Paid · ${b.serviceTitle}`,
      touristName: b.touristName || 'Wanjiku Mwangi',
      whatsapp: toWaDigits(b.touristPhone),
    })),
    ...proposals
      .filter((p) => p.status === 'accepted')
      .map((p) => ({
        id: p.id.toUpperCase(),
        title: `${p.touristName} · AI Dispatch Accepted`,
        subtitle: p.schedule,
        touristName: p.touristName,
        whatsapp: p.whatsapp,
      })),
  ];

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
      <Navbar activePage={activePage} onNavigate={handleNavigate} sessionUser={sessionUser} onLogout={handleLogout} authReady={authReady} />

      <main className="flex-grow-1">
        {dataError && <div className="container pt-3"><div className="alert alert-danger py-2 small" role="alert">API error: {dataError}</div></div>}
        {activePage === 'landing' && <LandingPage onNavigate={handleNavigate} revenueSplit={revenueSplit} />}

        {activePage === 'homepage' && (
          <HomepageMarketplace
            onNavigate={handleNavigate}
            onSearchMarketplace={handleSearchMarketplace}
            onSelectBoat={handleSelectBoat}
            onSelectGuide={handleSelectGuide}
          />
        )}

        {activePage === 'boats' && (
          <BoatDiscovery
            key={`${boatDestinationFilter}:${boatSearchKeyword}`}
            initialKeyword={boatSearchKeyword}
            initialDestination={boatDestinationFilter}
            onNavigate={handleNavigate}
            onSelectBoat={handleSelectBoat}
            onBookService={handleBookService}
          />
        )}

        {activePage === 'boat-details' && (
          <BoatDetails
            boatId={selectedBoatId}
            revenueSplit={revenueSplit}
            onNavigate={handleNavigate}
            onBookService={handleBookService}
          />
        )}

        {activePage === 'guides' && (
          <GuideDiscovery
            key={`${guideDestinationFilter}:${guideSearchKeyword}`}
            initialKeyword={guideSearchKeyword}
            initialDestination={guideDestinationFilter}
            onNavigate={handleNavigate}
            onSelectGuide={handleSelectGuide}
          />
        )}

        {activePage === 'guide-profile' && (
          <GuideProfile
            guideId={selectedGuideId}
            onNavigate={handleNavigate}
            onBookService={handleBookService}
          />
        )}

        {activePage === 'booking' && (
          <BookingFlow
            key={draftBooking?.serviceId || 'default-booking'}
            draftBooking={draftBooking}
            sessionUser={sessionUser}
            revenueSplit={revenueSplit}
            onNavigate={handleNavigate}
            onCreateBooking={handleCreateBooking}
          />
        )}

        {activePage === 'auth' && (
          <SignUpRoleSelection
            onNavigate={handleNavigate}
            onCompleteAuth={handleCompleteAuth}
          />
        )}

        {activePage === 'tourist-dashboard' && (
          <TouristDashboard
            bookings={bookings}
            sessionUser={sessionUser}
            onNavigate={handleNavigate}
            onBookService={handleBookService}
            onMarkReviewed={handleMarkReviewed}
          />
        )}

        {activePage === 'provider-dashboard' && (
          <ProviderDashboard
            proposals={proposals}
            confirmedProviderBookings={confirmedProviderBookings}
            sessionUser={sessionUser}
            revenueSplit={revenueSplit}
            onAcceptProposal={handleAcceptProposal}
            onDeclineProposal={handleDeclineProposal}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'provider-experiences' && (
          <ProviderExperiences sessionUser={sessionUser} onNavigate={handleNavigate} />
        )}

        {activePage === 'provider-onboarding' && (
          <ProviderOnboarding sessionUser={sessionUser} onNavigate={handleNavigate} />
        )}

        {activePage === 'admin-dashboard' && (
          <AdminDashboard
            heatmap={heatmap}
            verifications={verifications}
            stats={adminStats}
            auditLog={verificationAudit}
            dispatched={dispatched}
            onApproveDispatch={handleApproveDispatch}
            onVerifyProvider={handleVerifyProvider}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'about' && <AboutPage onNavigate={handleNavigate} revenueSplit={revenueSplit} />}

        {activePage === 'contact' && (
          <ContactPage onNavigate={handleNavigate} sessionUser={sessionUser} />
        )}

        {activePage === 'faqs' && <FaqsPage onNavigate={handleNavigate} revenueSplit={revenueSplit} />}
      </main>

      {showPreFooter && <PreFooterCta onNavigate={handleNavigate} />}
      <Footer onNavigate={handleNavigate} />
      <TripChatbot
        sessionUser={sessionUser}
        activePage={activePage}
        onSelectBoat={handleSelectBoat}
        onSelectGuide={handleSelectGuide}
      />
    </div>
  );
}
