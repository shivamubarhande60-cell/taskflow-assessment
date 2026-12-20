import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@taskflow.local' },
  { label: 'Manager', email: 'manager@taskflow.local' },
  { label: 'Member', email: 'rohan@taskflow.local' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail) {
    setEmail(demoEmail);
    setPassword('DemoPass123!');
    setErrors({});
    setServerError('');
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div>
          <div className="brand-mark" style={{ marginBottom: 14 }}>
            <span className="brand-square">TF</span>
            <span>TaskFlow</span>
          </div>
          <h1 className="page-title">Sign in to your workspace</h1>
          <p className="page-subtitle">
            Manage projects, assign tasks, and track team progress.
          </p>
        </div>

        <Alert type="error" message={serverError} onClose={() => setServerError('')} />

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field-label" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className={`input ${errors.email ? 'input-error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className={`input ${errors.password ? 'input-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div
          style={{
            borderTop: '1px solid var(--border-hairline)',
            paddingTop: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 500 }}>
            Local demo accounts (password: <code className="mono">DemoPass123!</code>):
          </span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-sm"
                onClick={() => fillDemo(acc.email)}
              >
                Use {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
          Need an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
