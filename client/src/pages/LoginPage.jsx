import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_CREDENTIALS !== 'false';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function fillDemo(role) {
    if (role === 'admin') {
      setEmail('admin@civicledger.demo');
      setPassword('Admin@1234');
    } else {
      setEmail('reporter@civicledger.demo');
      setPassword('Demo@1234');
    }
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(email, password);
      showToast(`Signed in as ${user.name} (${user.role})`);
      navigate(user.role === 'admin' ? '/admin' : '/my-reports');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="kalki-header" style={{ maxWidth: 1220, width: '100%', margin: '0 auto' }}>
        <Link to="/" className="kalki-brand">
          <img src="/civic-eye.svg" alt="" width="40" height="24" />
          <span>CivicLedger</span>
        </Link>
        <Link to="/" className="start-button">← Public Map View</Link>
      </div>

      <div className="auth-grid">
        <div className="auth-intro">
          <div>
            <span className="story-eyebrow">MAP-FIRST INFRASTRUCTURE ACCOUNTABILITY</span>
            <h1>Replace WhatsApp chaos with a verifiable issue ledger.</h1>
            <p style={{ color: '#c4cedd', maxWidth: 480, fontSize: '1rem' }}>
              Geo-pinned incident intake, automated 50-meter duplicate suppression, and mandatory before/after photographic proof on every closed repair.
            </p>
          </div>
          <div
            className="mono fine"
            style={{
              display: 'flex',
              gap: 14,
              flexWrap: 'wrap',
              marginTop: 28,
              paddingTop: 20,
              borderTop: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#9aa7b8',
            }}
          >
            <span>2DSPHERE $GEONEAR</span>
            <span>·</span>
            <span>50M DEDUPE GATE</span>
            <span>·</span>
            <span>PROOF-OF-RESOLUTION</span>
          </div>
        </div>

        <section className="auth-card">
          <p className="eyebrow">OPERATOR &amp; REPORTER ACCESS</p>
          <h2 style={{ marginBottom: 18 }}>Sign in to CivicLedger</h2>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reporter@civicledger.demo"
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="fine" role="alert" style={{ color: 'var(--status-open)', marginBottom: 12 }}>
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12 }} disabled={busy}>
              {busy ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          {SHOW_DEMO && (
            <div style={{ borderTop: '1px solid var(--line)', marginTop: 22, paddingTop: 18 }}>
              <p className="eyebrow" style={{ marginBottom: 10 }}>1-CLICK DEMO CREDENTIAL SWITCHER</p>
              <div style={{ display: 'grid', gap: 8 }}>
                <button type="button" className="btn btn-sm" onClick={() => fillDemo('reporter')} style={{ justifyContent: 'space-between' }}>
                  <span>Reporter Demo</span>
                  <span className="mono fine">reporter@civicledger.demo</span>
                </button>
                <button type="button" className="btn btn-sm" onClick={() => fillDemo('admin')} style={{ justifyContent: 'space-between' }}>
                  <span>Maintenance Admin Demo</span>
                  <span className="mono fine">admin@civicledger.demo</span>
                </button>
              </div>
            </div>
          )}

          <p className="fine" style={{ textAlign: 'center', marginTop: 20, marginBottom: 0 }}>
            New resident or student? <Link to="/register" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Create a Reporter account</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
