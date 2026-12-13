import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

const EMPTY_FORM = {
  title: '', category: 'BOAT_CHARTER', coastal_hub: 'DIANI', description: '',
  price_kes: '', duration_hours: '3', max_guests: '8', eco_daily_limit: '16',
  jetty_meeting_point: '', safety_gear_included: 'Life jackets, first-aid kit', image_url: '',
};

const HUBS = ['DIANI', 'MOMBASA', 'KILIFI', 'WATAMU', 'MALINDI', 'LAMU'];
const CATEGORIES = [
  ['BOAT_CHARTER', 'Boat charter'], ['GUIDED_TOUR', 'Guided eco-tour'],
  ['REEF_SNORKEL', 'Reef snorkelling'], ['MANGROVE_ECO', 'Mangrove canoe trail'],
];

export default function ProviderExperiences({ sessionUser, onNavigate }) {
  const [experiences, setExperiences] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [photoQuery, setPhotoQuery] = useState('');
  const [photoResults, setPhotoResults] = useState([]);
  const [photoSearching, setPhotoSearching] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await api.experiences({ mine: 'true' }, { authenticated: true });
      setExperiences(rows);
      setError('');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadExperiences(); }, [loadExperiences]);

  const setField = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const searchPhotos = async (event) => {
    if (event) event.preventDefault();
    const fallback = `${form.coastal_hub.replace('_', ' ')} ${form.category.replace('_', ' ').toLowerCase()}`;
    const query = photoQuery.trim() || fallback;
    setPhotoSearching(true); setPhotoError('');
    try {
      const data = await api.unsplashSearch(query);
      setPhotoResults(data.results || []);
      if (!(data.results || []).length) setPhotoError(`No photos found for “${query}”. Try different terms.`);
    } catch (err) { setPhotoResults([]); setPhotoError(err.message); }
    finally { setPhotoSearching(false); }
  };
  const resetForm = () => { setForm({ ...EMPTY_FORM, coastal_hub: sessionUser?.user?.coastal_hub || 'DIANI' }); setEditingId(null); setPhotoResults([]); setPhotoError(''); setPhotoQuery(''); };

  const beginEdit = (experience) => {
    setEditingId(experience.id);
    setForm({
      title: experience.title, category: experience.category, coastal_hub: experience.coastal_hub,
      description: experience.description, price_kes: experience.price_kes,
      duration_hours: experience.duration_hours, max_guests: experience.max_guests,
      eco_daily_limit: experience.eco_daily_limit, jetty_meeting_point: experience.jetty_meeting_point,
      safety_gear_included: experience.safety_gear_included, image_url: experience.image_url || '',
    });
    setNotice(''); setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    const payload = {
      ...form, price_kes: Number(form.price_kes), duration_hours: Number(form.duration_hours),
      max_guests: Number(form.max_guests), eco_daily_limit: Number(form.eco_daily_limit),
    };
    try {
      if (editingId) await api.updateExperience(editingId, payload);
      else await api.createExperience(payload);
      resetForm(); setNotice(editingId ? 'Experience updated.' : 'Experience created.');
      await loadExperiences();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };

  const toggleActive = async (experience) => {
    setError(''); setNotice('');
    try {
      await api.updateExperience(experience.id, { is_active: !experience.is_active });
      setNotice(experience.is_active ? 'Experience deactivated.' : 'Experience activated.');
      await loadExperiences();
    } catch (err) { setError(err.message); }
  };

  const deleteExperience = async (experience) => {
    if (!window.confirm(`Delete “${experience.title}”? This cannot be undone.`)) return;
    setError(''); setNotice('');
    try {
      await api.deleteExperience(experience.id);
      setExperiences((prev) => prev.filter((item) => item.id !== experience.id));
      setNotice('Experience deleted.');
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4" style={{ maxWidth: 1080 }}>
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
          <div>
            <button type="button" onClick={() => onNavigate('provider-dashboard')} className="btn btn-link p-0 small text-decoration-none mb-2">← Provider Portal</button>
            <h1 className="h2 fw-bold mb-1">My Experiences</h1>
            <p className="text-secondary mb-0">Create and manage the experiences listed under your provider account.</p>
          </div>
          <span className="small text-secondary">{experiences.length} listed</span>
        </div>

        {error && <div className="alert alert-danger py-2 mb-0" role="alert">{error}</div>}
        {notice && <div className="alert alert-success py-2 mb-0" role="status">{notice}</div>}

        <section className="pw-card p-4">
          <h2 className="h5 fw-bold mb-3">{editingId ? 'Edit experience' : 'Add an experience'}</h2>
          {!sessionUser?.user?.is_verified && !editingId && (
            <div className="alert alert-warning small">Your provider account must be verified before you can create experiences.</div>
          )}
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12 col-md-8">
              <label className="form-label small fw-semibold" htmlFor="exp-title">Title</label>
              <input id="exp-title" name="title" required maxLength="160" value={form.title} onChange={setField} className="form-control" />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-semibold" htmlFor="exp-category">Category</label>
              <select id="exp-category" name="category" value={form.category} onChange={setField} className="form-select">
                {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-semibold" htmlFor="exp-hub">Coastal hub</label>
              <select id="exp-hub" name="coastal_hub" value={form.coastal_hub} onChange={setField} className="form-select">
                {HUBS.map((hub) => <option key={hub} value={hub}>{hub.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold" htmlFor="exp-price">Price (KES)</label>
              <input id="exp-price" name="price_kes" type="number" min="1" required value={form.price_kes} onChange={setField} className="form-control" />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold" htmlFor="exp-duration">Hours</label>
              <input id="exp-duration" name="duration_hours" type="number" min="0.5" step="0.5" required value={form.duration_hours} onChange={setField} className="form-control" />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold" htmlFor="exp-guests">Max guests</label>
              <input id="exp-guests" name="max_guests" type="number" min="1" max="40" required value={form.max_guests} onChange={setField} className="form-control" />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold" htmlFor="exp-limit">Daily limit</label>
              <input id="exp-limit" name="eco_daily_limit" type="number" min="1" required value={form.eco_daily_limit} onChange={setField} className="form-control" />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold" htmlFor="exp-description">Description</label>
              <textarea id="exp-description" name="description" required rows="3" value={form.description} onChange={setField} className="form-control" />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold" htmlFor="exp-jetty">Meeting point</label>
              <input id="exp-jetty" name="jetty_meeting_point" required maxLength="160" value={form.jetty_meeting_point} onChange={setField} className="form-control" />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold" htmlFor="exp-gear">Safety gear included</label>
              <input id="exp-gear" name="safety_gear_included" maxLength="240" value={form.safety_gear_included} onChange={setField} className="form-control" />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold" htmlFor="exp-image">Image URL (optional)</label>
              <input id="exp-image" name="image_url" type="url" maxLength="280" value={form.image_url} onChange={setField} className="form-control" />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold" htmlFor="exp-photo-query">Find a photo on Unsplash (optional)</label>
              <div className="d-flex gap-2">
                <input
                  id="exp-photo-query"
                  type="search"
                  value={photoQuery}
                  onChange={(e) => setPhotoQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); searchPhotos(); } }}
                  placeholder="e.g. dhow boat diani beach — leave blank to use hub + category"
                  className="form-control"
                />
                <button type="button" onClick={searchPhotos} disabled={photoSearching} className="btn btn-pw-secondary text-nowrap">
                  {photoSearching ? 'Searching…' : 'Search photos'}
                </button>
              </div>
              {photoError && <div className="small text-danger mt-2" role="alert">{photoError}</div>}
              {photoResults.length > 0 && (
                <div className="row g-2 mt-1">
                  {photoResults.map((photo) => (
                    <div key={photo.id} className="col-6 col-md-3">
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, image_url: photo.url }))}
                        className={`btn p-0 w-100 border rounded-2 overflow-hidden ${form.image_url === photo.url ? 'border-primary border-3' : ''}`}
                        aria-label={`Use photo by ${photo.photographer || 'Unsplash photographer'}`}
                      >
                        <img src={photo.thumb_url || photo.url} alt={photo.alt_description || 'Unsplash photo'} className="img-fluid w-100" style={{ aspectRatio: '4 / 3', objectFit: 'cover' }} loading="lazy" />
                      </button>
                      <div className="small text-secondary mt-1">
                        {photo.photographer ? <>Photo by {photo.photographer}</> : 'Unsplash'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {form.image_url && (
                <div className="mt-2">
                  <img src={form.image_url} alt="" className="img-fluid rounded-2" style={{ maxHeight: 180, objectFit: 'cover' }} />
                </div>
              )}
            </div>
            <div className="col-12 d-flex gap-2">
              <button type="submit" disabled={saving || (!editingId && !sessionUser?.user?.is_verified)} className="btn btn-pw-primary">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create experience'}</button>
              {editingId && <button type="button" onClick={resetForm} className="btn btn-pw-secondary">Cancel edit</button>}
            </div>
          </form>
        </section>

        <section className="d-flex flex-column gap-3">
          <h2 className="h5 fw-bold mb-0">Your listings</h2>
          {loading ? <p className="text-secondary">Loading experiences…</p> : experiences.length === 0 ? (
            <div className="pw-card p-4 text-secondary">You have not created any experiences yet.</div>
          ) : experiences.map((experience) => (
            <article key={experience.id} className="pw-card p-4 d-flex flex-column flex-md-row justify-content-between gap-3">
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <h3 className="h6 fw-bold mb-0">{experience.title}</h3>
                  <span className={`small px-2 py-1 rounded-2 ${experience.is_active ? 'pw-status-green' : 'pw-status-yellow'}`}>{experience.is_active ? 'Active' : 'Inactive'}</span>
                  <span className="small text-secondary">{experience.is_approved_by_admin ? 'Approved' : 'Awaiting approval'}</span>
                </div>
                <p className="small text-secondary mb-1">{experience.hub_name} · KES {Number(experience.price_kes).toLocaleString()} · Up to {experience.max_guests} guests</p>
                <p className="small text-secondary mb-0">{experience.description}</p>
              </div>
              <div className="d-flex align-items-start gap-2 flex-shrink-0">
                <button type="button" onClick={() => beginEdit(experience)} className="btn btn-pw-secondary btn-sm">Edit</button>
                <button type="button" onClick={() => toggleActive(experience)} className="btn btn-pw-secondary btn-sm">{experience.is_active ? 'Deactivate' : 'Activate'}</button>
                <button type="button" onClick={() => deleteExperience(experience)} className="btn btn-outline-danger btn-sm">Delete</button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
