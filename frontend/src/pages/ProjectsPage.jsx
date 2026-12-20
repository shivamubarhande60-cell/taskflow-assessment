import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Alert from '../components/Alert';
import ProjectFormModal from './ProjectFormModal';

export default function ProjectsPage() {
  const { user } = useAuth();
  const canCreate = user?.role === 'admin' || user?.role === 'manager';

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('updated_at');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);

  async function fetchProjects() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '6',
        sort,
        order,
      });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);

      const res = await apiRequest(`/projects?${params.toString()}`);
      setProjects(res.projects);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProjects();
  }, [search, status, sort, order, page]);

  async function handleCreateProject(payload) {
    await apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setFeedback('Project created successfully.');
    setPage(1);
    fetchProjects();
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            Browse active initiatives, track completion, and manage team membership.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={16} />
            <span>New project</span>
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
              placeholder="Search projects by name or description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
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
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
            <select
              className="select"
              value={`${sort}:${order}`}
              aria-label="Sort projects"
              onChange={(e) => {
                const [s, o] = e.target.value.split(':');
                setSort(s);
                setOrder(o);
                setPage(1);
              }}
            >
              <option value="updated_at:desc">Recently updated</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="name:desc">Name (Z–A)</option>
              <option value="created_at:desc">Newest first</option>
            </select>
          </div>
        </div>

        <div className="panel-body">
          {loading ? (
            <LoadingState label="Loading projects..." />
          ) : projects.length === 0 ? (
            <EmptyState
              title="No matching projects"
              description={
                search || status
                  ? 'Try clearing your search or status filter.'
                  : 'Create your first project to start organizing tasks.'
              }
              action={
                canCreate && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setModalOpen(true)}
                  >
                    Create project
                  </button>
                )
              }
            />
          ) : (
            <div className="projects-grid">
              {projects.map((proj) => {
                const total = proj.task_count || 0;
                const done = proj.completed_task_count || 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <div key={proj.id} className="project-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <Link
                          to={`/projects/${proj.id}`}
                          style={{
                            fontWeight: 650,
                            fontSize: 15,
                            color: 'var(--ink-primary)',
                          }}
                        >
                          {proj.name}
                        </Link>
                        <StatusBadge value={proj.status} />
                      </div>
                      <p
                        style={{
                          fontSize: 13,
                          color: 'var(--ink-secondary)',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {proj.description || 'No description provided.'}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          color: 'var(--ink-muted)',
                        }}
                        className="tabular-nums"
                      >
                        <span>
                          {done}/{total} tasks done ({pct}%)
                        </span>
                        <span>{proj.member_count} members</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingTop: 6,
                          borderTop: '1px solid var(--border-hairline)',
                          fontSize: 12,
                          color: 'var(--ink-muted)',
                        }}
                      >
                        <span>Owner: {proj.owner_name}</span>
                        <Link to={`/projects/${proj.id}`}>Open →</Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={setPage}
        />
      </div>

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </>
  );
}
