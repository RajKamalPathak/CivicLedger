import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getApiErrorMessage } from '../api/axios';
import { formatCategory } from '../utils/formatters';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/analytics/overview')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load telemetry analytics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="panel"><p className="muted">Aggregating MongoDB telemetry pipeline...</p></div>;
  }

  if (error || !data) {
    return <div className="panel" style={{ color: 'var(--status-open)' }}>{error || 'No telemetry data.'}</div>;
  }

  const { summary, byCategory, byZone, dailyTrend, topPriority } = data;
  const categoryChartData = byCategory.map((c) => ({
    ...c,
    label: formatCategory(c.category),
  }));

  return (
    <div>
      <div className="section-heading">
        <div>
          <p className="eyebrow">MONGODB $FACET AGGREGATION PIPELINE</p>
          <h2>Civic &amp; Campus Telemetry</h2>
        </div>
        <span className="mono fine">LIVE OPERATIONAL METRICS</span>
      </div>

      {/* Integrity Bar */}
      <section className="panel" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <div className="integrity-bar">
          <div className="integrity-cell">
            <small>Total Issues</small>
            <strong>{summary.total}</strong>
            <span>{summary.totalUpvotes} cumulative upvotes</span>
          </div>
          <div className="integrity-cell">
            <small>Open + Ack</small>
            <strong style={{ color: 'var(--status-open)' }}>{summary.open + summary.acknowledged}</strong>
            <span>{summary.open} open · {summary.acknowledged} ack</span>
          </div>
          <div className="integrity-cell">
            <small>In Progress</small>
            <strong style={{ color: 'var(--status-prog)' }}>{summary.in_progress}</strong>
            <span>Dispatched to field crew</span>
          </div>
          <div className="integrity-cell">
            <small>Duplicates Prevented</small>
            <strong style={{ color: 'var(--status-ack)' }}>{summary.totalDuplicatesPrevented}</strong>
            <span>Merged via 50m geo-radar</span>
          </div>
          <div className="integrity-cell">
            <small>Mean Resolution (MTTR)</small>
            <strong style={{ color: 'var(--status-resolved)' }}>{summary.avgResolutionHours}h</strong>
            <span>{summary.resolved} resolved w/ proof</span>
          </div>
        </div>
      </section>

      {/* Kalki-styled Recharts Grid */}
      <div className="charts-grid">
        <article className="chart-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <h3>14-Day Intake vs. Resolution Velocity</h3>
              <p className="fine" style={{ margin: 0 }}>Daily newly reported tickets vs. verified closures</p>
            </div>
            <div className="mono" style={{ fontSize: '0.68rem', display: 'flex', gap: 12 }}>
              <span style={{ color: '#38bdf8' }}>━ Reported</span>
              <span style={{ color: '#6acfa7' }}>━ Resolved</span>
            </div>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height={230} minWidth={0}>
              <AreaChart data={dailyTrend} margin={{ top: 10, right: 16, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="reportedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6acfa7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6acfa7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#222630" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#8793a5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#8793a5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#12141a', border: '1px solid #323a48', color: '#fff', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="reported"
                  name="Reported"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fill="url(#reportedGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#6acfa7"
                  strokeWidth={2}
                  fill="url(#resolvedGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <h3>Category Breakdown (Active vs. Resolved)</h3>
              <p className="fine" style={{ margin: 0 }}>Infrastructure distribution across campus &amp; civic zones</p>
            </div>
            <div className="mono" style={{ fontSize: '0.68rem', display: 'flex', gap: 12 }}>
              <span style={{ color: '#e4bb6e' }}>■ Active</span>
              <span style={{ color: '#6acfa7' }}>■ Resolved</span>
            </div>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height={230} minWidth={0}>
              <BarChart data={categoryChartData} margin={{ top: 10, right: 16, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="#222630" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8793a5', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={44}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#8793a5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#12141a', border: '1px solid #323a48', color: '#fff', fontSize: 12 }}
                />
                <Bar dataKey="active" name="Active" stackId="a" fill="#e4bb6e" isAnimationActive={false} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#6acfa7" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      {/* Hotspot Zones Table + Top Priority Unresolved */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
        <section className="panel">
          <p className="eyebrow">GEOSPATIAL HOTSPOT CLUSTERS</p>
          <h3 style={{ marginBottom: 14 }}>Zone Backlog &amp; Support</h3>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Active</th>
                  <th>Resolved</th>
                  <th>Upvotes</th>
                  <th>Dupes Merged</th>
                </tr>
              </thead>
              <tbody>
                {byZone.map((z) => (
                  <tr key={z.zone}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{z.zone}</td>
                    <td className="mono" style={{ color: z.activeCount > 0 ? 'var(--status-prog)' : 'var(--muted)' }}>
                      {z.activeCount}
                    </td>
                    <td className="mono" style={{ color: 'var(--status-resolved)' }}>{z.resolvedCount}</td>
                    <td className="mono">{z.totalUpvotes}</td>
                    <td className="mono">{z.duplicatesPrevented}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <p className="eyebrow">HIGHEST PRIORITY QUEUE</p>
          <h3 style={{ marginBottom: 14 }}>Top 5 Unresolved Tickets</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topPriority.map((item) => (
              <Link
                key={item._id}
                to={`/issues/${item._id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  background: 'var(--gray)',
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span className="ticket-code">{item.ticketCode}</span>
                    <StatusBadge status={item.status} />
                    <SeverityBadge severity={item.severity} />
                  </div>
                  <div style={{ fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </div>
                </div>
                <div className="mono" style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{item.upvoteCount} ▲</div>
                  <div className="fine">Score {Math.round(item.priorityScore)}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
