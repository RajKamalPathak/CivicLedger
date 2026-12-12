import { useState } from 'react';
import { CheckCircle2, Upload, X } from 'lucide-react';

export default function ResolutionModal({ issue, onSubmit, onClose, submitting }) {
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  if (!issue) return null;

  function handleFileChange(selected) {
    if (!selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setError('Only JPEG, PNG, and WebP photos are allowed.');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError('Photo size must be under 5 MB.');
      return;
    }
    setError('');
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  const canSubmit = Boolean(file) && note.trim().length >= 10 && !submitting;

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    await onSubmit({ issueId: issue._id, file, note: note.trim() });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="resolve-modal-title">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <p className="eyebrow" style={{ color: 'var(--status-resolved)' }}>
              MANDATORY RESOLUTION PROOF GATE
            </p>
            <h2 id="resolve-modal-title">
              Resolve <span className="mono">{issue.ticketCode}</span>
            </h2>
            <p className="muted" style={{ marginBottom: 16 }}>
              {issue.title}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          <div className="field">
            <label htmlFor="after-photo-input">1. Mandatory &ldquo;After&rdquo; Resolution Photo</label>
            <label
              htmlFor="after-photo-input"
              className="dropzone"
              style={{ display: 'block', margin: 0 }}
            >
              {preview ? (
                <img
                  src={preview}
                  alt="After resolution preview"
                  style={{ maxHeight: 210, width: '100%', objectFit: 'cover', borderRadius: 4 }}
                />
              ) : (
                <div style={{ padding: '18px 0' }}>
                  <Upload size={22} style={{ color: 'var(--muted)', marginBottom: 8 }} />
                  <div style={{ fontSize: '0.86rem' }}>Click to attach verified repair photo (JPG/PNG/WebP, max 5MB)</div>
                </div>
              )}
              <input
                id="after-photo-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="field">
            <label htmlFor="resolution-note">
              2. Resolution Notes (min 10 characters — explains exact fix performed)
            </label>
            <textarea
              id="resolution-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Replaced faulty 150W LED driver module and resealed IP66 pole junction box."
              required
              minLength={10}
            />
            <span className="fine mono">{note.trim().length} / 10 min characters</span>
          </div>

          {error && (
            <p className="fine" style={{ color: 'var(--status-open)', marginBottom: 12 }}>
              {error}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={!canSubmit}>
              <CheckCircle2 size={15} />
              {submitting ? 'Uploading Proof & Resolving...' : 'Confirm & Mark Resolved'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
