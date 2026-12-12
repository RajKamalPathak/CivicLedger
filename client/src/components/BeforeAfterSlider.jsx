import { useState } from 'react';
import { Columns2, SlidersHorizontal } from 'lucide-react';
import { formatTimestamp } from '../utils/formatters';

export default function BeforeAfterSlider({ beforePhoto, afterPhoto }) {
  const [sliderPos, setSliderPos] = useState(50);
  const [mode, setMode] = useState('slider'); // 'slider' | 'side-by-side'

  if (!beforePhoto?.url || !afterPhoto?.url) return null;

  return (
    <div className="panel" style={{ marginBottom: 18 }}>
      <div className="section-heading" style={{ marginBottom: 14 }}>
        <div>
          <p className="eyebrow" style={{ color: 'var(--status-resolved)' }}>VERIFIED RESOLUTION PROOF</p>
          <h3 style={{ margin: 0 }}>Before &amp; After Inspection</h3>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'slider' ? 'btn-primary' : ''}`}
            onClick={() => setMode('slider')}
          >
            <SlidersHorizontal size={13} /> Split Slider
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'side-by-side' ? 'btn-primary' : ''}`}
            onClick={() => setMode('side-by-side')}
          >
            <Columns2 size={13} /> Side by Side
          </button>
        </div>
      </div>

      {mode === 'slider' ? (
        <>
          <div className="ba-container">
            <img src={afterPhoto.url} alt="After resolution" className="ba-img" />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
              }}
            >
              <img src={beforePhoto.url} alt="Before issue" className="ba-img" />
            </div>

            <div className="ba-divider" style={{ left: `${sliderPos}%` }} />
            <div className="ba-handle" style={{ left: `${sliderPos}%` }}>
              ⇄
            </div>

            <span className="ba-label" style={{ left: 12 }}>
              BEFORE · {formatTimestamp(beforePhoto.uploadedAt)}
            </span>
            <span className="ba-label" style={{ right: 12, borderColor: 'var(--status-resolved-border)', color: 'var(--status-resolved)' }}>
              AFTER · {formatTimestamp(afterPhoto.uploadedAt)}
            </span>

            <input
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Before and after comparison slider"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'ew-resize',
                margin: 0,
              }}
            />
          </div>
          <p className="fine" style={{ marginTop: 10, marginBottom: 0 }}>
            Drag horizontally across the frame to verify physical remediation.
            {afterPhoto.uploadedBy?.name && (
              <> Verified by <strong style={{ color: 'var(--text-primary)' }}>{afterPhoto.uploadedBy.name}</strong>.</>
            )}
          </p>
        </>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <div>
            <p className="eyebrow">BEFORE ({formatTimestamp(beforePhoto.uploadedAt)})</p>
            <img
              src={beforePhoto.url}
              alt="Before issue"
              style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--line-strong)' }}
            />
          </div>
          <div>
            <p className="eyebrow" style={{ color: 'var(--status-resolved)' }}>
              AFTER ({formatTimestamp(afterPhoto.uploadedAt)})
            </p>
            <img
              src={afterPhoto.url}
              alt="After resolution"
              style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--status-resolved-border)' }}
            />
            {afterPhoto.uploadedBy?.name && (
              <p className="fine" style={{ marginTop: 6 }}>
                Uploaded by {afterPhoto.uploadedBy.name}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
