import React, { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useDebouncedValue from '../hooks/useDebouncedValue';
import { Card, CardHeader } from '../components/Card';
import FilterBar from '../components/FilterBar';
import TaskTable from '../components/TaskTable';
import Button from '../components/Button';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Alert from '../components/Alert';
import TaskFormModal from './TaskFormModal';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'All priorities' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const SORT_OPTIONS = [
  { value: 'updated_at:desc', label: 'Recently updated' },
  { value: 'due_date:asc', label: 'Due date (earliest)' },
  { value: 'priority:asc', label: 'Priority (high first)' },
  { value: 'title:asc', label: 'Title (A–Z)' },
];

export default function TasksPage() {
  const { user } = useAuth();
  const isPrivileged = user?.role === 'admin' || user?.role === 'manager';

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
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

  // Only the most recent request is allowed to update the screen.
  const latestRequest = useRef(0);

  async function fetchTasks() {
    const requestId = ++latestRequest.current;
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
      if (requestId !== latestRequest.current) return;
      setTasks(res.tasks);
      setPagination(res.pagination);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err.message || 'Failed to load tasks.');
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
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

  const projectOptions = [
    { value: '', label: 'All projects' },
    ...projects.map((p) => ({ value: String(p.id), label: p.name })),
  ];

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
          <Button
            variant="primary"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>New task</span>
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
            searchPlaceholder="Search tasks by title or description..."
            filters={[
              {
                label: 'Filter by project',
                value: projectId,
                options: projectOptions,
                onChange: (val) => {
                  setProjectId(val);
                  setPage(1);
                },
              },
              {
                label: 'Filter by status',
                value: status,
                options: STATUS_OPTIONS,
                onChange: (val) => {
                  setStatus(val);
                  setPage(1);
                },
              },
              {
                label: 'Filter by priority',
                value: priority,
                options: PRIORITY_OPTIONS,
                onChange: (val) => {
                  setPriority(val);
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

        {loading ? (
          <LoadingState label="Loading tasks..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No tasks found"
            description="Adjust your search or filters, or create a new task."
            action={
              isPrivileged && (
                <Button
                  variant="primary"
                  onClick={() => {
                    setEditingTask(null);
                    setModalOpen(true);
                  }}
                >
                  Create task
                </Button>
              )
            }
          />
        ) : (
          <TaskTable
            tasks={tasks}
            currentUser={user}
            showDescription
            onStatusChange={handleStatusChange}
            onEdit={(task) => {
              setEditingTask(task);
              setModalOpen(true);
            }}
            onDelete={handleDeleteTask}
          />
        )}

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={setPage}
        />
      </Card>

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
      />
    </>
  );
}
