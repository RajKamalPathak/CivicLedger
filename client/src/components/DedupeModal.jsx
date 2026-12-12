import { AlertTriangle, ThumbsUp, ArrowRight } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatCategory } from '../utils/formatters';

export default function DedupeModal({
  matches,
  onUpvoteExisting,
  onContinueNew,
  onClose,
  busyId,
}) {
  if (!matches || matches.length === 0) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="dedupe-modal-title">
      <div className="modal-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <p className="eyebrow" style={{ color: 'var(--status-prog)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={14} /> 50-METER PROXIMITY DEDUPLICATION INTERCEPT
            </p>
            <h2 id="dedupe-modal-title" style={{ marginBottom: 6 }}>
              Active issue already tracked nearby
            </h2>
            <p className="muted" style={{ marginBottom: 18 }}>
              To prevent duplicate maintenance tickets, CivicLedger checks active issues within 50m of your pin.
              Upvoting an existing ticket boosts its priority and logs a prevented duplicate.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
          {matches.map((match) => (
            <div
              key={match._id}
              className="panel"
              style={{
                padding: 14,
                display: 'grid',
                gridTemplateColumns: '84px 1fr auto',
                gap: 14,
                alignItems: 'center',
                background: 'var(--gray)',
              }}
            >
              <img
                src={match.beforePhoto?.url}
                alt={match.title}
                style={{
                  width: 84,
                  height: 70,
                  objectFit: 'cover',
                  borderRadius: 4,
                  border: '1px solid var(--line-strong)',
                }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className="ticket-code">{match.ticketCode}</span>
                  <span className="badge badge-in_progress mono">{match.distanceMeters}m away</span>
                  <StatusBadge status={match.status} />
                  {match.sameCategory && <span className="badge badge-acknowledged">Same Category</span>}
                </div>
                <div style={{ fontWeight: 500, fontSize: '0.92rem', marginBottom: 4 }}>{match.title}</div>
                <div className="fine">
                  {formatCategory(match.category)} · {match.addressLabel} ·{' '}
                  <span className="mono">{match.upvoteCount} upvotes</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busyId === match._id}
                onClick={() => onUpvoteExisting(match)}
              >
                <ThumbsUp size={13} />
                {busyId === match._id ? 'Merging...' : 'Upvote Existing Ticket Instead'}
              </button>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            borderTop: '1px solid var(--line)',
            paddingTop: 16,
            flexWrap: 'wrap',
          }}
        >
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn" onClick={onContinueNew}>
            My issue is different — Continue Reporting <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
