import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ThumbsUp,
  MapPin,
  Trash2,
  MessageSquare,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ALLOWED_TRANSITIONS } from '../utils/constants';
import {
  formatCategory,
  formatCoords,
  formatDurationHours,
  formatTimestamp,
} from '../utils/formatters';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';
import BeforeAfterSlider from '../components/BeforeAfterSlider';
import ResolutionModal from '../components/ResolutionModal';

export default function IssueDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [upvoting, setUpvoting] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  // Admin state machine controls
  const [transitionNote, setTransitionNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/issues/${id}`);
      setIssue(data.issue);
      setComments(data.comments || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load issue ticket.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  async function handleUpvote() {
    if (!isAuthenticated) {
      showToast('Sign in to upvote this ticket.', 'warning');
      return;
    }
    setUpvoting(true);
    try {
      const { data } = await api.post(`/issues/${id}/upvote`, {});
      setIssue((prev) => ({
        ...prev,
        upvoteCount: data.issue.upvoteCount,
        upvoters: data.issue.upvoters,
        duplicateReportsCount: data.issue.duplicateReportsCount,
      }));
      showToast(data.upvoted ? 'Upvote recorded.' : 'Upvote removed.');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpvoting(false);
    }
  }

  async function handleStatusTransition(targetStatus) {
    if (targetStatus === 'resolved') {
      setResolveModalOpen(true);
      return;
    }
    if ((issue.status === 'resolved' || issue.status === 'rejected') && targetStatus === 'open') {
      if (transitionNote.trim().length < 5) {
        showToast('Reopening a ticket requires an explanatory note (min 5 chars).', 'warning');
        return;
      }
    }

    setUpdatingStatus(true);
    try {
      const formData = new FormData();
      formData.append('status', targetStatus);
      formData.append('note', transitionNote.trim() || `Status transitioned to ${targetStatus}`);
      const { data } = await api.patch(`/issues/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIssue(data.issue);
      setTransitionNote('');
      showToast(`Ticket updated to ${targetStatus}.`);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleResolveSubmit({ file, note }) {
    setUpdatingStatus(true);
    try {
      const formData = new FormData();
      formData.append('status', 'resolved');
      formData.append('note', note);
      formData.append('afterPhoto', file);

      const { data } = await api.patch(`/issues/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIssue(data.issue);
      setResolveModalOpen(false);
      showToast('Resolution proof verified & ticket closed.');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      const { data } = await api.post(`/issues/${id}/comments`, { body: commentBody.trim() });
      setComments((prev) => [...prev, data.comment]);
      setCommentBody('');
      showToast('Comment posted.');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete ${issue.ticketCode}? This cannot be undone.`)) return;
    try {
      await api.delete(`/issues/${id}`);
      showToast(`Deleted ${issue.ticketCode}.`);
      navigate('/');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  }

  if (loading) {
    return <div className="panel"><p className="muted">Loading ticket audit ledger...</p></div>;
  }

  if (error || !issue) {
    return (
      <div className="panel">
        <h3>Ticket unavailable</h3>
        <p className="muted">{error || 'Issue not found.'}</p>
        <Link to="/" className="btn btn-sm">← Back to Live Map</Link>
      </div>
    );
  }

  const hasUpvoted = Boolean(
    user && Array.isArray(issue.upvoters) && issue.upvoters.some((u) => String(u) === String(user._id))
  );
  const canDelete = isAdmin || (user && issue.reporter?._id === user._id && issue.status === 'open');
  const nextStatuses = ALLOWED_TRANSITIONS[issue.status] || [];
  const hasBeforeAfter = issue.status === 'resolved' && issue.beforePhoto?.url && issue.afterPhoto?.url;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <Link to="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={14} /> Back to Map Ledger
        </Link>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${hasUpvoted ? 'btn-primary' : ''}`}
            disabled={upvoting}
            onClick={handleUpvote}
          >
            <ThumbsUp size={14} />
            {hasUpvoted ? 'Upvoted' : 'Upvote'} · <span className="mono">{issue.upvoteCount}</span>
          </button>
          {canDelete && (
            <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Header Summary Panel */}
      <section className="panel" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
          <span className="ticket-code" style={{ fontSize: '0.9rem' }}>{issue.ticketCode}</span>
          <StatusBadge status={issue.status} />
          <SeverityBadge severity={issue.severity} />
          <span className="badge">{formatCategory(issue.category)}</span>
          {issue.duplicateReportsCount > 0 && (
            <span className="badge badge-acknowledged mono">
              {issue.duplicateReportsCount} duplicate(s) merged
            </span>
          )}
        </div>

        <h2 style={{ marginBottom: 10 }}>{issue.title}</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>{issue.description}</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            paddingTop: 14,
            borderTop: '1px solid var(--line)',
            fontSize: '0.82rem',
          }}
        >
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: 4 }}>Location &amp; Zone</span>
            <div><MapPin size={13} style={{ verticalAlign: 'middle' }} /> {issue.zone} · {issue.addressLabel}</div>
            <div className="mono fine">{formatCoords(issue.location?.coordinates)}</div>
          </div>
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: 4 }}>Reporter</span>
            <div>{issue.reporter?.name || 'Unknown'}</div>
            <div className="mono fine">Reported {formatTimestamp(issue.createdAt)}</div>
          </div>
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: 4 }}>Resolution SLA</span>
            <div>
              <Clock size={13} style={{ verticalAlign: 'middle' }} />{' '}
              {issue.resolvedAt ? `Resolved in ${formatDurationHours(issue.createdAt, issue.resolvedAt)}` : 'In Active Queue'}
            </div>
            <div className="mono fine">
              {issue.assignedTo ? `Assigned: ${issue.assignedTo.name}` : 'Unassigned'}
            </div>
          </div>
        </div>
      </section>

      {/* Before / After Slider OR Before Evidence */}
      {hasBeforeAfter ? (
        <BeforeAfterSlider beforePhoto={issue.beforePhoto} afterPhoto={issue.afterPhoto} />
      ) : (
        <section className="panel" style={{ marginBottom: 18 }}>
          <p className="eyebrow">SUBMITTED &ldquo;BEFORE&rdquo; EVIDENCE</p>
          <img
            src={issue.beforePhoto?.url}
            alt={issue.title}
            style={{ width: '100%', maxHeight: 380, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--line-strong)' }}
          />
        </section>
      )}

      {/* Admin Controls */}
      {isAdmin && (
        <section className="panel" style={{ marginBottom: 18, borderColor: 'var(--status-ack-border)' }}>
          <p className="eyebrow" style={{ color: 'var(--status-ack)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> ADMIN WORKFLOW CONTROLS
          </p>
          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="admin-note">Audit / Triage Note (required for Resolve min 10 chars, Reopen min 5 chars)</label>
            <input
              id="admin-note"
              type="text"
              value={transitionNote}
              onChange={(e) => setTransitionNote(e.target.value)}
              placeholder="Optional note for acknowledge/in-progress, required for reopen..."
            />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {nextStatuses.map((target) => (
              <button
                key={target}
                type="button"
                className={`btn btn-sm ${target === 'resolved' ? 'btn-success' : target === 'rejected' ? 'btn-danger' : 'btn-primary'}`}
                disabled={updatingStatus}
                onClick={() => handleStatusTransition(target)}
              >
                {target === 'resolved' ? 'Mark Resolved (Attach Proof Photo)' : `Transition → ${target.replace('_', ' ')}`}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Split Audit Timeline + Comments */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <section className="panel">
          <p className="eyebrow">IMMUTABLE AUDIT TRAIL</p>
          <h3 style={{ marginBottom: 14 }}>Status History</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(issue.statusHistory || []).map((entry, idx) => (
              <div
                key={`${entry.timestamp}-${idx}`}
                style={{
                  borderLeft: '2px solid var(--line-active)',
                  paddingLeft: 12,
                  paddingBottom: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <StatusBadge status={entry.status} />
                  <span className="mono fine">{formatTimestamp(entry.timestamp)}</span>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                  {entry.note || `Transitioned to ${entry.status}`}
                </div>
                <div className="fine">
                  Actor: {entry.changedBy?.name || 'System'} ({entry.changedBy?.role || 'user'})
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <p className="eyebrow">FIELD UPDATES &amp; DISCUSSION</p>
          <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={16} /> Comments ({comments.length})
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {comments.length === 0 ? (
              <p className="muted">No comments yet.</p>
            ) : (
              comments.map((c) => (
                <div
                  key={c._id}
                  style={{
                    background: 'var(--gray)',
                    border: `1px solid ${c.isOfficialUpdate ? 'var(--status-ack-border)' : 'var(--line)'}`,
                    borderRadius: 6,
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.84rem' }}>{c.author?.name || 'User'}</strong>
                      {c.isOfficialUpdate && <span className="badge badge-acknowledged">Official Update</span>}
                    </div>
                    <span className="mono fine">{formatTimestamp(c.createdAt)}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{c.body}</p>
                </div>
              ))
            )}
          </div>

          {isAuthenticated ? (
            <form onSubmit={handleAddComment}>
              <div className="field" style={{ marginBottom: 10 }}>
                <textarea
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Add an observation or status update..."
                  maxLength={800}
                  style={{ minHeight: 72 }}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={postingComment || !commentBody.trim()}>
                {postingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          ) : (
            <Link to="/login" className="btn btn-sm">Sign in to post a comment</Link>
          )}
        </section>
      </div>

      <ResolutionModal
        issue={resolveModalOpen ? issue : null}
        onSubmit={handleResolveSubmit}
        onClose={() => setResolveModalOpen(false)}
        submitting={updatingStatus}
      />
    </div>
  );
}
