import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('member');
  const [inviteCode, setInviteCode] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (role !== 'member' && !inviteCode.trim()) {
      next.inviteCode = 'An invitation code is required for this role.';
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
      await register(name.trim(), email.trim(), password, role, inviteCode.trim());
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err.details) {
        setErrors((prev) => ({ ...prev, ...err.details }));
      }
      setServerError(err.message || 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div>
          <div className="brand-mark brand-mark--dark" style={{ marginBottom: 14 }}>
            <span className="brand-square">TF</span>
            <span>TaskFlow</span>
          </div>
          <h1 className="page-title">Create your account</h1>
          <p className="page-subtitle">
            Manager and Admin accounts require an invitation code from your administrator.
          </p>
        </div>

        <Alert type="error" message={serverError} onClose={() => setServerError('')} />

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormField id="reg-name" label="Full name" error={errors.name}>
            <input
              id="reg-name"
              type="text"
              className={`input ${errors.name ? 'input-error' : ''}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
            />
          </FormField>

          <FormField id="reg-email" label="Email address" error={errors.email}>
            <input
              id="reg-email"
              type="email"
              className={`input ${errors.email ? 'input-error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
            />
          </FormField>

          <FormField id="reg-role" label="Role" error={errors.role}>
            <select
              id="reg-role"
              className={`select ${errors.role ? 'input-error' : ''}`}
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setErrors((prev) => ({ ...prev, role: '', inviteCode: '' }));
                setServerError('');
              }}
            >
              <option value="member">Team Member</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </FormField>

          {role !== 'member' && (
            <FormField id="reg-invite-code" label="Invitation code" error={errors.inviteCode}>
              <input
                id="reg-invite-code"
                type="password"
                className={`input ${errors.inviteCode ? 'input-error' : ''}`}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Provided by your administrator"
                autoComplete="off"
              />
            </FormField>
          )}

          <FormField id="reg-password" label="Password" error={errors.password}>
            <input
              id="reg-password"
              type="password"
              className={`input ${errors.password ? 'input-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
          </FormField>

          <FormField
            id="reg-confirm"
            label="Confirm password"
            error={errors.confirmPassword}
          >
            <input
              id="reg-confirm"
              type="password"
              className={`input ${errors.confirmPassword ? 'input-error' : ''}`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
            />
          </FormField>

          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="auth-footer-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
