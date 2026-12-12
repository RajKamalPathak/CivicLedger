import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ShieldCheck, CheckCircle2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useIssues } from '../hooks/useIssues';
import { ALLOWED_TRANSITIONS, CATEGORIES, STATUSES, ZONES } from '../utils/constants';
import { formatCategory, formatRelativeTime } from '../utils/formatters';
import { exportIssuesToCsv } from '../utils/csvExport';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';
import ResolutionModal from '../components/ResolutionModal';

export default function AdminConsolePage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [resolvingIssue, setResolvingIssue] = useState(null);
  const [busyId, setBusyId] = useState('');

  const { issues, setIssues, loading, error } = useIssues({
    status: statusFilter,
    category: categoryFilter,
    zone: zoneFilter,
    sort: 'priority',
    limit: 100,
  });

  if (!isAdmin) {
    return (
      <div className="panel" style={{ borderColor: 'var(--status-open-border)' }}>
        <p className="eyebrow" style={{ color: 'var(--status-open)' }}>403 · ADMIN ROLE REQUIRED</p>
        <h3>Restricted Triage Console</h3>
        <p className="muted">Only maintenance administrators can triage tickets or upload proof-of-resolution closures.</p>
        <Link to="/" className="btn btn-sm">Return to Live Map</Link>
      </div>
    );
  }

  async function quickTransition(issue, targetStatus) {
    if (targetStatus === 'resolved') {
      setResolvingIssue(issue);
      return;
    }

    let note = `Admin triage updated status to ${targetStatus}`;
    if (targetStatus === 'open' || targetStatus === 'rejected') {
      const prompted = window.prompt(
        targetStatus === 'open'
          ? 'Enter reason for reopening ticket (min 5 chars):'
          : 'Enter rejection reason (optional):',
        note
      );
      if (prompted === null) return;
      note = prompted.trim() || note;
    }

    setBusyId(issue._id);
    try {
      const formData = new FormData();
      formData.append('status', targetStatus);
      formData.append('note', note);
      const { data } = await api.patch(`/issues/${issue._id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIssues((prev) => prev.map((it) => (it._id === issue._id ? data.issue : it)));
      showToast(`${issue.ticketCode} → ${targetStatus}`);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleResolveSubmit({ issueId, file, note }) {
    setBusyId(issueId);
    try {
      const formData = new FormData();
      formData.append('status', 'resolved');
      formData.append('note', note);
      formData.append('afterPhoto', file);

      const { data } = await api.patch(`/issues/${issueId}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIssues((prev) => prev.map((it) => (it._id === issueId ? data.issue : it)));
      setResolvingIssue(null);
      showToast(`${data.issue.ticketCode} resolved with verified photo proof.`);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div>
      <div className="section-heading">
        <div>
          <p className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> MAINTENANCE ADMIN TRIAGE CONSOLE
          </p>
          <h2>
            Prioritized Queue <span className="count-pill">{issues.length}</span>
          </h2>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          disabled={issues.length === 0}
          onClick={() => exportIssuesToCsv(issues, `civicledger-triage-${new Date().toISOString().slice(0, 10)}.csv`)}
        >
          <Download size={14} /> Export Filtered CSV
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 16 }}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter category">
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} aria-label="Filter zone">
          <option value="all">All Zones</option>
          {ZONES.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </select>
      </div>

      {error && <div className="panel" style={{ color: 'var(--status-open)', marginBottom: 16 }}>{error}</div>}

      <section className="panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Issue &amp; Zone</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Upvotes</th>
                <th>Age</th>
                <th>Workflow Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="muted">Loading triage queue...</td>
                </tr>
              ) : issues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">No tickets match the current triage filter.</td>
                </tr>
              ) : (
                issues.map((issue) => {
                  const allowed = ALLOWED_TRANSITIONS[issue.status] || [];
                  return (
                    <tr key={issue._id}>
                      <td className="mono">
                        <Link to={`/issues/${issue._id}`} style={{ textDecoration: 'underline', color: 'var(--text-primary)' }}>
                          {issue.ticketCode}
                        </Link>
                      </td>
                      <td style={{ maxWidth: 340 }}>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 500, marginBottom: 3 }}>
                          {issue.title}
                        </div>
                        <div className="fine">
                          {formatCategory(issue.category)} · {issue.zone}
                        </div>
                      </td>
                      <td><SeverityBadge severity={issue.severity} /></td>
                      <td><StatusBadge status={issue.status} /></td>
                      <td className="mono">
                        {issue.upvoteCount}
                        {issue.duplicateReportsCount > 0 && (
                          <span className="fine"> (+{issue.duplicateReportsCount} dupes)</span>
                        )}
                      </td>
                      <td className="mono fine">{formatRelativeTime(issue.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {allowed.map((nextStatus) => (
                            <button
                              key={nextStatus}
                              type="button"
                              className={`btn btn-sm ${
                                nextStatus === 'resolved'
                                  ? 'btn-success'
                                  : nextStatus === 'rejected'
                                    ? 'btn-danger'
                                    : ''
                              }`}
                              disabled={busyId === issue._id}
                              onClick={() => quickTransition(issue, nextStatus)}
                            >
                              {nextStatus === 'resolved' ? (
                                <>
                                  <CheckCircle2 size={12} /> Mark Resolved
                                </>
                              ) : nextStatus === 'acknowledged' ? (
                                'Acknowledge'
                              ) : nextStatus === 'in_progress' ? (
                                'In Progress'
                              ) : nextStatus === 'open' ? (
                                'Reopen'
                              ) : (
                                'Reject'
                              )}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ResolutionModal
        issue={resolvingIssue}
        onSubmit={handleResolveSubmit}
        onClose={() => setResolvingIssue(null)}
        submitting={Boolean(busyId)}
      />
    </div>
  );
}
