import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SLIDES = [
  {
    id: 'geopin',
    tab: 'GeoPin',
    eyebrow: 'MAP-FIRST INCIDENT INTAKE',
    headline: 'Pin Every Hazard. Replace Chat Chaos.',
    actionLabel: 'Open Map Ledger',
    actionTo: '#live-ledger',
    themeBg: 'radial-gradient(circle at 75% 35%, rgba(100, 181, 246, 0.14), transparent 55%), #181a1f',
    leftMetaTitle: 'THE GEO-PINNED INTAKE LAYER FOR CIVIC & CAMPUS ASSETS.',
    builtOn: ['MONGODB 2DSPHERE', 'LEAFLET DARK ENGINE', 'NOMINATIM GEOCODING'],
    descTitle: 'GEOPIN →',
    descText: 'CAPTURES EXACT [LNG, LAT] COORDINATES, ZONE TAGS AND BEFORE EVIDENCE PHOTOS AT THE SOURCE.',
    wordLeft: 'Geo',
    wordRight: 'Pin',
    graphic: 'waves',
  },
  {
    id: 'radar50',
    tab: 'Radar 50m',
    eyebrow: 'MONGODB $GEONEAR PROXIMITY GUARD',
    headline: 'Detect Nearby Tickets. Merge Before Submitting.',
    actionLabel: 'Test 50m Radar',
    actionTo: '/report',
    themeBg: 'radial-gradient(circle at 70% 35%, rgba(16, 185, 129, 0.16), transparent 55%), #0c2620',
    leftMetaTitle: 'AUTOMATED 50-METER SPHERICAL DEDUPLICATION ENGINE.',
    builtOn: ['AGGREGATION $GEONEAR', 'ATOMIC $ADDTOSET', 'REPUTATION +2 BONUS'],
    descTitle: 'RADAR 50M →',
    descText: 'INTERCEPTS DUPLICATE REPORTS WITHIN 50 METERS AND CONVERTS THEM INTO PRIORITY UPVOTES.',
    wordLeft: 'Radar',
    wordRight: '50m',
    graphic: 'radar',
  },
  {
    id: 'ledger',
    tab: 'Ledger',
    eyebrow: 'PRIORITY QUEUE & IMMUTABLE AUDIT TRAIL',
    headline: 'Rank By Urgency. Trace Every State Change.',
    actionLabel: 'Explore Live Feed',
    actionTo: '#live-ledger',
    themeBg: 'radial-gradient(circle at 75% 40%, rgba(144, 202, 249, 0.15), transparent 55%), #111824',
    leftMetaTitle: 'DETERMINISTIC PRIORITY SCORING ACROSS EVERY CAMPUS ZONE.',
    builtOn: ['SEVERITY WEIGHTING', 'UPVOTE MULTIPLIER', 'STATUS AUDIT LOGS'],
    descTitle: 'LEDGER →',
    descText: 'RANKS ACTIVE HAZARDS BY SEVERITY, COMMUNITY UPVOTES AND AGE WITH FULL ACTOR HISTORY.',
    wordLeft: 'Ledger',
    wordRight: 'Core',
    graphic: 'bars',
  },
  {
    id: 'proof',
    tab: 'ProofGate',
    eyebrow: 'MANDATORY BEFORE / AFTER VERIFICATION',
    headline: 'No Photo, No Closure. Verify Every Repair.',
    actionLabel: 'Inspect Resolved Proof',
    actionTo: '/analytics',
    themeBg: 'radial-gradient(circle at 72% 35%, rgba(52, 211, 153, 0.16), transparent 55%), #131c1a',
    leftMetaTitle: 'FAIL-CLOSED RESOLUTION WORKFLOW FOR MAINTENANCE ADMINS.',
    builtOn: ['MULTER MEMORY STREAM', 'CLOUDINARY CDN', 'SPLIT-SLIDER INSPECTOR'],
    descTitle: 'PROOFGATE →',
    descText: 'BLOCKS TICKET CLOSURE AT THE API LEVEL UNTIL AN AFTER PHOTO AND REPAIR NOTES ARE ATTACHED.',
    wordLeft: 'Proof',
    wordRight: 'Gate',
    graphic: 'shield',
  },
  {
    id: 'telemetry',
    tab: 'Telemetry',
    eyebrow: 'MONGODB $FACET OPERATIONAL ANALYTICS',
    headline: 'Spot Hotspots Early. Track Mean Repair Time.',
    actionLabel: 'View Telemetry',
    actionTo: '/analytics',
    themeBg: 'radial-gradient(circle at 72% 35%, rgba(245, 158, 11, 0.14), transparent 55%), #19181d',
    leftMetaTitle: 'SINGLE-PIPELINE $FACET METRICS FOR CAMPUS INFRASTRUCTURE.',
    builtOn: ['14-DAY VELOCITY', 'ZONE HOTSPOT RANK', 'MTTR SLA TRACKER'],
    descTitle: 'TELEMETRY →',
    descText: 'SURFACES RECURRING INFRASTRUCTURE BOTTLENECKS AND DUPLICATE SUPPRESSION SAVINGS LIVE.',
    wordLeft: 'Medha',
    wordRight: 'Mesh',
    graphic: 'mesh',
  },
];

const SLIDE_DURATION_MS = 6500;

function SlideGraphic({ kind }) {
  if (kind === 'radar') {
    return (
      <svg className="slide-svg" viewBox="0 0 420 180" fill="none" aria-hidden="true">
        <circle cx="305" cy="90" r="68" stroke="rgba(255,255,255,0.16)" strokeDasharray="4 4" />
        <circle cx="305" cy="90" r="44" stroke="rgba(110,231,183,0.35)" />
        <circle cx="305" cy="90" r="18" stroke="rgba(255,255,255,0.45)" />
        <line x1="225" y1="90" x2="385" y2="90" stroke="rgba(255,255,255,0.12)" />
        <line x1="305" y1="12" x2="305" y2="168" stroke="rgba(255,255,255,0.12)" />
        <g className="radar-sweep-arm" style={{ transformOrigin: '305px 90px' }}>
          <line x1="305" y1="90" x2="355" y2="42" stroke="#6ee7b7" strokeWidth="2" />
        </g>
        <circle cx="322" cy="72" r="4" fill="#fbbf24" />
        <circle cx="290" cy="108" r="3.5" fill="#90caf9" />
        <text x="150" y="56" fill="rgba(255,255,255,0.75)" fontSize="11">50m GeoNear Sweep</text>
        <line x1="150" y1="68" x2="225" y2="68" stroke="rgba(255,255,255,0.22)" />
        <text x="150" y="96" fill="rgba(255,255,255,0.75)" fontSize="11">Duplicate Merge</text>
        <line x1="150" y1="108" x2="225" y2="108" stroke="rgba(255,255,255,0.22)" />
        <text x="150" y="136" fill="rgba(255,255,255,0.75)" fontSize="11">409 API Guard</text>
      </svg>
    );
  }

  return (
    <svg className="slide-svg" viewBox="0 0 420 180" fill="none" aria-hidden="true">
      <rect x="245" y="18" width="38" height="38" rx="4" stroke="rgba(255,255,255,0.45)" />
      <rect x="253" y="26" width="22" height="22" rx="2" stroke="#90caf9" />
      <line x1="295" y1="26" x2="335" y2="26" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
      <line x1="295" y1="36" x2="325" y2="36" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
      <line x1="295" y1="46" x2="340" y2="46" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
      <polyline
        className="pulse-wave-line"
        points="240,95 270,95 282,78 294,110 308,84 322,95 360,95 375,70 390,104 405,95"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="1.6"
      />
      <line x1="240" y1="130" x2="405" y2="130" stroke="rgba(255,255,255,0.2)" strokeDasharray="24 8 12 6" />
      <line x1="240" y1="145" x2="395" y2="145" stroke="rgba(144,202,249,0.4)" strokeDasharray="40 10 18 8" />
      <text x="145" y="54" fill="rgba(255,255,255,0.8)" fontSize="11">Live geo-sensing</text>
      <line x1="145" y1="68" x2="220" y2="68" stroke="rgba(255,255,255,0.24)" />
      <text x="145" y="96" fill="rgba(255,255,255,0.8)" fontSize="11">50m dedupe gate</text>
      <line x1="145" y1="110" x2="220" y2="110" stroke="rgba(255,255,255,0.24)" />
      <text x="145" y="138" fill="rgba(255,255,255,0.8)" fontSize="11">Proof verification</text>
    </svg>
  );
}

export default function KalkiStoryCarousel({ summary }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const isReporter = isAuthenticated && !isAdmin;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const trackRef = useRef(null);

  const isAutoPaused = paused || hovered;

  useEffect(() => {
    if (isAutoPaused) return undefined;
    const timer = setTimeout(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [active, isAutoPaused]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const target = track.children[active];
    if (target) {
      track.scrollTo({
        left: target.offsetLeft - 16,
        behavior: 'smooth',
      });
    }
  }, [active]);

  function prevSlide() {
    setActive((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }

  function nextSlide() {
    setActive((prev) => (prev + 1) % SLIDES.length);
  }

  function handleActionClick(to, e) {
    if (to.startsWith('#')) {
      e.preventDefault();
      const el = document.querySelector(to);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <section
      className={`kalki-featured ${isAutoPaused ? 'is-paused' : ''}`}
      aria-label="CivicLedger architectural showcase"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Pill Tabs Toolbar (Matching Prana | Kavach | Nadi | Setu | Medha + SEE ALL) */}
      <div className="kalki-feature-toolbar">
        <div className="kalki-feature-tabs" role="tablist" aria-label="CivicLedger modules">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={active === idx}
              className={`kalki-pill-tab ${active === idx ? 'is-animating' : ''}`}
              onClick={() => setActive(idx)}
            >
              <span className="tab-label">{slide.tab}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="small-outline"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
          >
            {paused ? '▶ RESUME' : 'Ⅱ PAUSE'}
          </button>
          {isReporter && (
            <Link to="/report" className="small-outline">
              + REPORT ISSUE
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className="small-outline">
              ADMIN TRIAGE
            </Link>
          )}
          <Link to="/analytics" className="small-outline">
            TELEMETRY
          </Link>
        </div>
      </div>

      {/* Horizontal Story Track with Prev/Next Circular Arrows */}
      <div className="featured-carousel-wrapper">
        <button
          type="button"
          className="carousel-arrow carousel-arrow--prev"
          onClick={prevSlide}
          aria-label="Previous feature slide"
        >
          ←
        </button>

        <div className="story-track" ref={trackRef}>
          {SLIDES.map((slide, idx) => (
            <article
              key={slide.id}
              className={`story-slide ${active === idx ? 'is-active' : ''}`}
              style={{ background: slide.themeBg }}
              onClick={() => setActive(idx)}
            >
              <div className="story-top-row">
                <div className="story-copy">
                  <span className="story-eyebrow">{slide.eyebrow}</span>
                  <h2 className="story-headline">
                    {(() => {
                      const resolvedTarget =
                        slide.actionTo === '/report'
                          ? isReporter
                            ? '/report'
                            : isAdmin
                              ? '/admin'
                              : '/login'
                          : slide.actionTo;
                      return resolvedTarget.startsWith('#') ? (
                        <a
                          href={resolvedTarget}
                          className="story-headline-link"
                          onClick={(e) => handleActionClick(resolvedTarget, e)}
                        >
                          {slide.headline}
                          <span className="story-arrow" aria-hidden="true"> ↗</span>
                        </a>
                      ) : (
                        <Link to={resolvedTarget} className="story-headline-link">
                          {slide.headline}
                          <span className="story-arrow" aria-hidden="true"> ↗</span>
                        </Link>
                      );
                    })()}
                  </h2>
                </div>

                <SlideGraphic kind={slide.graphic} />
              </div>

              <div className="story-meta-strip">
                <div>{slide.leftMetaTitle}</div>
                <div className="story-built-on">
                  <span>BUILT ON:</span>
                  <div>
                    {slide.builtOn.map((item) => (
                      <div key={item}>→ {item}</div>
                    ))}
                  </div>
                </div>
                <div>
                  <span style={{ color: '#90caf9' }}>{slide.descTitle}</span> {slide.descText}
                </div>
              </div>

              <div className="story-display-row">
                <div className="story-big-word">
                  <span>{slide.wordLeft}</span>
                  <span className="story-star" aria-hidden="true">✳</span>
                  <span>{slide.wordRight}</span>
                </div>

                {summary && (
                  <div className="story-live-counters">
                    <div>
                      <small>TRACKED</small>
                      <strong className="mono">{summary.total}</strong>
                    </div>
                    <div>
                      <small>RESOLVED</small>
                      <strong className="mono" style={{ color: '#6ee7b7' }}>{summary.resolved}</strong>
                    </div>
                    <div>
                      <small>DUPES SAVED</small>
                      <strong className="mono" style={{ color: '#90caf9' }}>{summary.totalDuplicatesPrevented}</strong>
                    </div>
                    <div>
                      <small>MTTR</small>
                      <strong className="mono">{summary.avgResolutionHours}h</strong>
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>

        <button
          type="button"
          className="carousel-arrow carousel-arrow--next"
          onClick={nextSlide}
          aria-label="Next feature slide"
        >
          →
        </button>
      </div>

      <div className="story-controls mono" aria-live="polite">
        0{active + 1} / 0{SLIDES.length}
      </div>
    </section>
  );
}
