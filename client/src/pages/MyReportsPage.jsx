import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ThumbsUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useIssues } from '../hooks/useIssues';
import { formatCategory, formatCoords, formatRelativeTime } from '../utils/formatters';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';

export default function MyReportsPage() {
  const { user, stats, isAuthenticated } = useAuth();
  const [tab, setTab] = useState('mine'); // 'mine' | 'upvoted'

  const { issues, loading } = useIssues(
    tab === 'mine' ? { mine: 'true', sort: 'newest' } : { upvoted: 'true', sort: 'newest' },
    isAuthenticated
  );

  if (!isAuthenticated) {
    return (
      <div className="panel">
        <h3>Sign in required</h3>
        <p className="muted">Sign in to view your submitted reports and upvoted issues.</p>
        <Link to="/login" className="btn btn-primary btn-sm">Sign in</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="section-heading">
        <div>
          <p className="eyebrow">REPORTER ACTIVITY &amp; REPUTATION</p>
          <h2>{user.name}</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/report" className="btn btn-primary btn-sm">
            + Report New Issue
          </Link>
          <Link to="/" className="btn btn-sm">
            Live Map
          </Link>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'mine' ? 'btn-primary' : ''}`}
            onClick={() => setTab('mine')}
          >
            My Submissions
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'upvoted' ? 'btn-primary' : ''}`}
            onClick={() => setTab('upvoted')}
          >
            Upvoted by Me
          </button>
        </div>
      </div>

      <section className="panel" style={{ padding: 0, overflow: 'hidden', marginBottom: 18 }}>
        <div className="integrity-bar" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          <div className="integrity-cell">
            <small>Reputation Score</small>
            <strong style={{ color: 'var(--status-resolved)' }}>{user.reputationScore}</strong>
            <span>+5 report · +2 duplicate merge</span>
          </div>
          <div className="integrity-cell">
            <small>Reports Submitted</small>
            <strong>{stats?.reportsSubmitted ?? '—'}</strong>
            <span>Geo-pinned issues</span>
          </div>
          <div className="integrity-cell">
            <small>Upvotes Given</small>
            <strong>{stats?.upvotesGiven ?? '—'}</strong>
            <span>Community prioritizations</span>
          </div>
          <div className="integrity-cell">
            <small>Duplicates Prevented</small>
            <strong style={{ color: 'var(--status-ack)' }}>{stats?.duplicatesPrevented ?? '—'}</strong>
            <span>On tickets you supported</span>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="panel"><p className="muted">Loading your tickets...</p></div>
      ) : issues.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
          <h3>No tickets found here yet</h3>
          <p className="muted">Submit a new issue or upvote an active issue on the live map.</p>
          <Link to="/" className="btn btn-primary btn-sm">Explore Live Map</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
          {issues.map((issue) => (
            <Link key={issue._id} to={`/issues/${issue._id}`} className="ticket-card">
              <div className="ticket-card-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="ticket-code">{issue.ticketCode}</span>
                  <StatusBadge status={issue.status} />
                  <SeverityBadge severity={issue.severity} />
                </div>
                <span className="fine mono">{formatRelativeTime(issue.createdAt)}</span>
              </div>
              <h4>{issue.title}</h4>
              <p className="fine">{formatCategory(issue.category)} · {issue.zone}</p>
              <div className="ticket-meta">
                <span className="mono">{formatCoords(issue.location?.coordinates)}</span>
                <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ThumbsUp size={12} /> {issue.upvoteCount} <ArrowUpRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
