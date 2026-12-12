import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import KalkiFooter from './KalkiFooter';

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
    capabilities: [
      { title: 'Browser GPS + Pin Dragging', desc: 'Locks exact [lng, lat] coordinates with OpenStreetMap reverse geocoding.' },
      { title: 'Mandatory Before Photo', desc: 'Streams JPEG/PNG/WebP evidence directly to Cloudinary via Multer memoryStorage.' },
      { title: 'Auto Ticket Coding', desc: 'Assigns sequential verifiable CL-YYYY-XXXX ledger identifiers.' },
      { title: 'Zone Classification', desc: 'Tags tickets to campus hostels, gates, or city corridors.' },
    ],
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
    capabilities: [
      { title: 'Live 50m $geoNear Sweep', desc: 'Draws a translucent 50m circle and scans active issues as you move the pin.' },
      { title: '409 Server-Side Guard', desc: 'Rejects unconfirmed duplicates at POST /api/issues unless explicitly overridden.' },
      { title: 'Atomic Merge Upvotes', desc: 'Merges duplicate intent via $addToSet and increments duplicateReportsCount.' },
      { title: 'Reporter Reputation', desc: 'Awards +2 reputation points whenever a reporter merges a duplicate.' },
    ],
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
    capabilities: [
      { title: 'Priority Aggregation', desc: 'Scores unresolved tickets by severity weight, upvoteCount × 2, and age.' },
      { title: 'Immutable Audit Trail', desc: 'Logs every state transition with actor identity, timestamp, and proof link.' },
      { title: 'Viewport & Zone Filters', desc: 'Supports text search, category, severity, zone, and geospatial queries.' },
      { title: 'Filtered CSV Export', desc: 'Admins can export triaged views to CSV in one click.' },
    ],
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
    capabilities: [
      { title: 'Mandatory After Photo', desc: 'API returns 400 Bad Request if an admin attempts to resolve without photo proof.' },
      { title: 'Before / After Slider', desc: 'Interactive split-screen drag inspector & side-by-side comparison on resolved tickets.' },
      { title: 'Admin RBAC Gate', desc: 'JWT-protected role guard isolates triage and closure transitions to verified admins.' },
      { title: 'Reopen Audit Rule', desc: 'Reopening any closed or rejected ticket requires an explicit explanatory note.' },
    ],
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
    capabilities: [
      { title: 'Single-Pass $facet', desc: 'Computes summary, byCategory, byZone, dailyTrend, and topPriority in one query.' },
      { title: '14-Day Velocity Charts', desc: 'Visualizes daily reported vs. resolved repair throughput.' },
      { title: 'Hotspot Ranking', desc: 'Identifies campus blocks and roads with highest unresolved backlogs.' },
      { title: 'MTTR SLA Counter', desc: 'Measures average resolution hours across all photo-verified closures.' },
    ],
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

const INFO_MODALS = {
  policy: {
    eyebrow: 'CIVICLEDGER / GOVERNANCE',
    title: 'Proof & Deduplication Policy',
    body: 'Every submitted ticket is geo-indexed with a 2dsphere point and checked against active issues within 50 meters. Admins cannot mark any ticket resolved without attaching physical after-repair photo proof and resolution notes.',
  },
  dedupe: {
    eyebrow: 'RADAR50M / $GEONEAR',
    title: '50-Meter Proximity Guard',
    body: 'Both the live reporting UI and POST /api/issues run a spherical $geoNear aggregation within 50 meters of open, acknowledged, or in-progress tickets, preventing duplicate complaints from flooding maintenance queues.',
  },
  proof: {
    eyebrow: 'PROOFGATE / VERIFICATION',
    title: 'Mandatory Proof-of-Resolution',
    body: 'PATCH /api/issues/:id/status enforces a strict state machine and rejects status=resolved with HTTP 400 unless an afterPhoto file and >= 10 character resolution note are provided.',
  },
  architecture: {
    eyebrow: 'SYSTEM ARCHITECTURE',
    title: 'MERN + Geospatial Pipeline',
    body: 'React + Vite frontend (Vercel) paired with Express + Mongoose (Render), MongoDB Atlas 2dsphere + $facet aggregations, and Multer memoryStorage streaming directly to Cloudinary.',
  },
  about: {
    eyebrow: 'ABOUT CIVICLEDGER',
    title: 'Replace Chat Chaos with Clarity',
    body: 'Built to replace untracked WhatsApp groups and spreadsheets with a map-first, verifiable civic & campus infrastructure ledger.',
  },
};

export default function KalkiPlatformShowcase() {
  const { isAuthenticated, isAdmin } = useAuth();
  const isReporter = isAuthenticated && !isAdmin;

  const sectionRef = useRef(null);
  const [selectedEngine, setSelectedEngine] = useState(null);
  const [showCatalog, setShowCatalog] = useState(false);
  const [infoKey, setInfoKey] = useState(null);
  const [scrambledTitle, setScrambledTitle] = useState('');

  // Per-element IntersectionObserver matching Kalki/public/motion.js
  // Each row & heading reveals individually as you scroll past it into view
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;
    const targets = root.querySelectorAll('.scroll-reveal');

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Kalki scrambleText effect when opening an engine modal
  useEffect(() => {
    if (!selectedEngine) return undefined;
    const finalText = selectedEngine.name;
    const glyphs = '0123456789ABCDEF_#$@&%<>[]/*';
    const totalFrames = 16;
    let frame = 0;

    const timer = setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / totalFrames) * finalText.length);
      let out = '';
      for (let i = 0; i < finalText.length; i += 1) {
        out += i < revealed ? finalText[i] : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      setScrambledTitle(out);
      if (frame >= totalFrames) {
        clearInterval(timer);
        setScrambledTitle(finalText);
      }
    }, 26);

    return () => clearInterval(timer);
  }, [selectedEngine]);

  function resolveCta(to) {
    if (to === '/report') return isReporter ? '/report' : isAdmin ? '/admin' : '/login';
    if (to === '/admin') return isAdmin ? '/admin' : '/login';
    return to;
  }

  function openEngineById(id) {
    const found = ENGINES.find((e) => e.id === id);
    if (found) {
      setShowCatalog(false);
      setInfoKey(null);
      setSelectedEngine(found);
    }
  }

  return (
    <div ref={sectionRef}>
      <section className="kalki-platform-section" aria-label="Core CivicLedger engines">
        <div className="kalki-products-heading scroll-reveal">
          <div>
            <h2>Core Engines</h2>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              Geo-pinned intake, 50m deduplication, priority ledger, and proof-of-resolution.
            </p>
          </div>
          <span className="mono">UNIFIED CIVIC VERIFICATION STACK</span>
        </div>

        <div className="kalki-product-list">
          {ENGINES.map((eng) => (
            <button
              key={eng.id}
              type="button"
              className="kalki-product-row scroll-reveal"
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

        <button
          type="button"
          className="all-capabilities scroll-reveal"
          onClick={() => setShowCatalog(true)}
        >
          Explore all 5 platform modules <span>↗</span>
        </button>
      </section>

      <section className="kalki-solutions-section" aria-label="Tracked zone architectures">
        <div className="kalki-products-heading scroll-reveal" style={{ padding: '0 var(--gutter)', borderBottom: 0, marginBottom: 24 }}>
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

      <KalkiFooter
        onOpenEngine={openEngineById}
        onOpenCatalog={() => setShowCatalog(true)}
        onOpenInfo={(key) => setInfoKey(key)}
      />

      {/* Engine Detail Modal with Kalki Scramble Title & Capability Grid */}
      {selectedEngine && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="engine-modal-title">
          <div className="modal-card modal-wide">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <p className="eyebrow">CIVICLEDGER MODULE {selectedEngine.num} · {selectedEngine.label}</p>
                <h2 id="engine-modal-title" style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)', letterSpacing: '-0.04em' }}>
                  {scrambledTitle || selectedEngine.name}
                </h2>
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

            <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', marginBottom: 20 }}>
              {selectedEngine.overview}
            </p>

            <div className="capability-grid">
              {selectedEngine.capabilities.map((cap) => (
                <div key={cap.title} className="capability-card">
                  <h4>
                    <span className="cap-icon">{selectedEngine.symbol}</span> {cap.title}
                  </h4>
                  <p>{cap.desc}</p>
                </div>
              ))}
            </div>

            <div className="spec-strip" style={{ marginTop: 18 }}>
              {selectedEngine.specs.map((s) => (
                <div key={s.label} className="spec-item">
                  <span className="spec-label">{s.label}</span>
                  <span className="spec-val mono">{s.value}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setSelectedEngine(null);
                  setShowCatalog(true);
                }}
              >
                All 5 Modules
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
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
        </div>
      )}

      {/* 5-Module Platform Catalog Modal */}
      {showCatalog && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="catalog-modal-title">
          <div className="modal-card modal-wide">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <p className="eyebrow">THE CIVICLEDGER PLATFORM</p>
                <h2 id="catalog-modal-title">Every hazard. One verifiable ledger.</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowCatalog(false)}
                aria-label="Close catalog"
              >
                <X size={18} />
              </button>
            </div>
            <div className="catalog-grid">
              {ENGINES.map((eng) => (
                <button
                  key={eng.id}
                  type="button"
                  className="catalog-item"
                  onClick={() => openEngineById(eng.id)}
                >
                  <div>
                    <h3>{eng.name}</h3>
                    <p>{eng.label}</p>
                  </div>
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Governance / Architecture Info Modal */}
      {infoKey && INFO_MODALS[infoKey] && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="info-modal-title">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <p className="eyebrow">{INFO_MODALS[infoKey].eyebrow}</p>
                <h2 id="info-modal-title">{INFO_MODALS[infoKey].title}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setInfoKey(null)}
                aria-label="Close info dialog"
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
              {INFO_MODALS[infoKey].body}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setInfoKey(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
