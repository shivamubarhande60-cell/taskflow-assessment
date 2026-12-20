import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Alert from '../components/Alert';
import TaskFormModal from './TaskFormModal';

export default function TasksPage() {
  const { user } = useAuth();
  const isPrivileged = user?.role === 'admin' || user?.role === 'manager';

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [projectId, setProjectId] = useState('');
  const [sort, setSort] = useState('updated_at');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  useEffect(() => {
    apiRequest('/projects?limit=50')
      .then((res) => setProjects(res.projects || []))
      .catch(() => {});
  }, []);

  async function fetchTasks() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '8',
        sort,
        order,
      });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (projectId) params.set('projectId', projectId);

      const res = await apiRequest(`/tasks?${params.toString()}`);
      setTasks(res.tasks);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTasks();
  }, [search, status, priority, projectId, sort, order, page]);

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
        body: JSON.stringify(payload),
      });
      setFeedback('Task created.');
    }
    fetchTasks();
  }

  async function handleStatusChange(taskId, nextStatus) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback('Task status updated.');
      fetchTasks();
    } catch (err) {
      setError(err.message || 'Could not update task status.');
    }
  }

  async function handleDeleteTask(taskId) {
    if (!window.confirm('Delete this task?')) return;
    setError('');
    try {
      await apiRequest(`/tasks/${taskId}`, { method: 'DELETE' });
      setFeedback('Task deleted.');
      fetchTasks();
    } catch (err) {
      setError(err.message || 'Could not delete task.');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">
            Search, filter, sort, and update work items across your projects.
          </p>
        </div>
        {isPrivileged && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>New task</span>
          </button>
        )}
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={feedback} onClose={() => setFeedback('')} />

      <div className="panel">
        <div className="panel-header">
          <div className="toolbar" style={{ width: '100%' }}>
            <input
              type="search"
              className="input toolbar-search"
              placeholder="Search tasks by title or description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="select"
              value={projectId}
              aria-label="Filter by project"
              onChange={(e) => {
                setProjectId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              className="select"
              value={status}
              aria-label="Filter by status"
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <select
              className="select"
              value={priority}
              aria-label="Filter by priority"
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              className="select"
              value={`${sort}:${order}`}
              aria-label="Sort tasks"
              onChange={(e) => {
                const [s, o] = e.target.value.split(':');
                setSort(s);
                setOrder(o);
                setPage(1);
              }}
            >
              <option value="updated_at:desc">Recently updated</option>
              <option value="due_date:asc">Due date (earliest)</option>
              <option value="priority:asc">Priority (high first)</option>
              <option value="title:asc">Title (A–Z)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading tasks..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No tasks found"
            description="Adjust your search or filters, or create a new task."
            action={
              isPrivileged && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingTask(null);
                    setModalOpen(true);
                  }}
                >
                  Create task
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  {isPrivileged && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const canUpdateStatus =
                    isPrivileged || task.assignee_id === user?.id;
                  return (
                    <tr key={task.id}>
                      <td>
                        <div style={{ fontWeight: 550 }}>{task.title}</div>
                        {task.description && (
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--ink-muted)',
                              maxWidth: 280,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {task.description}
                          </div>
                        )}
                      </td>
                      <td>
                        <Link to={`/projects/${task.project_id}`}>
                          {task.project_name}
                        </Link>
                      </td>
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
                            aria-label={`Status for ${task.title}`}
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
                      {isPrivileged && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                setEditingTask(task);
                                setModalOpen(true);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              aria-label={`Delete ${task.title}`}
                              onClick={() => handleDeleteTask(task.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={setPage}
        />
      </div>

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
      />
    </>
  );
}
