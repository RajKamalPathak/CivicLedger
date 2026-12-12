import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Map, List, Search, ThumbsUp, ArrowUpRight, Layers } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useIssues } from '../hooks/useIssues';
import { useDebounce } from '../hooks/useDebounce';
import { useGeolocation } from '../hooks/useGeolocation';
import { CATEGORIES, SEVERITIES, STATUSES, ZONES } from '../utils/constants';
import { formatCategory, formatCoords, formatRelativeTime } from '../utils/formatters';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';
import LeafletMap from '../components/LeafletMap';
import KalkiCinematicHero from '../components/KalkiCinematicHero';
import KalkiStoryCarousel from '../components/KalkiStoryCarousel';
import KalkiManifesto from '../components/KalkiManifesto';
import KalkiPlatformShowcase from '../components/KalkiPlatformShowcase';

export default function MapLedgerPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const isReporter = isAuthenticated && !isAdmin;
  const { showToast } = useToast();
  const { locate, locating, geoError } = useGeolocation();

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [centerTarget, setCenterTarget] = useState(null);
  const [upvotingId, setUpvotingId] = useState('');
  const [mobileView, setMobileView] = useState('map'); // 'map' | 'list'
  const [summary, setSummary] = useState(null);

  const { issues, setIssues, pagination, loading, error } = useIssues({
    status: statusFilter,
    category: categoryFilter,
    severity: severityFilter,
    zone: zoneFilter,
    sort: sortBy,
    search: debouncedSearch,
    limit: 60,
  });

  useEffect(() => {
    api
      .get('/analytics/overview')
      .then((res) => setSummary(res.data?.summary || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (geoError) showToast(geoError, 'warning');
  }, [geoError, showToast]);

  async function handleLocateMe() {
    const pos = await locate();
    setCenterTarget({ lat: pos.lat, lng: pos.lng, zoom: 16, ts: Date.now() });
  }

  function handleSelectFromList(issue) {
    setSelectedIssue(issue);
    const coords = issue.location?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      setCenterTarget({ lat: coords[1], lng: coords[0], zoom: 17, ts: Date.now() });
    }
  }

  async function handleUpvote(issueId, e) {
    if (e) e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to upvote issues.', 'warning');
      return;
    }
    setUpvotingId(issueId);
    try {
      const { data } = await api.post(`/issues/${issueId}/upvote`, {});
      setIssues((prev) => prev.map((it) => (it._id === issueId ? data.issue : it)));
      if (selectedIssue?._id === issueId) {
        setSelectedIssue(data.issue);
      }
      showToast(data.upvoted ? 'Upvote recorded.' : 'Upvote removed.');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpvotingId('');
    }
  }

  return (
    <div>
      {/* Guest Landing Experience: WebGL Cinematic Hero + Carousel + Scroll-Scrub Manifesto */}
      {!isAuthenticated ? (
        <>
          <KalkiCinematicHero />
          <div id="featured-showcase">
            <KalkiStoryCarousel summary={summary} />
          </div>
          <KalkiManifesto />
        </>
      ) : (
        <section className="panel" style={{ padding: 0, overflow: 'hidden', marginBottom: 18 }}>
          <div className="integrity-bar">
            <div className="integrity-cell">
              <small>Total Tracked</small>
              <strong>{summary ? summary.total : pagination.total}</strong>
              <span>Verified geo-pinned ledger</span>
            </div>
            <div className="integrity-cell">
              <small>Active Backlog</small>
              <strong style={{ color: 'var(--status-prog)' }}>
                {summary ? summary.open + summary.acknowledged + summary.in_progress : '—'}
              </strong>
              <span>Open · Ack · In Progress</span>
            </div>
            <div className="integrity-cell">
              <small>Resolved w/ Proof</small>
              <strong style={{ color: 'var(--status-resolved)' }}>{summary ? summary.resolved : '—'}</strong>
              <span>Before &amp; After verified</span>
            </div>
            <div className="integrity-cell">
              <small>Duplicates Prevented</small>
              <strong style={{ color: 'var(--status-ack)' }}>
                {summary ? summary.totalDuplicatesPrevented : '—'}
              </strong>
              <span>Merged via 50m radar</span>
            </div>
            <div className="integrity-cell">
              <small>Mean Resolution</small>
              <strong>{summary ? `${summary.avgResolutionHours}h` : '—'}</strong>
              <span>Average turnaround</span>
            </div>
          </div>
        </section>
      )}

      <div id="live-ledger" className="section-heading" style={{ marginTop: !isAuthenticated ? 32 : 8 }}>
        <div>
          <p className="eyebrow">LIVE GEOSPATIAL LEDGER</p>
          <h2>Active &amp; Verified Tickets <span className="count-pill">{pagination.total}</span></h2>
        </div>
        <span className="fine mono">OPENSTREETMAP · ZERO API KEY REQUIRED</span>
      </div>

      {/* Filters */}
      <div className="ledger-controls">
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: 13, color: 'var(--muted)', pointerEvents: 'none' }}
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search CL-2026-..., street, or title"
            style={{ paddingLeft: 34 }}
            aria-label="Search issues"
          />
        </div>

        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category">
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} aria-label="Filter by severity">
          <option value="all">All Severities</option>
          {SEVERITIES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} aria-label="Filter by zone">
          <option value="all">All Zones</option>
          {ZONES.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort issues">
          <option value="priority">Sort: Priority Score</option>
          <option value="upvotes">Sort: Most Upvoted</option>
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
        </select>

        {isReporter ? (
          <Link to="/report" className="btn btn-primary">
            + Pin New Issue
          </Link>
        ) : isAdmin ? (
          <Link to="/admin" className="btn btn-primary">
            Open Triage Queue
          </Link>
        ) : (
          <Link to="/login" className="btn btn-primary">
            Sign In to Report
          </Link>
        )}
      </div>

      {/* Status Chips */}
      <div className="status-chips">
        <button
          type="button"
          className={`chip-btn ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          All ({pagination.total})
        </button>
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            className={`chip-btn ${statusFilter === s.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Mobile Map / List Switcher */}
      <div className="mobile-tabs">
        <button
          type="button"
          className={`btn btn-sm ${mobileView === 'map' ? 'btn-primary' : ''}`}
          onClick={() => setMobileView('map')}
        >
          <Map size={14} /> Map View
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mobileView === 'list' ? 'btn-primary' : ''}`}
          onClick={() => setMobileView('list')}
        >
          <List size={14} /> Ledger Feed ({issues.length})
        </button>
      </div>

      {error && (
        <div className="panel" style={{ borderColor: 'var(--status-open-border)', color: 'var(--status-open)', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Split Map + Feed */}
      <div className="ledger-split">
        <div className={mobileView === 'list' ? 'mobile-hidden' : ''}>
          <LeafletMap
            issues={issues}
            selectedIssue={selectedIssue}
            onSelectIssue={setSelectedIssue}
            onUpvote={handleUpvote}
            upvotingId={upvotingId}
            centerTarget={centerTarget}
            onLocateMe={handleLocateMe}
            locating={locating}
          />
        </div>

        <div className={`ticket-feed ${mobileView === 'map' ? 'mobile-hidden' : ''}`}>
          {loading ? (
            <div className="panel">
              <p className="muted">Loading geospatial ledger...</p>
            </div>
          ) : issues.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
              <Layers size={28} style={{ color: 'var(--muted)', marginBottom: 10 }} />
              <h3>No tickets match your filters</h3>
              <p className="muted">Try clearing a zone or status filter, or report a new issue.</p>
            </div>
          ) : (
            issues.map((issue) => {
              const isSelected = selectedIssue?._id === issue._id;
              return (
                <article
                  key={issue._id}
                  className={`ticket-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelectFromList(issue)}
                >
                  <div className="ticket-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="ticket-code">{issue.ticketCode}</span>
                      <StatusBadge status={issue.status} />
                      <SeverityBadge severity={issue.severity} />
                    </div>
                    <span className="fine mono">{formatRelativeTime(issue.createdAt)}</span>
                  </div>

                  <h4>{issue.title}</h4>
                  <p className="fine" style={{ margin: '0 0 8px' }}>
                    {formatCategory(issue.category)} · {issue.zone} · {issue.addressLabel}
                  </p>

                  <div className="ticket-meta">
                    <span className="mono" style={{ fontSize: '0.72rem' }}>
                      {formatCoords(issue.location?.coordinates)}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={upvotingId === issue._id}
                        onClick={(e) => handleUpvote(issue._id, e)}
                      >
                        <ThumbsUp size={12} />
                        <span className="mono">{issue.upvoteCount}</span>
                      </button>
                      <Link
                        to={`/issues/${issue._id}`}
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Ledger <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Guest Landing Showcase: Core Engines + Zone Marquee + CTA Tiles + Editorial Footer */}
      {!isAuthenticated && <KalkiPlatformShowcase />}
    </div>
  );
}
