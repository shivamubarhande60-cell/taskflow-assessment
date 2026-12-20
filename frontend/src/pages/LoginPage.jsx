import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';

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
          <div className="brand-mark brand-mark--dark" style={{ marginBottom: 14 }}>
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
          <FormField id="login-email" label="Email address" error={errors.email}>
            <input
              id="login-email"
              type="email"
              className={`input ${errors.email ? 'input-error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
            />
          </FormField>

          <FormField id="login-password" label="Password" error={errors.password}>
            <input
              id="login-password"
              type="password"
              className={`input ${errors.password ? 'input-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </FormField>

          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="auth-demo-box">
          <span className="auth-demo-label">
            Local demo accounts (password: <code className="mono">DemoPass123!</code>):
          </span>
          <div className="auth-demo-buttons">
            {DEMO_ACCOUNTS.map((acc) => (
              <Button key={acc.email} size="sm" onClick={() => fillDemo(acc.email)}>
                Use {acc.label}
              </Button>
            ))}
          </div>
        </div>

        <p className="auth-footer-link">
          Need an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
