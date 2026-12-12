import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ENGINES = [
  {
    id: 'geopin',
    name: 'GeoPin',
    symbol: '○',
    num: '/0.1',
    label: 'Map-first incident intake',
    description: 'Pin exact civic & campus hazards with GPS lock and before evidence photos.',
    overview:
      'Every report is bound to strict GeoJSON [longitude, latitude] coordinates, zone classification, and a mandatory before-evidence photo stored in Cloudinary.',
    specs: [
      { label: 'Index', value: 'MongoDB 2dsphere' },
      { label: 'Media', value: 'Multer + Cloudinary' },
      { label: 'Geocoding', value: 'Nominatim + Fallback' },
      { label: 'Ticket ID', value: 'CL-YYYY-XXXX' },
    ],
    ctaTo: '/report',
    ctaLabel: 'Pin New Issue ↗',
  },
  {
    id: 'radar',
    name: 'Radar50m',
    symbol: '◇',
    num: '/0.2',
    label: 'Spherical deduplication guard',
    description: 'Intercept duplicate tickets within 50 meters and merge them into priority upvotes.',
    overview:
      'Uses a MongoDB $geoNear aggregation pipeline in both live preview and server-side 409 conflict enforcement to eliminate duplicate WhatsApp-style complaints.',
    specs: [
      { label: 'Radius', value: '50m Spherical' },
      { label: 'API Guard', value: '409 NEARBY_DUPLICATE' },
      { label: 'Upvoting', value: 'Atomic $addToSet' },
      { label: 'Incentive', value: '+2 Rep / Merge' },
    ],
    ctaTo: '/report',
    ctaLabel: 'Test 50m Cluster ↗',
  },
  {
    id: 'ledger',
    name: 'Ledger',
    symbol: '≋',
    num: '/0.3',
    label: 'Priority queue & audit trail',
    description: 'Rank unresolved hazards by severity, upvote weight, and age with full traceability.',
    overview:
      'Combines dynamic severity scoring with an append-only statusHistory audit log recording every actor, timestamp, note, and attached proof image.',
    specs: [
      { label: 'Scoring', value: 'Severity + 2×Upvotes' },
      { label: 'Transitions', value: 'Strict State Machine' },
      { label: 'Audit Trail', value: 'Immutable statusHistory' },
      { label: 'Export', value: 'Filtered CSV' },
    ],
    ctaTo: '#live-ledger',
    ctaLabel: 'Jump to Live Feed ↗',
  },
  {
    id: 'proofgate',
    name: 'ProofGate',
    symbol: '⋈',
    num: '/0.4',
    label: 'Fail-closed resolution verification',
    description: 'Block ticket closure until physical after-repair photo proof is uploaded.',
    overview:
      'PATCH /api/issues/:id/status strictly rejects closing any ticket as resolved without an afterPhoto upload and detailed repair notes (min 10 characters).',
    specs: [
      { label: 'Enforcement', value: '400 Fail-Closed Rule' },
      { label: 'Comparison', value: 'Split Slider + Side-by-Side' },
      { label: 'Role Gate', value: 'Admin JWT RBAC' },
      { label: 'Reopen', value: 'Mandatory Note Audit' },
    ],
    ctaTo: '/admin',
    ctaLabel: 'Open Admin Triage ↗',
  },
  {
    id: 'medha',
    name: 'Medha',
    symbol: '✳',
    num: '/0.5',
    label: 'Operational telemetry & hotspots',
    description: 'Explain zone backlogs, 14-day repair velocity, and mean turnaround time.',
    overview:
      'Single-pass MongoDB $facet pipeline aggregates resolution MTTR, category distributions, hotspot zones, and prevented duplicate savings in real time.',
    specs: [
      { label: 'Pipeline', value: 'MongoDB $facet' },
      { label: 'Window', value: '14-Day Velocity' },
      { label: 'Hotspots', value: 'Ranked by Backlog' },
      { label: 'Charts', value: 'Recharts Telemetry' },
    ],
    ctaTo: '/analytics',
    ctaLabel: 'Open Telemetry ↗',
  },
];

const ZONES_MARQUEE = [
  { name: 'Hostel Block B', text: 'Cluster deduplication across electrical, streetlight & drainage reports.' },
  { name: 'North Campus', text: 'Academic buildings, lab power continuity & water pressure tracking.' },
  { name: 'Indiranagar 100ft Rd', text: 'High-traffic civic road potholes & municipal waste hotspots.' },
  { name: 'Main Gate', text: 'Perimeter access barriers, lighting & drinking water kiosks.' },
  { name: 'South Campus', text: 'Auditorium safety, shuttle turnaround & walkway illumination.' },
  { name: 'Hebbal Outer Ring', text: 'Stormwater culverts & pedestrian crosswalk maintenance.' },
];

export default function KalkiPlatformShowcase() {
  const { isAuthenticated, isAdmin } = useAuth();
  const isReporter = isAuthenticated && !isAdmin;
  const [selectedEngine, setSelectedEngine] = useState(null);

  function resolveCta(to) {
    if (to === '/report') return isReporter ? '/report' : isAdmin ? '/admin' : '/login';
    if (to === '/admin') return isAdmin ? '/admin' : '/login';
    return to;
  }

  return (
    <>
      <section className="kalki-platform-section" aria-label="Core CivicLedger engines">
        <div className="kalki-products-heading">
          <div>
            <h2>Core Engines</h2>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              Geo-pinned intake, 50m deduplication, priority ledger, and proof-of-resolution.
            </p>
          </div>
          <span className="mono">UNIFIED CIVIC VERIFICATION STACK</span>
        </div>

        <div className="kalki-product-list">
          {ENGINES.map((eng, idx) => (
            <button
              key={eng.id}
              type="button"
              className="kalki-product-row"
              onClick={() => setSelectedEngine(eng)}
              aria-label={`Explore ${eng.name}: ${eng.label}`}
            >
              <span className="kalki-product-description">{eng.description}</span>
              <span className="kalki-product-symbol" aria-hidden="true">{eng.symbol}</span>
              <span className="kalki-product-name">{eng.name}</span>
              <span className="kalki-product-number">{eng.num}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="kalki-solutions-section" aria-label="Tracked zone architectures">
        <div className="kalki-products-heading" style={{ padding: '0 var(--gutter)', borderBottom: 0, marginBottom: 24 }}>
          <div>
            <h2>Zone Coverage.<br />Decisive operational clarity.</h2>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              Active geospatial indexing across campus hostels, academic blocks, and civic corridors.
            </p>
          </div>
          <span className="mono">ACTIVE ZONES</span>
        </div>

        <div className="solution-marquee">
          <div className="solution-track">
            {[...ZONES_MARQUEE, ...ZONES_MARQUEE].map((z, i) => (
              <Link to="/analytics" key={`${z.name}-${i}`} className="solution-card">
                <h3>{z.name}</h3>
                <p>{z.text}</p>
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {selectedEngine && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="engine-modal-title">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <p className="eyebrow">CIVICLEDGER MODULE {selectedEngine.num} · {selectedEngine.label}</p>
                <h2 id="engine-modal-title">{selectedEngine.name}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedEngine(null)}
                aria-label="Close module details"
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>{selectedEngine.overview}</p>

            <div className="spec-strip">
              {selectedEngine.specs.map((s) => (
                <div key={s.label} className="spec-item">
                  <span className="spec-label">{s.label}</span>
                  <span className="spec-val mono">{s.value}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
              <button type="button" className="btn btn-sm" onClick={() => setSelectedEngine(null)}>
                Close
              </button>
              {selectedEngine.ctaTo.startsWith('#') ? (
                <a
                  href={selectedEngine.ctaTo}
                  className="btn btn-primary btn-sm"
                  onClick={() => setSelectedEngine(null)}
                >
                  {selectedEngine.ctaLabel}
                </a>
              ) : (
                <Link
                  to={resolveCta(selectedEngine.ctaTo)}
                  className="btn btn-primary btn-sm"
                  onClick={() => setSelectedEngine(null)}
                >
                  {selectedEngine.ctaTo === '/report' && !isReporter
                    ? isAdmin
                      ? 'Open Admin Triage ↗'
                      : 'Sign In to Report ↗'
                    : selectedEngine.ctaTo === '/admin' && !isAdmin
                      ? 'Admin Sign In ↗'
                      : selectedEngine.ctaLabel}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
