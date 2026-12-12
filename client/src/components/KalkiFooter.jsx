import { Link } from 'react-router-dom';

export default function KalkiFooter({ onOpenEngine, onOpenCatalog, onOpenInfo }) {
  return (
    <>
      {/* Dual CTA Tiles (Kalki/public/index.html) */}
      <section className="cta-section" aria-label="CivicLedger actions">
        <button type="button" className="cta-tile" onClick={onOpenCatalog}>
          <div>
            <span className="cta-label">EXPLORE ALL ENGINES</span>
            <span>Platform Catalog</span>
          </div>
          <span aria-hidden="true">↗</span>
        </button>
        <Link className="cta-tile dark" to="/login">
          <div>
            <span className="cta-label">LIVE PLATFORM</span>
            <span>Launch Role Console</span>
          </div>
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      {/* 5-Column Editorial Footer */}
      <footer className="kalki-footer" id="footer">
        <div className="footer-identity">
          <a className="kalki-brand footer-brand" href="#top" aria-label="CivicLedger top">
            <img src="/civic-eye.svg" alt="" width="40" height="24" />
            <span>CivicLedger</span>
          </a>
          <p>
            Pin Every Hazard.
            <br />
            Verify Every Fix.
          </p>
          <p className="copyright">
            © 2026 CivicLedger · Geo-Verified Issue Ledger
            <br />
            Map-first civic &amp; campus maintenance tracking.
          </p>
          <button
            type="button"
            className="text-link"
            onClick={() => onOpenInfo('policy')}
          >
            Proof &amp; Deduplication Policy ↗
          </button>
          <div className="footer-meta">
            <span>CIVIC &amp; CAMPUS</span>
            <span>VERIFIED BY DESIGN</span>
          </div>
        </div>

        <div className="footer-column">
          <h3>CORE ENGINES</h3>
          <button type="button" onClick={() => onOpenEngine('geopin')}>GeoPin</button>
          <button type="button" onClick={() => onOpenEngine('radar')}>Radar50m</button>
          <button type="button" onClick={() => onOpenEngine('ledger')}>Ledger</button>
          <button type="button" onClick={() => onOpenEngine('proofgate')}>ProofGate</button>
          <button type="button" onClick={() => onOpenEngine('medha')}>Medha</button>
          <button type="button" onClick={onOpenCatalog}>All capabilities</button>
        </div>

        <div className="footer-column">
          <h3>TRACKED ZONES</h3>
          <a href="#live-ledger">Hostel Block B</a>
          <a href="#live-ledger">North Campus</a>
          <a href="#live-ledger">Indiranagar 100ft Rd</a>
          <a href="#live-ledger">Main Gate</a>
          <a href="#live-ledger">South Campus</a>
          <a href="#live-ledger">Hebbal Outer Ring</a>
        </div>

        <div className="footer-column">
          <h3>PLATFORM</h3>
          <a href="#live-ledger">Live Map Ledger</a>
          <Link to="/analytics">Telemetry</Link>
          <Link to="/login">Reporter Portal</Link>
          <Link to="/login">Admin Triage Console</Link>
          <Link to="/register">Create Reporter Account</Link>
        </div>

        <div className="footer-column">
          <h3>RESOURCES</h3>
          <button type="button" onClick={() => onOpenInfo('dedupe')}>
            50m Proximity Guard ↗
          </button>
          <button type="button" onClick={() => onOpenInfo('proof')}>
            Proof-of-Resolution ↗
          </button>
          <button type="button" onClick={() => onOpenInfo('architecture')}>
            System Architecture ↗
          </button>
          <button type="button" onClick={() => onOpenInfo('about')}>
            About CivicLedger
          </button>
        </div>
      </footer>
    </>
  );
}
