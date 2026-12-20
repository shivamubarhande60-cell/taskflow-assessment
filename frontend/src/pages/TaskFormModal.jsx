import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

export default function TaskFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialTask = null,
  fixedProjectId = null,
}) {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('open');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    Promise.all([apiRequest('/projects?limit=50'), apiRequest('/users')])
      .then(([projRes, userRes]) => {
        setProjects(projRes.projects || []);
        setUsers(userRes.users || []);
      })
      .catch(() => {});

    setProjectId(
      fixedProjectId
        ? String(fixedProjectId)
        : initialTask?.project_id
        ? String(initialTask.project_id)
        : ''
    );
    setTitle(initialTask?.title || '');
    setDescription(initialTask?.description || '');
    setStatus(initialTask?.status || 'open');
    setPriority(initialTask?.priority || 'medium');
    setAssigneeId(initialTask?.assignee_id ? String(initialTask.assignee_id) : '');
    setDueDate(initialTask?.due_date || '');
    setErrors({});
    setServerError('');
  }, [isOpen, initialTask, fixedProjectId]);

  function validate() {
    const next = {};
    if (!fixedProjectId && !projectId) {
      next.projectId = 'Please select a project.';
    }
    if (title.trim().length < 2 || title.trim().length > 160) {
      next.title = 'Task title must be between 2 and 160 characters.';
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
        project_id: fixedProjectId || Number(projectId),
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assignee_id: assigneeId ? Number(assigneeId) : null,
        due_date: dueDate || null,
      });
      onClose();
    } catch (err) {
      setServerError(err.message || 'Could not save task.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialTask ? 'Edit Task' : 'New Task'}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="task-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? 'Saving...' : initialTask ? 'Save changes' : 'Create task'}
          </button>
        </>
      }
    >
      <form id="task-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <Alert type="error" message={serverError} onClose={() => setServerError('')} />

        {!fixedProjectId && (
          <div className="field">
            <label className="field-label" htmlFor="task-project">
              Project
            </label>
            <select
              id="task-project"
              className={`select ${errors.projectId ? 'input-error' : ''}`}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={Boolean(initialTask)}
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {errors.projectId && <span className="field-error">{errors.projectId}</span>}
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="task-title">
            Title
          </label>
          <input
            id="task-title"
            type="text"
            className={`input ${errors.title ? 'input-error' : ''}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Implement invoice PDF download"
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="task-desc">
            Description
          </label>
          <textarea
            id="task-desc"
            rows={3}
            className={`textarea ${errors.description ? 'input-error' : ''}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria or implementation notes..."
          />
          {errors.description && (
            <span className="field-error">{errors.description}</span>
          )}
        </div>

        <div className="form-row">
          <div className="field">
            <label className="field-label" htmlFor="task-status">
              Status
            </label>
            <select
              id="task-status"
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="task-priority">
              Priority
            </label>
            <select
              id="task-priority"
              className="select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label className="field-label" htmlFor="task-assignee">
              Assignee
            </label>
            <select
              id="task-assignee"
              className="select"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="task-due">
              Due date
            </label>
            <input
              id="task-due"
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
