import { useEffect, useRef, useState } from 'react';
import { api, mapBooking, mapExperience } from '../api/client';
import { CoastalImage } from './SharedUI';

const QUICK_PROMPTS = [
  { label: 'Recommend experiences', text: 'Recommend some experiences' },
  { label: 'Boats', text: 'Recommend a boat' },
  { label: 'Tour guides', text: 'Recommend a tour guide' },
  { label: 'My bookings', text: 'show my bookings' },
  { label: 'Help', text: 'help' },
];

function isBoatExperience(exp) {
  return ['BOAT_CHARTER', 'REEF_SNORKEL'].includes(exp.category) || exp.provider_type === 'BOAT_CAPTAIN';
}

function isAvailable(exp) {
  return (exp.seats_remaining === undefined || exp.seats_remaining > 0) && exp.provider_available !== false;
}

function keywordScore(exp, tokens) {
  if (!tokens.length) return 0;
  const haystack = `${exp.title} ${exp.description} ${exp.hub_name} ${exp.provider_name} ${exp.jetty_meeting_point}`.toLowerCase();
  return tokens.reduce((score, token) => score + (haystack.includes(token) ? 1 : 0), 0);
}

function recommendExperiences(experiences, text) {
  const available = experiences.filter(isAvailable);
  const pool = available.length ? available : experiences;
  const lower = text.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !['recommend', 'some', 'boat', 'boats', 'guide', 'guides', 'tour'].includes(t));

  let candidates = pool;
  let intent = 'all';
  if (tokens.length) {
    candidates = pool.filter((exp) => keywordScore(exp, tokens) > 0);
    intent = 'search';
  } else if (/boat|dhow|charter|snorkel|sail|reef/.test(lower)) {
    candidates = pool.filter(isBoatExperience);
    intent = 'boats';
  } else if (/guide|walk|history|food|culture/.test(lower)) {
    candidates = pool.filter((exp) => !isBoatExperience(exp));
    intent = 'guides';
  }

  const sorted = [...candidates].sort((a, b) => {
    const byKeyword = keywordScore(b, tokens) - keywordScore(a, tokens);
    if (byKeyword) return byKeyword;
    const byRating = Number(b.provider_rating || 0) - Number(a.provider_rating || 0);
    if (byRating) return byRating;
    return Number(b.seats_remaining || 0) - Number(a.seats_remaining || 0);
  });

  if (intent === 'all' && sorted.length > 2) {
    const topBoat = sorted.find(isBoatExperience);
    const topGuide = sorted.find((exp) => !isBoatExperience(exp));
    const mixed = [];
    [topBoat, topGuide].forEach((exp) => {
      if (exp && !mixed.includes(exp)) mixed.push(exp);
    });
    sorted.forEach((exp) => {
      if (mixed.length < 3 && !mixed.includes(exp)) mixed.push(exp);
    });
    return { intent, items: mixed };
  }

  return { intent, items: sorted.slice(0, 3) };
}

function botTextFor(intent, query, count) {
  if (count === 0) {
    return 'I couldn’t find anything available matching that yet. Try “boat”, “guide”, or a place like Diani, Watamu, or Lamu.';
  }
  if (intent === 'boats') return 'Here are boats available to book right now:';
  if (intent === 'guides') return 'Here are tour guides with available experiences right now:';
  if (intent === 'search') return `Here’s what I found for “${query}”:`;
  return 'Here are experiences available right now:';
}

export default function TripChatbot({ sessionUser, activePage, onNavigate, onSelectBoat, onSelectGuide }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const hasLoadedRef = useRef(false);
  const messagesEndRef = useRef(null);

  const isTourist = sessionUser?.role === 'TOURIST';
  const hiddenOnPage = activePage === 'auth' || activePage === 'booking';
  const firstName = (sessionUser?.name || '').trim().split(/\s+/)[0] || 'there';

  useEffect(() => {
    if (!isTourist || hiddenOnPage) setOpen(false);
  }, [isTourist, hiddenOnPage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open]);

  if (!isTourist || hiddenOnPage) return null;

  const appendRecommendation = (items, text) => {
    const { intent, items: recommended } = recommendExperiences(items, text);
    setMessages((prev) => [
      ...prev,
      { id: `bot-${Date.now()}`, from: 'bot', text: botTextFor(intent, text, recommended.length), items: recommended },
    ]);
  };

  const handleAssistantQuery = async (text) => {
    const normalized = text.toLowerCase();
    if (/\b(help|what can you do|options)\b/.test(normalized)) {
      setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, from: 'bot', text: 'I can search live coastal experiences, filter boats or guides by destination, open a listing, take you to booking, and show your bookings. Try “snorkelling in Watamu”, “find a guide in Lamu”, or “show my bookings”.' }]);
      return;
    }
    if (/\b(my )?(booking|bookings|trips|reservations)\b/.test(normalized)) {
      setBusy(true);
      try {
        const rows = (await api.touristBookings()).map(mapBooking);
        setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, from: 'bot', text: rows.length ? `You have ${rows.length} booking${rows.length === 1 ? '' : 's'}. Choose one to view its details.` : 'There are no bookings on your account yet.', bookings: rows }]);
      } catch (err) {
        setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, from: 'bot', text: `I couldn’t retrieve your bookings: ${err.message}` }]);
      } finally { setBusy(false); }
      return;
    }
    if (/\b(book|booking|reserve)\b/.test(normalized) && /\b(how|where|start|make)\b/.test(normalized)) {
      onNavigate('booking');
      return;
    }
    if (/\b(boat|boats|dhow|charter|snorkel|sail|reef)\b/.test(normalized) && !/\b(guide|guides)\b/.test(normalized)) {
      const destination = ['mombasa', 'diani', 'watamu', 'kilifi', 'lamu'].find((place) => normalized.includes(place));
      onNavigate('boats', { destination: destination || 'all', keyword: text });
      return;
    }
    if (/\b(guide|guides|walking tour|history|food tour)\b/.test(normalized)) {
      const destination = ['mombasa', 'diani', 'watamu', 'kilifi', 'lamu'].find((place) => normalized.includes(place));
      onNavigate('guides', { destination: destination || 'all', keyword: text });
      return;
    }
    setBusy(true);
    try {
      const result = await api.searchExperiences(text);
      const ranked = result.results || [];
      setExperiences((current) => {
        const byId = new Map(current.map((item) => [String(item.id), item]));
        ranked.forEach((item) => byId.set(String(item.id), item));
        return Array.from(byId.values());
      });
      const { intent, items } = recommendExperiences(ranked, text);
      setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, from: 'bot', text: botTextFor(intent, text, items.length), items }]);
    } catch {
      appendRecommendation(experiences, text);
    } finally { setBusy(false); }
  };

  const loadExperiences = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const items = await api.experiences();
      setExperiences(items);
      hasLoadedRef.current = true;
      setMessages([
        {
          id: 'bot-welcome',
          from: 'bot',
          text: `Jambo ${firstName}! I can recommend available experiences, boats, and tour guides. Here’s what’s bookable right now:`,
          items: recommendExperiences(items, 'recommend experiences').items,
        },
      ]);
    } catch (err) {
      setLoadError(err.message);
      setMessages([
        {
          id: 'bot-error',
          from: 'bot',
          text: 'I couldn’t load live listings just now. You can still browse the marketplace — try again in a moment.',
          items: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && !hasLoadedRef.current && !loading) loadExperiences();
  };

  const handleSelectExperience = (exp) => {
    setOpen(false);
    if (isBoatExperience(exp)) onSelectBoat(mapExperience(exp).id);
    else onSelectGuide(mapExperience(exp).id);
  };

  const handleSend = (e, presetText) => {
    if (e) e.preventDefault();
    const text = (presetText ?? input).trim();
    if (!text || loading || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, from: 'user', text, items: [] }]);
    void handleAssistantQuery(text);
  };

  const handleRefresh = () => {
    hasLoadedRef.current = false;
    loadExperiences();
  };

  return (
    <>
      {open && (
        <section
          id="trip-chatbot-panel"
          className="pw-chatbot-panel bg-white border rounded-4 shadow"
          role="dialog"
          aria-label="PwaniEco trip assistant chatbot"
        >
          <div className="d-flex align-items-center justify-content-between gap-2 p-3 border-bottom">
            <div className="d-flex align-items-center gap-2">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle text-white flex-shrink-0"
                style={{ width: '36px', height: '36px', backgroundColor: '#1D4ED8' }}
                aria-hidden="true"
              >
                <span className="material-symbols-outlined">smart_toy</span>
              </span>
              <div className="lh-sm">
                <p className="fw-semibold mb-0">Trip Assistant</p>
                <p className="small text-secondary mb-0">Available boats &amp; guides</p>
              </div>
            </div>
            <div className="d-flex gap-1">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="btn btn-link btn-sm p-1 text-secondary"
                aria-label="Refresh recommendations"
                title="Refresh recommendations"
              >
                <span className="material-symbols-outlined" aria-hidden="true">refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn btn-link btn-sm p-1 text-secondary"
                aria-label="Close trip assistant"
              >
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
          </div>

          <div className="pw-chatbot-messages p-3 d-flex flex-column gap-3" aria-live="polite">
            {loading && messages.length === 0 && (
              <p className="text-secondary small mb-0">Loading available experiences…</p>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`d-flex flex-column gap-2 ${message.from === 'user' ? 'align-items-end' : 'align-items-start'}`}
              >
                <p
                  className={`pw-chat-bubble mb-0 ${message.from === 'user' ? 'pw-chat-bubble-user' : 'pw-chat-bubble-bot'}`}
                >
                  {message.text}
                </p>
                {message.bookings?.map((booking) => (
                  <button key={booking.id} type="button" onClick={() => onNavigate('tourist-dashboard')} className="pw-card p-3 text-start w-100">
                    <span className="fw-semibold d-block">{booking.serviceTitle}</span>
                    <span className="small text-secondary">{booking.destination} · {booking.date} · {booking.id} · {booking.status}</span>
                  </button>
                ))}
                {message.items?.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => handleSelectExperience(exp)}
                    className="pw-card pw-card-hover p-2 text-start w-100 d-flex gap-2 align-items-center"
                    aria-label={`View ${exp.title}`}
                  >
                    <span className="flex-shrink-0 rounded-3 overflow-hidden" style={{ width: '56px', height: '56px' }}>
                      <CoastalImage
                        src={exp.image_url}
                        alt=""
                        className="w-100 h-100 object-fit-cover"
                        fallbackTitle={exp.hub_name || 'PwaniEco'}
                      />
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="fw-semibold d-block text-truncate">{exp.title}</span>
                      <span className="small text-secondary d-block">
                        by {exp.provider_name} · {exp.hub_name}
                      </span>
                      <span className="small d-flex flex-wrap align-items-center gap-2 mt-1">
                        <span
                          className={`fw-semibold rounded-pill px-2 py-1 ${isBoatExperience(exp) ? 'pw-status-info' : 'pw-status-green'}`}
                        >
                          {isBoatExperience(exp) ? 'Boat' : 'Tour guide'}
                        </span>
                        <span className="tabular-nums">KES {Number(exp.price_kes).toLocaleString()}/guest</span>
                        {exp.seats_remaining !== undefined && (
                          <span className="text-secondary tabular-nums">
                            {exp.seats_remaining > 0 ? `${exp.seats_remaining} seats left` : 'Fully booked'}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
            {loadError && (
              <div className="alert alert-warning py-2 px-3 small mb-0" role="alert">
                Live recommendations failed to load ({loadError}). Browse the marketplace instead.
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-3 pb-2 d-flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt.text}
                type="button"
                onClick={() => handleSend(null, prompt.text)}
                disabled={loading || busy}
                className="btn btn-pw-secondary btn-sm"
              >
                {prompt.label}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => handleSend(e)} className="p-3 border-top d-flex gap-2">
            <label htmlFor="trip-chat-input" className="visually-hidden">
              Ask for a boat, guide, or experience
            </label>
            <input
              id="trip-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. snorkelling in Watamu…"
              className="form-control"
              autoFocus
            />
            <button type="submit" disabled={!input.trim() || loading || busy} className="btn btn-pw-primary btn-sm px-3" aria-label="Send message">
              <span className="material-symbols-outlined" aria-hidden="true">send</span>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={handleToggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="trip-chatbot-panel"
        aria-label={open ? 'Close trip assistant' : 'Open trip assistant — recommendations for you'}
        className="pw-chatbot-fab btn btn-pw-primary rounded-pill shadow d-inline-flex align-items-center gap-2 px-3 py-2"
      >
        <span className="material-symbols-outlined" aria-hidden="true">{open ? 'close' : 'smart_toy'}</span>
        <span className="fw-semibold d-none d-sm-inline">{open ? 'Close' : 'Trip Assistant'}</span>
      </button>
    </>
  );
}
