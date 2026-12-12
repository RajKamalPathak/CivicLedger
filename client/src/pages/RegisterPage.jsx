import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await register({ name, email, password });
      showToast(`Welcome to CivicLedger, ${user.name}!`);
      navigate('/my-reports');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed.'));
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
            <span className="story-eyebrow">COMMUNITY INFRASTRUCTURE LEDGER</span>
            <h1>Every reported hazard tracked to verified completion.</h1>
            <p style={{ color: '#c4cedd', maxWidth: 460 }}>
              Create a reporter account to pin local issues, earn reputation by merging nearby duplicates, and track official engineering responses.
            </p>
          </div>
          <div className="mono fine" style={{ color: '#9aa7b8' }}>
            BENGALURU · CAMPUS INFRASTRUCTURE
          </div>
        </div>

        <section className="auth-card">
          <p className="eyebrow">REPORTER REGISTRATION</p>
          <h2 style={{ marginBottom: 18 }}>Create Reporter Account</h2>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Rohan Verma"
              />
            </div>

            <div className="field">
              <label htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@campus.edu"
              />
            </div>

            <div className="field">
              <label htmlFor="reg-password">Password (min 6 characters)</label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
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
              {busy ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="fine" style={{ textAlign: 'center', marginTop: 20, marginBottom: 0 }}>
            Already registered? <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Sign in</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
