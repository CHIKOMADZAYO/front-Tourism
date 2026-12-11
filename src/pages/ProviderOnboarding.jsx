import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { CoastalImage } from '../components/SharedUI';

const DOC_DEFS = {
  NATIONAL_ID_PASSPORT: {
    label: 'National ID / Passport',
    uploadField: 'national_id_document',
    numberField: 'national_id_or_passport',
    numberLabel: 'ID / passport number',
    hint: 'Clear photo or scan of your Kenyan National ID or passport.',
  },
  TRA_GUIDE_LICENSE: {
    label: 'TRA Guide Licence',
    uploadField: 'tra_license_document',
    numberField: 'guiding_license',
    numberLabel: 'TRA licence number',
    hint: 'Your Tourism Regulatory Authority guiding licence.',
  },
  KMA_CAPTAIN_CERT: {
    label: 'KMA Captain Certificate',
    uploadField: 'kma_captain_certificate',
    numberField: 'kma_certificate_number',
    numberLabel: 'KMA certificate number',
    hint: 'Your Kenya Maritime Authority captain certificate / vessel safety permit.',
  },
  BMU_ENDORSEMENT: {
    label: 'BMU Endorsement',
    uploadField: 'bmu_endorsement_document',
    numberField: 'bmu_endorsement_ref',
    numberLabel: 'BMU endorsement reference',
    hint: 'Endorsement from your local Beach Management Unit.',
  },
};

const FALLBACK_REQUIRED = {
  TOUR_GUIDE: ['NATIONAL_ID_PASSPORT', 'TRA_GUIDE_LICENSE', 'BMU_ENDORSEMENT'],
  BOAT_CAPTAIN: ['NATIONAL_ID_PASSPORT', 'KMA_CAPTAIN_CERT', 'BMU_ENDORSEMENT'],
};

const STATUS_LABELS = {
  NOT_SUBMITTED: 'Not submitted',
  PENDING_REVIEW: 'Pending admin review',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected — please resubmit',
  NOT_REQUIRED: 'Not required',
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function ProviderOnboarding({ sessionUser, onNavigate }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [numbers, setNumbers] = useState({});
  const [vesselRegistration, setVesselRegistration] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState('');
  const [photoSubmitting, setPhotoSubmitting] = useState(false);
  const [files, setFiles] = useState({});
  const formRef = useRef(null);

  const role = summary?.role || sessionUser?.role || '';
  const isCaptain = role === 'BOAT_CAPTAIN';
  const requiredDocs = summary?.required_documents?.length
    ? summary.required_documents
    : FALLBACK_REQUIRED[role] || [];
  const documentsByType = (summary?.documents || []).reduce((acc, doc) => {
    acc[doc.doc_type] = doc;
    return acc;
  }, {});
  const isVerified = Boolean(summary?.is_verified);
  const statusLabel = STATUS_LABELS[summary?.kyc_status] || summary?.kyc_status || 'Loading…';
  const statusClass = isVerified
    ? 'pw-status-green'
    : summary?.kyc_status === 'REJECTED'
      ? 'pw-status-yellow'
      : 'pw-status-info';

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const [data, providerProfile] = await Promise.all([api.kycSummary(), api.providerMe()]);
      setSummary(data);
      setProfilePhotoUrl(providerProfile.profile_photo_url || '');
      const creds = data.provider_credentials || {};
      setNumbers({
        national_id_or_passport: data.national_id_or_passport || '',
        guiding_license: creds.guiding_license || '',
        kma_certificate_number: creds.kma_certificate_number || '',
        bmu_endorsement_ref: creds.bmu_endorsement_ref || '',
      });
      setVesselRegistration(creds.vessel_registration || '');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (!profilePhotoFile) { setProfilePhotoPreview(''); return; }
    const previewUrl = URL.createObjectURL(profilePhotoFile);
    setProfilePhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [profilePhotoFile]);

  const handleProfilePhotoSubmit = async (event) => {
    event.preventDefault();
    if (!profilePhotoFile) return;
    if (profilePhotoFile.size > MAX_FILE_BYTES) {
      setError('Profile photo must be 5 MB or smaller.');
      return;
    }
    setError(''); setNotice(''); setPhotoSubmitting(true);
    const formData = new FormData();
    formData.append('profile_photo', profilePhotoFile);
    try {
      const result = await api.updateProviderProfile(formData);
      setProfilePhotoUrl(result.profile_photo_url || '');
      setProfilePhotoFile(null);
      setNotice('Profile photo saved. It will appear on your public profile after verification.');
    } catch (err) { setError(err.message); }
    finally { setPhotoSubmitting(false); }
  };

  const handleFileChange = (docType) => (event) => {
    const file = event.target.files?.[0] || null;
    setFiles((prev) => ({ ...prev, [docType]: file }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const missingFile = requiredDocs.find(
      (docType) => !documentsByType[docType] && !files[docType]
    );
    if (missingFile) {
      setError(`Please choose a file for ${DOC_DEFS[missingFile]?.label || missingFile}.`);
      return;
    }
    const oversized = requiredDocs.find(
      (docType) => files[docType] && files[docType].size > MAX_FILE_BYTES
    );
    if (oversized) {
      setError(`${DOC_DEFS[oversized].label} exceeds the 5 MB limit. Please choose a smaller file.`);
      return;
    }

    const formData = new FormData();
    requiredDocs.forEach((docType) => {
      const def = DOC_DEFS[docType];
      if (!def) return;
      const numberValue = (numbers[def.numberField] || '').trim();
      if (numberValue) formData.append(def.numberField, numberValue);
      if (files[docType]) formData.append(def.uploadField, files[docType]);
    });
    if (isCaptain && vesselRegistration.trim()) {
      formData.append('vessel_registration', vesselRegistration.trim());
    }

    setSubmitting(true);
    try {
      const result = await api.submitKyc(formData);
      setSummary(result);
      setFiles({});
      formRef.current?.reset();
      setNotice('KYC documents submitted. An admin will review them — you can create experiences once verified.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white py-4 py-lg-5">
      <div className="container d-flex flex-column gap-4" style={{ maxWidth: 880 }}>
        <div>
          <button
            type="button"
            onClick={() => onNavigate('provider-dashboard')}
            className="btn btn-link p-0 small text-decoration-none mb-2"
          >
            ← Provider Portal
          </button>
          <h1 className="h2 fw-bold mb-1">Provider Onboarding — KYC Verification</h1>
          <p className="text-secondary mb-0">
            Tour Guides and Boat Captains must upload identity and licence documents before an admin
            can verify the account and unlock experience creation.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger py-2 mb-0" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="alert alert-success py-2 mb-0" role="status">
            {notice}
          </div>
        )}

        {loading ? (
          <p className="text-secondary mb-0">Loading your verification status…</p>
        ) : summary && summary.kyc_required === false ? (
          <section className="pw-card p-4">
            <h2 className="h5 fw-bold mb-2">KYC onboarding is for providers</h2>
            <p className="text-secondary small mb-3">
              Only Tour Guide and Boat Captain accounts need KYC documents. Tourist accounts are
              verified automatically at signup.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" onClick={() => onNavigate('auth')} className="btn btn-pw-primary btn-sm">
                Create a provider account
              </button>
              <button type="button" onClick={() => onNavigate('guides')} className="btn btn-pw-secondary btn-sm">
                Browse guides
              </button>
            </div>
          </section>
        ) : (
          <>
            <section className="pw-card p-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
              <div>
                <span className="small fw-semibold text-secondary d-block mb-1">Verification status</span>
                <span className={`small fw-semibold rounded-pill px-2 py-1 d-inline-block ${statusClass}`}>
                  {statusLabel}
                </span>
                {summary?.kyc_rejection_reason && (
                  <p className="small text-danger mb-0 mt-2">
                    Admin note: {summary.kyc_rejection_reason}
                  </p>
                )}
              </div>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" onClick={() => onNavigate('provider-dashboard')} className="btn btn-pw-secondary btn-sm">
                  Provider Portal
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('provider-experiences')}
                  disabled={!isVerified}
                  className="btn btn-pw-primary btn-sm"
                >
                  My Experiences
                </button>
              </div>
            </section>

            <form onSubmit={handleProfilePhotoSubmit} className="pw-card p-4 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
              <CoastalImage
                src={profilePhotoPreview || profilePhotoUrl}
                alt="Provider profile photo preview"
                className="rounded-circle object-fit-cover border flex-shrink-0"
                style={{ width: '88px', height: '88px' }}
                fallbackTitle="Profile photo"
              />
              <div className="flex-grow-1">
                <label htmlFor="provider-profile-photo" className="form-label small fw-semibold">Public profile photo (optional)</label>
                <input id="provider-profile-photo" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(event) => setProfilePhotoFile(event.target.files?.[0] || null)} className="form-control" />
                <p className="small text-secondary mb-0 mt-1">JPG or PNG, up to 5 MB. This photo is public; identity and licence documents remain private.</p>
              </div>
              <button type="submit" disabled={!profilePhotoFile || photoSubmitting} className="btn btn-pw-secondary btn-sm text-nowrap">
                {photoSubmitting ? 'Saving…' : profilePhotoUrl ? 'Replace photo' : 'Upload photo'}
              </button>
            </form>

            {isVerified ? (
              <section className="pw-card p-4">
                <div className="d-flex align-items-center gap-2 text-success mb-2">
                  <span className="material-symbols-outlined" aria-hidden="true">verified</span>
                  <h2 className="h5 fw-bold text-dark mb-0">You’re verified</h2>
                </div>
                <p className="text-secondary small mb-0">
                  Your KYC documents have been approved. You can now create and publish experiences —
                  they will appear on the Boats and Tour Guides pages.
                </p>
              </section>
            ) : (
              <form ref={formRef} onSubmit={handleSubmit} className="pw-card p-4 d-flex flex-column gap-4">
                <div>
                  <h2 className="h5 fw-bold mb-1">Upload your documents</h2>
                  <p className="small text-secondary mb-0">
                    Accepted formats: JPG, PNG, or PDF, up to 5 MB per file. Files you already
                    uploaded are kept — you only need to add or replace the missing ones.
                  </p>
                </div>

                {requiredDocs.map((docType) => {
                  const def = DOC_DEFS[docType] || { label: docType, numberLabel: 'Document number' };
                  const uploaded = documentsByType[docType];
                  return (
                    <div key={docType} className="border rounded-3 p-3">
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                        <h3 className="h6 fw-semibold mb-0">{def.label}</h3>
                        {uploaded ? (
                          <span className="small fw-semibold pw-status-green rounded-pill px-2 py-1">
                            Uploaded{uploaded.original_filename ? `: ${uploaded.original_filename}` : ''}
                          </span>
                        ) : (
                          <span className="small fw-semibold pw-status-yellow rounded-pill px-2 py-1">
                            Missing
                          </span>
                        )}
                      </div>
                      {def.hint && <p className="small text-secondary mb-3">{def.hint}</p>}
                      <div className="row g-3">
                        {def.numberField && (
                          <div className="col-12 col-md-5">
                            <label htmlFor={`kyc-num-${docType}`} className="form-label small fw-semibold">
                              {def.numberLabel} <span className="text-secondary fw-normal">(optional)</span>
                            </label>
                            <input
                              id={`kyc-num-${docType}`}
                              type="text"
                              value={numbers[def.numberField] || ''}
                              onChange={(e) =>
                                setNumbers((prev) => ({ ...prev, [def.numberField]: e.target.value }))
                              }
                              className="form-control"
                            />
                          </div>
                        )}
                        <div className="col-12 col-md-7">
                          <label htmlFor={`kyc-file-${docType}`} className="form-label small fw-semibold">
                            Document file {uploaded ? '(choose to replace)' : ''}
                          </label>
                          <input
                            id={`kyc-file-${docType}`}
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            onChange={handleFileChange(docType)}
                            className="form-control"
                          />
                          {files[docType] && (
                            <p className="small text-secondary mb-0 mt-1">
                              Selected: {files[docType].name}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isCaptain && (
                  <div>
                    <label htmlFor="kyc-vessel-reg" className="form-label small fw-semibold">
                      Vessel registration <span className="text-secondary fw-normal">(optional)</span>
                    </label>
                    <input
                      id="kyc-vessel-reg"
                      type="text"
                      value={vesselRegistration}
                      onChange={(e) => setVesselRegistration(e.target.value)}
                      placeholder="e.g. MV KASKAZI / REG-2041"
                      className="form-control"
                    />
                  </div>
                )}

                <button type="submit" disabled={submitting} className="btn btn-pw-primary">
                  {submitting ? 'Submitting…' : 'Submit KYC documents for review'}
                </button>
                <p className="small text-secondary mb-0">
                  After submitting, an admin reviews your documents in Admin AI Operations. Creating
                  experiences unlocks once your account is verified.
                </p>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
