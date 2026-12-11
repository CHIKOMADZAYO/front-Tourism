import { useState } from 'react';
import { CONTACT_DETAILS, FAQ_ITEMS } from '../data/pwaniecoData';

const CONTACT_TOPICS = [
  'General question',
  'Booking help',
  'Become a captain or guide',
  'Partnerships',
  'Report an issue',
];

const MESSAGES_KEY = 'pwanieco_contact_messages_v1';

function saveMessage(message) {
  try {
    const raw = window.localStorage.getItem(MESSAGES_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    window.localStorage.setItem(MESSAGES_KEY, JSON.stringify([message, ...existing]));
  } catch {
    // Ignore storage errors; the confirmation below still shows.
  }
}

export default function ContactPage({ onNavigate, sessionUser }) {
  const prefilledName =
    sessionUser && sessionUser.name && sessionUser.role !== 'guest' ? sessionUser.name : '';
  const prefilledPhone = sessionUser && sessionUser.phone ? sessionUser.phone : '';
  const prefilledEmail = sessionUser && sessionUser.email ? sessionUser.email : '';

  const [fullName, setFullName] = useState(prefilledName);
  const [email, setEmail] = useState(prefilledEmail);
  const [phone, setPhone] = useState(prefilledPhone);
  const [topic, setTopic] = useState(CONTACT_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState(null);

  const faqCount = FAQ_ITEMS.length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) {
      setErrorMsg('Please add your full name, email address, and a short message so we can help.');
      return;
    }
    setErrorMsg('');
    const num = Math.floor(1000 + Math.random() * 9000);
    const reference = `PWN-MSG-${num}`;
    saveMessage({
      reference,
      name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      topic,
      message: message.trim(),
      submittedAt: new Date().toISOString(),
    });
    setSubmittedRef(reference);
  };

  const handleSendAnother = () => {
    setFullName(prefilledName);
    setEmail(prefilledEmail);
    setPhone(prefilledPhone);
    setTopic(CONTACT_TOPICS[0]);
    setMessage('');
    setErrorMsg('');
    setSubmittedRef(null);
  };

  const detailCards = [
    {
      icon: 'mail',
      title: 'Email Us',
      lines: [CONTACT_DETAILS.email],
      href: `mailto:${CONTACT_DETAILS.email}`,
      cta: 'Write an email',
    },
    {
      icon: 'call',
      title: 'Call or WhatsApp',
      lines: [CONTACT_DETAILS.phoneDisplay, CONTACT_DETAILS.supportHours],
      href: `https://wa.me/${CONTACT_DETAILS.whatsapp}?text=${encodeURIComponent(
        'Jambo PwaniEco team, I have a question about a booking.'
      )}`,
      cta: 'Open WhatsApp chat',
    },
    {
      icon: 'location_on',
      title: 'Visit Us',
      lines: CONTACT_DETAILS.addressLines,
      href: null,
      cta: null,
    },
  ];

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container" style={{ maxWidth: '1040px' }}>
        <div className="mb-4" style={{ maxWidth: '700px' }}>
          <p className="small fw-semibold text-primary mb-2">Contact PwaniEco</p>
          <h1 className="fw-bold mb-2 text-balance" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
            We&apos;re Here to Help
          </h1>
          <p className="text-secondary mb-0">
            Booking questions, provider sign-ups, or partnerships — send us a message and the
            PwaniEco team will get back to you. For trip-day coordination, your captain or guide&apos;s
            WhatsApp link in your booking confirmation is usually fastest.
          </p>
        </div>

        <div className="row g-4 align-items-start">
          {/* Form / Confirmation */}
          <div className="col-12 col-lg-7">
            {!submittedRef ? (
              <form onSubmit={handleSubmit} className="pw-card p-4 d-flex flex-column gap-4">
                {errorMsg && (
                  <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <h2 className="h5 fw-bold mb-3">Send a Message</h2>
                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <label htmlFor="ct-name" className="form-label small fw-semibold">
                        Full name
                      </label>
                      <input
                        id="ct-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Wanjiku Mwangi"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="ct-email" className="form-label small fw-semibold">
                        Email address
                      </label>
                      <input
                        id="ct-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="wanjiku@example.co.ke"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="ct-phone" className="form-label small fw-semibold">
                        Phone / WhatsApp <span className="text-secondary fw-normal">(optional)</span>
                      </label>
                      <input
                        id="ct-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+254 712 345 678"
                        className="form-control"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label htmlFor="ct-topic" className="form-label small fw-semibold">
                        Topic
                      </label>
                      <select
                        id="ct-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="form-select"
                      >
                        {CONTACT_TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12">
                      <label htmlFor="ct-message" className="form-label small fw-semibold">
                        Message
                      </label>
                      <textarea
                        id="ct-message"
                        rows="5"
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us how we can help — include your booking reference if this is about an existing trip..."
                        className="form-control"
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-pw-primary w-100 py-2">
                  Send Message
                </button>
              </form>
            ) : (
              <section className="pw-card p-4 d-flex flex-column gap-3" aria-live="polite">
                <div className="d-flex align-items-start justify-content-between gap-3">
                  <div>
                    <p className="small fw-semibold mb-1" style={{ color: '#15803D' }}>
                      Message Received
                    </p>
                    <h2 className="h4 fw-bold mb-1">Asante! We&apos;ll Be in Touch</h2>
                    <p className="small text-secondary mb-0">
                      Reference: <span className="font-mono-code text-primary fw-semibold">{submittedRef}</span>
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-success" style={{ fontSize: '2.25rem' }} aria-hidden="true">
                    check_circle
                  </span>
                </div>
                <p className="text-secondary small mb-0">
                  A member of the PwaniEco team will reply to{' '}
                  <span className="fw-semibold text-dark">{email}</span> about “{topic}”. Keep your
                  reference handy if you follow up by email or WhatsApp.
                </p>
                <div className="d-flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('faqs')}
                    className="btn btn-pw-secondary btn-sm"
                  >
                    Browse FAQs
                  </button>
                  <button
                    type="button"
                    onClick={handleSendAnother}
                    className="btn btn-pw-primary btn-sm"
                  >
                    Send Another Message
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Direct Contact Details */}
          <aside className="col-12 col-lg-5 d-flex flex-column gap-3">
            {detailCards.map((card) => (
              <div key={card.title} className="pw-card p-4 d-flex flex-column gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-3"
                    style={{ width: '36px', height: '36px', backgroundColor: '#DBEAFE', color: '#1D4ED8' }}
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined">{card.icon}</span>
                  </span>
                  <h2 className="h6 fw-semibold mb-0">{card.title}</h2>
                </div>
                {card.lines.map((line) => (
                  <p key={line} className="small text-secondary mb-0">
                    {line}
                  </p>
                ))}
                {card.href && (
                  <a
                    href={card.href}
                    {...(card.href.startsWith('http')
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                    className="small fw-semibold text-primary text-decoration-none"
                  >
                    {card.cta} →
                  </a>
                )}
              </div>
            ))}

            <div
              className="p-4 rounded-3 border d-flex align-items-start gap-3"
              style={{ backgroundColor: '#EFF6FF', borderColor: '#DDE3E9' }}
            >
              <span className="material-symbols-outlined text-primary flex-shrink-0" aria-hidden="true">
                help
              </span>
              <div>
                <h2 className="h6 fw-bold mb-1" style={{ color: '#1E3A8A' }}>
                  Quick answers in our FAQs
                </h2>
                <p className="small text-secondary mb-2">
                  {faqCount} answers covering M-Pesa payments, QR check-in, WhatsApp coordination,
                  and provider verification.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('faqs')}
                  className="btn btn-pw-primary btn-sm"
                >
                  Read FAQs
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
