import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Plus, Trash2, UserPlus, UserMinus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Alert from '../components/Alert';
import ProjectFormModal from './ProjectFormModal';
import TaskFormModal from './TaskFormModal';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const canManage =
    user?.role === 'admin' ||
    (user?.role === 'manager' && project?.owner_id === user?.id);
  const canCreateTask = user?.role === 'admin' || user?.role === 'manager';

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [projRes, tasksRes, usersRes] = await Promise.all([
        apiRequest(`/projects/${id}`),
        apiRequest(`/tasks?projectId=${id}&limit=50`),
        apiRequest('/users'),
      ]);
      setProject(projRes.project);
      setMembers(projRes.members);
      setTasks(tasksRes.tasks);
      setAllUsers(usersRes.users);
    } catch (err) {
      setError(err.message || 'Failed to load project details.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [id]);

  async function handleUpdateProject(payload) {
    await apiRequest(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setFeedback('Project updated.');
    loadAll();
  }

  async function handleDeleteProject() {
    if (!window.confirm('Delete this project and all its tasks? This cannot be undone.')) {
      return;
    }
    try {
      await apiRequest(`/projects/${id}`, { method: 'DELETE' });
      navigate('/projects', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete project.');
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!selectedUserId) return;
    setError('');
    try {
      const res = await apiRequest(`/projects/${id}/members`, {
        method: 'POST',
        body: JSON.stringify({ userId: Number(selectedUserId) }),
      });
      setMembers(res.members);
      setSelectedUserId('');
      setFeedback('Member added to project.');
    } catch (err) {
      setError(err.message || 'Could not add member.');
    }
  }

  async function handleRemoveMember(userId) {
    setError('');
    try {
      await apiRequest(`/projects/${id}/members/${userId}`, { method: 'DELETE' });
      setMembers((prev) => prev.filter((m) => m.id !== userId));
      setFeedback('Member removed from project.');
    } catch (err) {
      setError(err.message || 'Could not remove member.');
    }
  }

  async function handleSaveTask(payload) {
    if (editingTask) {
      await apiRequest(`/tasks/${editingTask.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setFeedback('Task updated.');
    } else {
      await apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify({ ...payload, project_id: Number(id) }),
      });
      setFeedback('Task created.');
    }
    loadAll();
  }

  async function handleStatusChange(taskId, nextStatus) {
    setError('');
    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback('Task status updated.');
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  }

  if (loading) return <LoadingState label="Loading project details..." />;
  if (!project) {
    return (
      <div className="panel panel-body">
        <Alert type="error" message={error || 'Project not found.'} />
        <div style={{ marginTop: 12 }}>
          <Link to="/projects" className="btn">
            Back to projects
          </Link>
        </div>
      </div>
    );
  }

  const nonMembers = allUsers.filter(
    (u) => !members.some((m) => m.id === u.id)
  );

  return (
    <>
      <div>
        <Link
          to="/projects"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            color: 'var(--ink-secondary)',
            marginBottom: 10,
          }}
        >
          <ArrowLeft size={14} />
          <span>Back to projects</span>
        </Link>

        <div className="page-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="page-title">{project.name}</h1>
              <StatusBadge value={project.status} />
            </div>
            <p className="page-subtitle" style={{ marginTop: 4 }}>
              {project.description || 'No description provided.'} · Owner:{' '}
              <strong>{project.owner_name}</strong>
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {canManage && (
              <>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditProjectOpen(true)}
                >
                  <Edit2 size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteProject}
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </>
            )}
            {canCreateTask && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
              >
                <Plus size={15} />
                <span>Add task</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={feedback} onClose={() => setFeedback('')} />

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Project Tasks ({tasks.length})</h2>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks in this project"
            description="Add a task to assign work and track progress."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  {canCreateTask && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const canUpdateStatus =
                    canCreateTask || task.assignee_id === user?.id;
                  return (
                    <tr key={task.id}>
                      <td style={{ fontWeight: 550 }}>{task.title}</td>
                      <td>{task.assignee_name || 'Unassigned'}</td>
                      <td>
                        <StatusBadge value={task.priority} />
                      </td>
                      <td className="tabular-nums">{task.due_date || '—'}</td>
                      <td>
                        {canUpdateStatus ? (
                          <select
                            className="select"
                            style={{ padding: '4px 8px', fontSize: 12.5 }}
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(task.id, e.target.value)
                            }
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        ) : (
                          <StatusBadge value={task.status} />
                        )}
                      </td>
                      {canCreateTask && (
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setEditingTask(task);
                              setTaskModalOpen(true);
                            }}
                          >
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Team Members ({members.length})</h2>
          {canManage && nonMembers.length > 0 && (
            <form
              onSubmit={handleAddMember}
              style={{ display: 'flex', gap: 8, alignItems: 'center' }}
            >
              <select
                className="select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                aria-label="Select user to add"
              >
                <option value="">Add team member...</option>
                {nonMembers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={!selectedUserId}
              >
                <UserPlus size={14} />
                <span>Add</span>
              </button>
            </form>
          )}
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                {canManage && <th></th>}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 550 }}>
                    {m.name}
                    {m.id === project.owner_id && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 11,
                          color: 'var(--ink-muted)',
                        }}
                      >
                        (Owner)
                      </span>
                    )}
                  </td>
                  <td style={{ color: 'var(--ink-secondary)' }}>{m.email}</td>
                  <td>
                    <StatusBadge value={m.role} />
                  </td>
                  {canManage && (
                    <td style={{ textAlign: 'right' }}>
                      {m.id !== project.owner_id && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleRemoveMember(m.id)}
                          title="Remove from project"
                        >
                          <UserMinus size={14} />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ProjectFormModal
        isOpen={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        onSubmit={handleUpdateProject}
        initialProject={project}
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        fixedProjectId={Number(id)}
      />
    </>
  );
}
