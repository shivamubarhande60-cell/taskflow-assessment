import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, CircleDot, Clock3, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import { Card, CardHeader } from '../components/Card';
import TaskTable from '../components/TaskTable';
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
        <div className="page-actions">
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
        <StatCard
          label="Total Projects"
          value={counts.totalProjects ?? 0}
          meta={`${counts.activeProjects ?? 0} active`}
          icon={FolderKanban}
          tone="indigo"
        />
        <StatCard
          label="Open Tasks"
          value={counts.openTasks ?? 0}
          meta="Awaiting start"
          icon={CircleDot}
          tone="amber"
        />
        <StatCard
          label="In-Progress Tasks"
          value={counts.inProgressTasks ?? 0}
          meta={
            counts.overdueTasks > 0
              ? `${counts.overdueTasks} overdue`
              : 'On schedule'
          }
          icon={Clock3}
          tone="sky"
        />
        <StatCard
          label="Completed Tasks"
          value={counts.completedTasks ?? 0}
          meta={`Out of ${counts.totalTasks ?? 0} total`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </section>

      <Card>
        <CardHeader
          title="Recently Updated Tasks"
          actions={<Link to="/tasks">Open task board →</Link>}
        />
        {recentTasks.length === 0 ? (
          <EmptyState
            title="No tasks yet"
            description="Tasks assigned to you or your projects will appear here."
          />
        ) : (
          <TaskTable
            tasks={recentTasks}
            currentUser={user}
            onStatusChange={handleQuickStatus}
          />
        )}
      </Card>
    </>
  );
}
