import { useMemo, useState } from 'react';
import { FAQ_ITEMS } from '../data/pwaniecoData';
import { applyRevenueSplit, FALLBACK_REVENUE_SPLIT } from '../api/client';

export default function FaqsPage({ onNavigate, revenueSplit = FALLBACK_REVENUE_SPLIT }) {
  const categories = useMemo(
    () => ['All', ...new Set(FAQ_ITEMS.map((item) => item.category))],
    []
  );

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [openId, setOpenId] = useState(FAQ_ITEMS[0]?.id || null);

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory]);

  const handleCategory = (category) => {
    setActiveCategory(category);
    const first = FAQ_ITEMS.find(
      (item) =>
        (category === 'All' || item.category === category) &&
        (!query.trim() ||
          item.question.toLowerCase().includes(query.trim().toLowerCase()) ||
          item.answer.toLowerCase().includes(query.trim().toLowerCase()))
    );
    setOpenId(first ? first.id : null);
  };

  const clearFilters = () => {
    setQuery('');
    setActiveCategory('All');
    setOpenId(FAQ_ITEMS[0]?.id || null);
  };

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section
        className="border-bottom py-5"
        style={{ background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)' }}
      >
        <div className="container py-lg-2">
          <div className="mb-4" style={{ maxWidth: '720px' }}>
            <p className="small fw-semibold text-primary mb-2">PwaniEco FAQs</p>
            <h1
              className="fw-bold mb-2 text-balance"
              style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.75rem)', letterSpacing: '-0.02em' }}
            >
              Frequently Asked Questions
            </h1>
            <p className="text-secondary mb-0">
              Answers on booking boats and guides, paying with M-Pesa, QR jetty check-in, WhatsApp
              coordination, and joining PwaniEco as a provider.
            </p>
          </div>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="pw-card p-3 p-md-4 shadow-sm"
            style={{ maxWidth: '720px' }}
          >
            <label htmlFor="faq-search" className="form-label small fw-semibold">
              Search FAQs
            </label>
            <div className="d-flex flex-column flex-sm-row gap-2">
              <input
                id="faq-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. M-Pesa, QR check-in, cancellation..."
                className="form-control"
                aria-describedby="faq-search-help"
              />
              {(query || activeCategory !== 'All') && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn btn-pw-secondary text-nowrap"
                >
                  Clear filters
                </button>
              )}
            </div>
            <p id="faq-search-help" className="small text-secondary mb-0 mt-2">
              {visibleItems.length} of {FAQ_ITEMS.length} questions shown
              {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}.
            </p>
          </form>
        </div>
      </section>

      {/* FAQ List */}
      <section className="py-5 bg-white">
        <div className="container py-lg-2">
          <div className="row g-4 align-items-start">
            {/* Category Filters */}
            <div className="col-12 col-lg-3">
              <div className="d-flex flex-row flex-lg-column flex-wrap gap-2" role="group" aria-label="Filter FAQs by category">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategory(category)}
                    aria-pressed={activeCategory === category}
                    className={`btn text-start btn-sm ${
                      activeCategory === category ? 'btn-pw-primary' : 'btn-pw-secondary'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Accordion */}
            <div className="col-12 col-lg-9">
              {visibleItems.length > 0 ? (
                <div className="d-flex flex-column gap-3">
                  {visibleItems.map((item) => {
                    const isOpen = openId === item.id;
                    return (
                      <article key={item.id} className="pw-card overflow-hidden">
                        <h2 className="mb-0">
                          <button
                            type="button"
                            onClick={() => setOpenId(isOpen ? null : item.id)}
                            aria-expanded={isOpen}
                            aria-controls={`${item.id}-panel`}
                            id={`${item.id}-button`}
                            className="btn btn-link w-100 text-decoration-none text-start p-3 p-md-4 d-flex align-items-center justify-content-between gap-3"
                          >
                            <span>
                              <span className="small fw-semibold text-primary d-block mb-1">
                                {item.category}
                              </span>
                              <span className="fw-semibold text-dark">{item.question}</span>
                            </span>
                            <span
                              className="material-symbols-outlined text-primary flex-shrink-0"
                              aria-hidden="true"
                            >
                              {isOpen ? 'expand_less' : 'expand_more'}
                            </span>
                          </button>
                        </h2>
                        {isOpen && (
                          <div
                            id={`${item.id}-panel`}
                            role="region"
                            aria-labelledby={`${item.id}-button`}
                            className="px-3 px-md-4 pb-4"
                          >
                            <p className="text-secondary mb-0" style={{ lineHeight: 1.7 }}>
                              {applyRevenueSplit(item.answer, revenueSplit)}
                            </p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="pw-card p-4 p-md-5 text-center" role="status">
                  <span
                    className="material-symbols-outlined text-primary mb-2"
                    style={{ fontSize: '2.25rem' }}
                    aria-hidden="true"
                  >
                    search_off
                  </span>
                  <h2 className="h5 fw-bold mb-2">No FAQs Match Your Search</h2>
                  <p className="text-secondary small mb-3">
                    Try different keywords, or browse a category. Still stuck? Our team is happy to
                    help directly.
                  </p>
                  <div className="d-flex flex-column flex-sm-row justify-content-center gap-2">
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="btn btn-pw-secondary btn-sm"
                    >
                      Clear Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('contact')}
                      className="btn btn-pw-primary btn-sm"
                    >
                      Contact Us
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Still Need Help */}
      <section className="pb-5 bg-white">
        <div className="container py-lg-2">
          <div className="pw-card p-4 p-md-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-4">
            <div>
              <h2 className="h4 fw-bold mb-2">Still Need Help?</h2>
              <p className="text-secondary mb-0" style={{ maxWidth: '520px' }}>
                Talk to the PwaniEco team about a booking, a payment, or listing your boat or guiding
                services — or learn more about who we are first.
              </p>
            </div>
            <div className="d-flex flex-column flex-sm-row gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="btn btn-pw-secondary d-inline-flex align-items-center justify-content-center gap-2"
              >
                <span className="material-symbols-outlined" aria-hidden="true">info</span>
                <span>About PwaniEco</span>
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
