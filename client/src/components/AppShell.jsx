import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Search, Menu, X, LogOut, LogIn, ShieldCheck, PlusCircle, BookmarkCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { subscribeColdStart } from '../api/axios';

export default function AppShell() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const isReporter = isAuthenticated && !isAdmin;
  const [coldStart, setColdStart] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isHomeHero = location.pathname === '/';

  useEffect(() => subscribeColdStart(setColdStart), []);

  useEffect(() => {
    if (!isHomeHero) {
      setScrolledPastHero(true);
      return undefined;
    }
    function onScroll() {
      setScrolledPastHero(window.scrollY > Math.max(260, window.innerHeight * 0.55));
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHomeHero]);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/login');
  }

  function handleSearchShortcut() {
    navigate('/');
    setTimeout(() => {
      const searchEl = document.querySelector('input[type="search"]');
      if (searchEl) searchEl.focus();
    }, 80);
  }

  return (
    <div className="kalki-shell">
      {showAnnouncement && (
        <div className="announcement">
          <NavLink to="/analytics" className="announcement-link">
            CivicLedger · Geo-Verified Issue Ledger. <span>Explore live telemetry &amp; 50m dedupe ↗</span>
          </NavLink>
          <button
            type="button"
            className="announcement-close"
            aria-label="Dismiss announcement"
            onClick={() => setShowAnnouncement(false)}
          >
            ×
          </button>
        </div>
      )}

      {/* Kalki Rounded Floating Glass Header */}
      <div className={`kalki-header-wrap ${isHomeHero && !scrolledPastHero ? 'on-hero-wrap' : ''}`}>
        <header className={`kalki-header ${isHomeHero && !scrolledPastHero ? 'on-hero' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <NavLink to="/" className="kalki-brand" onClick={() => setMenuOpen(false)}>
              <img src="/civic-eye.svg" alt="" width="40" height="24" />
              <span>CivicLedger</span>
            </NavLink>
            <span className="kalki-brand-status">
              <span className={`live-dot-green ${coldStart ? 'waking' : ''}`} />
              {coldStart ? 'WAKING RENDER API' : '2DSPHERE LIVE'}
            </span>
          </div>

          <div className="kalki-header-actions">
            {isAdmin ? (
              <NavLink to="/admin" className="start-button">
                Admin Triage
              </NavLink>
            ) : isReporter ? (
              <NavLink to="/report" className="start-button">
                + Report Issue
              </NavLink>
            ) : (
              <NavLink to="/login" className="start-button">
                Sign In
              </NavLink>
            )}

            <div className="nav-buttons">
              <button
                type="button"
                className="square-button"
                aria-label="Search issue ledger"
                onClick={handleSearchShortcut}
                title="Jump to ledger search"
              >
                <Search size={17} />
              </button>
              <button
                type="button"
                className="square-button"
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </header>

        {menuOpen && (
          <div className="menu-popover" role="dialog" aria-label="Account and workspace menu">
            <div style={{ borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}>
                {isAuthenticated ? `${user.role.toUpperCase()} SESSION` : 'PUBLIC READ MODE'}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                {isAuthenticated ? user.name : 'Guest Observer'}
              </div>
              {isAuthenticated && (
                <div className="mono fine">
                  {user.email} · {user.reputationScore} REP
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <NavLink to="/" className="btn btn-sm" onClick={() => setMenuOpen(false)}>
                Live Map Ledger
              </NavLink>

              {isReporter && (
                <>
                  <NavLink to="/report" className="btn btn-sm" onClick={() => setMenuOpen(false)}>
                    <PlusCircle size={14} /> Report Issue (50m Radar)
                  </NavLink>
                  <NavLink to="/my-reports" className="btn btn-sm" onClick={() => setMenuOpen(false)}>
                    <BookmarkCheck size={14} /> My Reports &amp; Upvotes
                  </NavLink>
                </>
              )}

              {isAdmin && (
                <NavLink to="/admin" className="btn btn-sm" onClick={() => setMenuOpen(false)}>
                  <ShieldCheck size={14} /> Admin Triage Console
                </NavLink>
              )}

              <NavLink to="/analytics" className="btn btn-sm" onClick={() => setMenuOpen(false)}>
                Telemetry &amp; Hotspots
              </NavLink>

              {isAuthenticated ? (
                <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
                  <LogOut size={14} /> Sign Out
                </button>
              ) : (
                <NavLink to="/login" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                  <LogIn size={14} /> Sign In / Demo Switcher
                </NavLink>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Role-Encapsulated Pill Navigation Bar (shown on inner pages or below hero) */}
      {!isHomeHero && (
        <div className="feature-toolbar">
          <nav className="feature-tabs" aria-label="Ledger modules">
            <NavLink to="/" end className={({ isActive }) => `pill-tab ${isActive ? 'active' : ''}`}>
              Live Map
            </NavLink>

            {isReporter && (
              <>
                <NavLink to="/report" className={({ isActive }) => `pill-tab ${isActive ? 'active' : ''}`}>
                  Report Issue
                </NavLink>
                <NavLink to="/my-reports" className={({ isActive }) => `pill-tab ${isActive ? 'active' : ''}`}>
                  My Reports
                </NavLink>
              </>
            )}

            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => `pill-tab ${isActive ? 'active' : ''}`}>
                Admin Triage
              </NavLink>
            )}

            <NavLink to="/analytics" className={({ isActive }) => `pill-tab ${isActive ? 'active' : ''}`}>
              Telemetry
            </NavLink>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated ? (
              <>
                <span className="fine mono">
                  {user.name} ({user.role})
                </span>
                <button type="button" className="small-outline" onClick={handleLogout}>
                  SIGN OUT
                </button>
              </>
            ) : (
              <NavLink to="/login" className="small-outline">
                SIGN IN / DEMO ↗
              </NavLink>
            )}
          </div>
        </div>
      )}

      {coldStart && (
        <div className="cold-start-banner" role="status">
          <span>Waking up Render backend server (free tier cold start, ~15–30s)...</span>
          <span className="mono" style={{ fontSize: '0.72rem' }}>
            AUTO-RETRYING
          </span>
        </div>
      )}

      <main className={isHomeHero ? 'content-area content-home' : 'content-area'}>
        <Outlet />
      </main>
    </div>
  );
}
