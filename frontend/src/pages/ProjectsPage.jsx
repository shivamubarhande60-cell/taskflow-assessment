import React, { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useDebouncedValue from '../hooks/useDebouncedValue';
import { Card, CardHeader, CardBody } from '../components/Card';
import ProjectCard from '../components/ProjectCard';
import FilterBar from '../components/FilterBar';
import Button from '../components/Button';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Alert from '../components/Alert';
import ProjectFormModal from './ProjectFormModal';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

const SORT_OPTIONS = [
  { value: 'updated_at:desc', label: 'Recently updated' },
  { value: 'name:asc', label: 'Name (A–Z)' },
  { value: 'name:desc', label: 'Name (Z–A)' },
  { value: 'created_at:desc', label: 'Newest first' },
];

export default function ProjectsPage() {
  const { user } = useAuth();
  const canCreate = user?.role === 'admin' || user?.role === 'manager';

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('updated_at');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);

  // Only the most recent request is allowed to update the screen.
  const latestRequest = useRef(0);

  async function fetchProjects() {
    const requestId = ++latestRequest.current;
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
      if (requestId !== latestRequest.current) return;
      setProjects(res.projects);
      setPagination(res.pagination);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err.message || 'Failed to load projects.');
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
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
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            <span>New project</span>
          </Button>
        )}
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={feedback} onClose={() => setFeedback('')} />

      <Card>
        <CardHeader>
          <FilterBar
            search={searchInput}
            onSearchChange={(val) => {
              setSearchInput(val);
              setPage(1);
            }}
            searchPlaceholder="Search projects by name or description..."
            filters={[
              {
                label: 'Filter by status',
                value: status,
                options: STATUS_OPTIONS,
                onChange: (val) => {
                  setStatus(val);
                  setPage(1);
                },
              },
            ]}
            sortValue={`${sort}:${order}`}
            sortOptions={SORT_OPTIONS}
            onSortChange={(val) => {
              const [s, o] = val.split(':');
              setSort(s);
              setOrder(o);
              setPage(1);
            }}
          />
        </CardHeader>

        <CardBody>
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
                  <Button variant="primary" onClick={() => setModalOpen(true)}>
                    Create project
                  </Button>
                )
              }
            />
          ) : (
            <div className="projects-grid">
              {projects.map((proj) => (
                <ProjectCard key={proj.id} project={proj} />
              ))}
            </div>
          )}
        </CardBody>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={setPage}
        />
      </Card>

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </>
  );
}
