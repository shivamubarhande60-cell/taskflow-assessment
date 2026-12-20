import React, { useEffect, useState } from 'react';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

export default function ProjectFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialProject = null,
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialProject?.name || '');
      setDescription(initialProject?.description || '');
      setStatus(initialProject?.status || 'active');
      setErrors({});
      setServerError('');
    }
  }, [isOpen, initialProject]);

  function validate() {
    const next = {};
    if (name.trim().length < 2 || name.trim().length > 120) {
      next.name = 'Project name must be between 2 and 120 characters.';
    }
    if (description.length > 2000) {
      next.description = 'Description cannot exceed 2000 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        status,
      });
      onClose();
    } catch (err) {
      setServerError(err.message || 'Could not save project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialProject ? 'Edit Project' : 'New Project'}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="project-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? 'Saving...' : initialProject ? 'Save changes' : 'Create project'}
          </button>
        </>
      }
    >
      <form id="project-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <Alert type="error" message={serverError} onClose={() => setServerError('')} />

        <div className="field">
          <label className="field-label" htmlFor="proj-name">
            Project name
          </label>
          <input
            id="proj-name"
            type="text"
            className={`input ${errors.name ? 'input-error' : ''}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Customer Portal v2"
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="proj-desc">
            Description
          </label>
          <textarea
            id="proj-desc"
            rows={3}
            className={`textarea ${errors.description ? 'input-error' : ''}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope, goals, or key deliverables..."
          />
          {errors.description && (
            <span className="field-error">{errors.description}</span>
          )}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="proj-status">
            Status
          </label>
          <select
            id="proj-status"
            className="select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </form>
    </Modal>
  );
}
