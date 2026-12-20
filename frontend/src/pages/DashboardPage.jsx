import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Alert from '../components/Alert';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/dashboard/stats');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleQuickStatus(taskId, nextStatus) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback('Task status updated.');
      loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to update task status.');
    }
  }

  if (loading) return <LoadingState label="Loading workspace overview..." />;

  const counts = data?.counts || {};
  const recentTasks = data?.recentTasks || [];
  const isPrivileged = user?.role === 'admin' || user?.role === 'manager';

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Workspace Overview</h1>
          <p className="page-subtitle">
            {isPrivileged
              ? 'Organization-wide project and task metrics.'
              : 'Summary of projects and tasks assigned to you.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/projects" className="btn">
            View projects
          </Link>
          <Link to="/tasks" className="btn btn-primary">
            View all tasks
          </Link>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={feedback} onClose={() => setFeedback('')} />

      <section className="stats-grid" aria-label="Key metrics">
        <div className="stat-card">
          <span className="stat-label">Total Projects</span>
          <span className="stat-value">{counts.totalProjects ?? 0}</span>
          <span className="stat-meta">{counts.activeProjects ?? 0} active</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Open Tasks</span>
          <span className="stat-value">{counts.openTasks ?? 0}</span>
          <span className="stat-meta">Awaiting start</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">In-Progress Tasks</span>
          <span className="stat-value">{counts.inProgressTasks ?? 0}</span>
          <span className="stat-meta">
            {counts.overdueTasks > 0
              ? `${counts.overdueTasks} overdue`
              : 'On schedule'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Completed Tasks</span>
          <span className="stat-value">{counts.completedTasks ?? 0}</span>
          <span className="stat-meta">Out of {counts.totalTasks ?? 0} total</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Recently Updated Tasks</h2>
          <Link to="/tasks" style={{ fontSize: 13 }}>
            Open task board
          </Link>
        </div>

        {recentTasks.length === 0 ? (
          <EmptyState
            title="No tasks yet"
            description="Tasks assigned to you or your projects will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTasks.map((task) => {
                  const canUpdateStatus =
                    isPrivileged || task.assignee_id === user?.id;
                  return (
                    <tr key={task.id}>
                      <td style={{ fontWeight: 550 }}>{task.title}</td>
                      <td>
                        <Link to={`/projects/${task.project_id}`}>
                          {task.project_name}
                        </Link>
                      </td>
                      <td>{task.assignee_name || 'Unassigned'}</td>
                      <td>
                        <StatusBadge value={task.priority} />
                      </td>
                      <td className="tabular-nums">
                        {task.due_date || '—'}
                      </td>
                      <td>
                        {canUpdateStatus ? (
                          <select
                            className="select"
                            style={{ padding: '4px 8px', fontSize: 12.5 }}
                            value={task.status}
                            aria-label={`Status for ${task.title}`}
                            onChange={(e) =>
                              handleQuickStatus(task.id, e.target.value)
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
