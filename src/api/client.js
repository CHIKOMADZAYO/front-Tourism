const PRODUCTION_API_BASE = 'https://back-tourism.onrender.com/api';
const LOCAL_API_BASE = 'http://127.0.0.1:8000/api';
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || (isLocalHost ? LOCAL_API_BASE : PRODUCTION_API_BASE)
).replace(/\/$/, '');
const ACCESS_KEY = 'pwanieco_access_token';
const REFRESH_KEY = 'pwanieco_refresh_token';

export const getAccessToken = () => window.localStorage.getItem(ACCESS_KEY);
export const getRefreshToken = () => window.localStorage.getItem(REFRESH_KEY);
export const saveTokens = (tokens = {}) => {
  if (tokens.access) window.localStorage.setItem(ACCESS_KEY, tokens.access);
  if (tokens.refresh) window.localStorage.setItem(REFRESH_KEY, tokens.refresh);
};
export const clearTokens = () => { window.localStorage.removeItem(ACCESS_KEY); window.localStorage.removeItem(REFRESH_KEY); };

let pendingRefresh = null;

async function sendRequest(path, { method, body, headers }, token) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  return fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
    method,
    headers: {
      ...(body !== undefined && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: isFormData ? body : JSON.stringify(body) } : {}),
  });
}

async function parseResponse(response, path) {
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail || Object.entries(data || {})
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
      .join(' · ') || 'Something went wrong. Please try again.';
    console.debug(`${path} failed (${response.status})`, data);
    const error = new Error(detail);
    error.status = response.status;
    error.path = path;
    throw error;
  }
  return data;
}

async function refreshAccessToken(rejectedToken) {
  const currentToken = getAccessToken();
  if (currentToken && currentToken !== rejectedToken) return currentToken;
  if (pendingRefresh) return pendingRefresh;

  pendingRefresh = (async () => {
    const refresh = getRefreshToken();
    if (!refresh) {
      clearTokens();
      const error = new Error('Session expired. Please sign in again.');
      error.status = 401;
      throw error;
    }

    const response = await fetch(`${API_BASE}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.access) {
      const detail = data?.detail || 'Session expired. Please sign in again.';
      console.debug(`/auth/token/refresh/ failed (${response.status})`, data);
      const error = new Error(detail);
      error.status = response.ok ? 401 : response.status;
      if (response.ok || response.status === 400 || response.status === 401) {
        if (getRefreshToken() === refresh) clearTokens();
      }
      throw error;
    }

    saveTokens({ access: data.access, refresh: data.refresh || refresh });
    return data.access;
  })().finally(() => {
    pendingRefresh = null;
  });

  return pendingRefresh;
}

export async function apiRequest(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const requestOptions = { method, body, headers };
  const token = auth ? getAccessToken() : null;
  let response = await sendRequest(path, requestOptions, token);

  if (auth && response.status === 401) {
    const refreshedToken = await refreshAccessToken(token);
    response = await sendRequest(path, requestOptions, refreshedToken);
    if (response.status === 401) clearTokens();
  }

  return parseResponse(response, path);
}

export async function downloadKycDocument(userId, docType, filename = 'provider-document') {
  const response = await sendRequest(`/kyc/documents/${userId}/${docType}/`, {}, getAccessToken());
  if (!response.ok) throw new Error('Could not open this verification document. Please sign in again.');
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export const api = {
  register: (payload) => apiRequest('/auth/register/', { method: 'POST', body: payload, auth: false }),
  login: (payload) => apiRequest('/auth/login/', { method: 'POST', body: payload, auth: false }),
  logout: () => {
    const refresh = getRefreshToken();
    if (!refresh) { clearTokens(); return Promise.resolve({ detail: 'Logged out locally.' }); }
    return apiRequest('/auth/logout/', { method: 'POST', body: { refresh } })
      .finally(() => clearTokens());
  },
  me: () => apiRequest('/auth/me/'),
  kycSummary: () => apiRequest('/kyc/'),
  submitKyc: (formData) => apiRequest('/kyc/', { method: 'POST', body: formData }),
  providerMe: () => apiRequest('/providers/me/'),
  updateProviderProfile: (formData) => apiRequest('/providers/me/', { method: 'PATCH', body: formData }),
  createAdminUser: (payload) => apiRequest('/admin/users/create/', { method: 'POST', body: payload }),
  experiences: (params = {}, { authenticated = false } = {}) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value && value !== 'all'));
    return apiRequest(`/experiences/${query.size ? `?${query}` : ''}`, { auth: authenticated });
  },
  searchExperiences: (query, coastal_hub) => apiRequest('/ai/nlp-search/', {
    method: 'POST', body: { query, ...(coastal_hub ? { coastal_hub } : {}) }, auth: false,
  }),
  touristBookings: () => apiRequest('/bookings/'),
  createExperience: (payload) => apiRequest('/experiences/', { method: 'POST', body: payload }),
  updateExperience: (id, payload) => apiRequest(`/experiences/${id}/`, { method: 'PATCH', body: payload }),
  deleteExperience: (id) => apiRequest(`/experiences/${id}/`, { method: 'DELETE' }),
  unsplashSearch: (query, orientation = 'landscape') =>
    apiRequest(`/images/unsplash-search/?q=${encodeURIComponent(query)}&orientation=${orientation}`),
  bookings: () => apiRequest('/bookings/'),
  createBooking: (payload) => apiRequest('/bookings/', { method: 'POST', body: payload }),
  payBooking: (id, phone_number) => apiRequest(`/bookings/${id}/pay-mpesa/`, { method: 'POST', body: { phone_number } }),
  bookingPaymentStatus: (id) => apiRequest(`/bookings/${id}/mpesa-status/`),
  decideBooking: (id, decision) => apiRequest(`/bookings/${id}/decision/`, { method: 'POST', body: { decision } }),
  cancelBooking: (id) => apiRequest(`/bookings/${id}/cancel/`, { method: 'POST', body: {} }),
  completeBooking: (id) => apiRequest(`/bookings/${id}/checkin/`, { method: 'POST', body: { action: 'COMPLETE' } }),
  reviewBooking: (id, rating, comment) => apiRequest(`/bookings/${id}/review/`, { method: 'POST', body: { rating, comment } }),
  heatmap: () => apiRequest('/ai/heatmap/', { auth: false }),
  dispatches: () => apiRequest('/ai/dispatches/'),
  respondDispatch: (id, decision) => apiRequest(`/ai/dispatches/${id}/respond/`, { method: 'POST', body: { decision } }),
  adminUsers: () => apiRequest('/admin/users/'),
  verifyUser: (id, is_verified = true, safety_gear_certified = false, reason = '') => apiRequest(`/admin/users/${id}/verify/`, { method: 'PATCH', body: { is_verified, safety_gear_certified, ...(reason ? { kyc_rejection_reason: reason } : {}) } }),
  adminStats: () => apiRequest('/admin/stats/'),
  adminVerificationAudit: () => apiRequest('/admin/verification-audit/'),
  complaints: () => apiRequest('/complaints/'),
  resolveComplaint: (id, payload) => apiRequest(`/complaints/${id}/resolve/`, { method: 'PATCH', body: payload }),
  adminExperiences: () => apiRequest('/experiences/', { auth: true }),
  adminRevenueSplit: (payload) => apiRequest('/revenue-split/', { method: 'PATCH', body: payload }),
  revenueSplit: () => apiRequest('/revenue-split/', { auth: false }),
};

// Canonical revenue split (percentages). Keep in sync with settings.REVENUE_SPLIT;
// loadRevenueSplit() replaces this fallback with the live backend values on app start.
export const FALLBACK_REVENUE_SPLIT = {
  provider: 80,
  bmu: 10,
  cfa: 5,
  platform: 5,
  community: 15,
  total: 100,
  bookingDepositPercent: 20,
};

let revenueSplitCache = { ...FALLBACK_REVENUE_SPLIT };

export function getRevenueSplit() {
  return revenueSplitCache;
}

export async function loadRevenueSplit() {
  try {
    const data = await api.revenueSplit();
    revenueSplitCache = {
      provider: Number(data.provider_percent),
      bmu: Number(data.bmu_percent),
      cfa: Number(data.cfa_percent),
      platform: Number(data.platform_percent),
      community: Number(data.community_percent),
      total: Number(data.total_percent),
      bookingDepositPercent: Number(data.booking_deposit_percent || 20),
    };
  } catch {
    // Keep the fallback split (matches backend defaults) when the API is unreachable.
  }
  return revenueSplitCache;
}

export function applyRevenueSplit(text, split = revenueSplitCache) {
  return String(text)
    .replaceAll('{provider}', split.provider)
    .replaceAll('{bmu}', split.bmu)
    .replaceAll('{cfa}', split.cfa)
    .replaceAll('{platform}', split.platform)
    .replaceAll('{community}', split.community);
}

const hubCode = (value = '') => {
  const v = String(value).trim().toUpperCase().replace(/\s+BEACH$/, '').replace(/\s+/g, '_');
  return v === 'DIANI' ? 'DIANI' : v;
};

export function mapExperience(exp) {
  const isBoat = ['BOAT_CHARTER', 'REEF_SNORKEL'].includes(exp.category) || exp.provider_type === 'BOAT_CAPTAIN';
  const destination = ({ DIANI: 'Diani', MOMBASA: 'Mombasa', WATAMU: 'Watamu', KILIFI: 'Kilifi', MALINDI: 'Malindi', LAMU: 'Lamu' })[exp.coastal_hub] || exp.hub_name || exp.coastal_hub;
  const image = exp.image_url || '';
  const common = {
    id: String(exp.id), destination, pricePerGuest: Number(exp.price_kes), image,
    whatsapp: '', jetty: exp.jetty_meeting_point, description: exp.description,
    providerPhoto: exp.provider_photo_url || '',
    rating: Number(exp.provider_rating || 0), reviewCount: 0,
    aiMatchScore: Number(exp.ai_match_score || 0),
  };
  if (isBoat) return {
    ...common, name: exp.title, captain: exp.provider_name, captainPhoto: exp.provider_photo_url || '',
    category: exp.category === 'REEF_SNORKEL' ? 'Snorkelling & Reef' : 'Boat Charter',
    categoryCode: exp.category,
    duration: `${exp.duration_hours} hrs`, capacity: exp.max_guests,
    permit: exp.vessel_name || '', highlights: [exp.safety_gear_included].filter(Boolean),
  };
  const pkg = {
    id: String(exp.id), name: exp.title, duration: `${exp.duration_hours} hrs`,
    maxGuests: exp.max_guests, price: Number(exp.price_kes), meetingPoint: exp.jetty_meeting_point,
    description: exp.description, image,
  };
  return {
    ...common, id: `guide-${exp.provider}`, providerId: exp.provider, name: exp.provider_name,
    location: destination, experienceYears: 0, languages: [], specialties: [exp.category],
    pricePerGuest: Number(exp.price_kes), qualification: exp.provider_verified ? 'Verified' : 'Verification pending',
    destinationsLabel: destination, avatar: exp.provider_photo_url || image, bio: exp.description, summary: exp.description,
    packages: [pkg],
  };
}

export function mapGuideExperiences(items) {
  const byProvider = new Map();
  items.forEach((item) => {
    const guide = mapExperience(item);
    const existing = byProvider.get(guide.providerId);
    if (existing) {
      existing.packages.push(...guide.packages);
      existing.aiMatchScore = Math.max(existing.aiMatchScore, guide.aiMatchScore);
    } else byProvider.set(guide.providerId, guide);
  });
  return Array.from(byProvider.values());
}

export function mapBooking(booking) {
  const payments = [...(booking.mpesa_payments || [])].sort((a, b) => Number(a.id) - Number(b.id));
  const successful = payments.filter((item) => item.status === 'SUCCESS');
  const payment = [...payments].reverse().find((item) => item.status !== 'SUCCESS') || successful[successful.length - 1];
  const wa = booking.whatsapp_coordination;
  const communityContributionKes = successful.reduce((sum, item) => sum + Number(item.revenue_split?.bmu_conservation_kes || 0) + Number(item.revenue_split?.cfa_community_kes || 0), 0);
  const providerPayoutKes = successful.reduce((sum, item) => sum + Number(item.revenue_split?.provider_share_kes || 0), 0);
  return {
    id: booking.booking_ref, backendId: booking.id, qrCode: booking.qr_checkin_code || '',
    serviceId: String(booking.experience), serviceTitle: booking.experience_title,
    destination: booking.coastal_hub, date: booking.scheduled_date, guests: booking.guest_count,
    totalKes: Number(booking.total_amount_kes), providerName: booking.assigned_provider_name,
    bookingStatus: booking.status,
    depositDueKes: Number(booking.deposit_due_kes || 0), paidTotalKes: Number(booking.paid_total_kes || 0),
    balanceDueKes: Number(booking.balance_due_kes ?? booking.total_amount_kes ?? 0), payments,
    latestPaymentStatus: payment?.status || '',
    latestPaymentStage: payment?.stage || '',
    latestPaymentFailure: payment?.failure_reason || '',
    latestMpesaQuery: booking.mpesa_status?.daraja_query || null,
    timeSlot: booking.time_slot || '',
    communityContributionKes,
    providerPayoutKes,
    whatsapp: wa?.wa_me_url ? wa.wa_me_url.match(/wa\.me\/(\d+)/)?.[1] || '' : '',
    jetty: wa?.jetty_pin || '', status: booking.status === 'CANCELLED' ? 'CANCELLED' : payment?.status === 'SUCCESS' ? `${payment.stage} Paid` : booking.status,
    touristName: booking.tourist_username, touristPhone: payment?.phone_number || '',
    notes: booking.special_notes, reviewed: Boolean(booking.review), review: booking.review,
    reviewAllowed: booking.status === 'COMPLETED', image: '',
  };
}

export function mapDispatch(item) {
  return {
    ...item, id: item.id, status: String(item.status).toLowerCase(),
    touristName: item.booking_ref, payoutKes: Math.round(Number(item.total_amount_kes) * (getRevenueSplit().provider / 100)),
    title: `${item.experience_title} · ${item.guest_count} Guests`,
    schedule: `${item.scheduled_date} · Est. payout KES ${Math.round(Number(item.total_amount_kes) * (getRevenueSplit().provider / 100)).toLocaleString()}`,
    badge: `${item.provider_hub} · ${Number(item.distance_km).toFixed(1)} km`,
  };
}

export function mapHeatmap(data) {
  const zones = data?.zones || [];
  return zones.map((zone) => ({
    id: zone.coastal_hub.toLowerCase(), hub: zone.hub_name, boats: zone.active_boats,
    guides: zone.active_guides,
    bookedPct: Math.round(zone.demand_index),
    level: zone.demand_level === 'HIGH' ? 'red' : zone.demand_level === 'MEDIUM' ? 'yellow' : 'green',
    label: zone.shortage_flag ? 'Shortage' : zone.demand_level,
    openRequests: zone.open_requests,
    predictedBookings: zone.predicted_next_7d_bookings,
    recommendation: zone.ai_recommendation,
  }));
}

export function mapAdminUser(user) {
  const uploaded = new Set((user.kyc_documents || []).map((doc) => doc.doc_type));
  const required = user.required_kyc_documents || [];
  const missing = required.filter((docType) => !uploaded.has(docType));
  return {
    id: user.id, name: `${user.first_name} ${user.last_name}`.trim() || user.username,
    username: user.username, email: user.email, phone: user.phone_number,
    createdAt: user.created_at, hubName: user.hub_name || user.coastal_hub || '',
    docs: `${user.kyc_status} · ${uploaded.size} document${uploaded.size === 1 ? '' : 's'} uploaded`,
    credentials: user.provider_credentials || {},
    verified: user.is_verified,
    documents: user.kyc_documents || [],
    userId: user.id,
    role: ({ TOURIST: 'Tourist', TOUR_GUIDE: 'Tour Guide', BOAT_CAPTAIN: 'Boat Captain', ADMIN: 'Administrator' })[user.role] || user.role,
    roleCode: user.role,
    kycStatus: user.kyc_status,
    missingDocuments: missing,
    verified: user.is_verified,
  };
}

export { hubCode };
