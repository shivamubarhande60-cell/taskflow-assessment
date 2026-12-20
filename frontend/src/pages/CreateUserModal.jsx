import React, { useEffect, useState } from 'react';
import Modal from '../components/Modal';
import Alert from '../components/Alert';
import FormField from '../components/FormField';

export default function CreateUserModal({ isOpen, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('member');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setEmail('');
      setPassword('');
      setRole('member');
      setErrors({});
      setServerError('');
    }
  }, [isOpen]);

  function validate() {
    const next = {};
    if (name.trim().length < 2 || name.trim().length > 100) {
      next.name = 'Name must be between 2 and 100 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please provide a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), email: email.trim(), password, role });
      onClose();
    } catch (err) {
      setErrors(err.details || {});
      setServerError(err.message || 'Could not create account.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create team account"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="create-user-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? 'Creating...' : 'Create account'}
          </button>
        </>
      }
    >
      <form id="create-user-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <Alert type="error" message={serverError} onClose={() => setServerError('')} />

        <FormField id="user-name" label="Full name" error={errors.name}>
          <input
            id="user-name"
            type="text"
            className={`input ${errors.name ? 'input-error' : ''}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
          />
        </FormField>

        <FormField id="user-email" label="Email address" error={errors.email}>
          <input
            id="user-email"
            type="email"
            className={`input ${errors.email ? 'input-error' : ''}`}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </FormField>

        <FormField id="user-password" label="Temporary password" error={errors.password}>
          <input
            id="user-password"
            type="password"
            className={`input ${errors.password ? 'input-error' : ''}`}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </FormField>

        <FormField id="user-role" label="Role" error={errors.role}>
          <select
            id="user-role"
            className={`select ${errors.role ? 'input-error' : ''}`}
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="member">Team Member</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </FormField>
      </form>
    </Modal>
  );
}
