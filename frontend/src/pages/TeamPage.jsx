import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader } from '../components/Card';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import Alert from '../components/Alert';
import Button from '../components/Button';
import CreateUserModal from './CreateUserModal';

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  async function loadUsers() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/users');
      setUsers(res.users);
    } catch (err) {
      setError(err.message || 'Failed to load team members.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleRoleChange(userId, nextRole) {
    setError('');
    setFeedback('');
    try {
      const res = await apiRequest(`/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      setFeedback(`Updated role for ${res.user.name} to ${nextRole}.`);
    } catch (err) {
      setError(err.message || 'Failed to update role.');
    }
  }

  async function handleCreateUser(payload) {
    const res = await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setUsers((prev) =>
      [...prev, res.user].sort((a, b) => a.name.localeCompare(b.name))
    );
    setFeedback(`Created ${res.user.name} as ${res.user.role}.`);
  }

  async function handleRemoveUser(target) {
    if (!window.confirm(`Remove ${target.name} from the workspace?`)) return;
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/users/${target.id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setFeedback(`${target.name} was removed.`);
    } catch (err) {
      setError(err.message || 'Failed to remove user.');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team &amp; Roles</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Manage workspace members and assign role-based permissions.'
              : 'Directory of team members in this workspace.'}
          </p>
        </div>
        {isAdmin && (
          <Button variant="primary" onClick={() => setCreateModalOpen(true)}>
            <Plus size={16} />
            <span>Create account</span>
          </Button>
        )}
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={feedback} onClose={() => setFeedback('')} />

      <Card>
        <CardHeader title={`Workspace Users (${users.length})`} />
        {loading ? (
          <LoadingState label="Loading team directory..." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  {isAdmin && <th aria-label="Actions" />}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="user-inline">
                        <Avatar name={u.name} size="sm" />
                        <span className="task-title-cell">{u.name}</span>
                        {u.id === currentUser?.id && (
                          <span className="self-tag">(You)</span>
                        )}
                      </span>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      {isAdmin ? (
                        <select
                          className="select inline-status-select"
                          value={u.role}
                          aria-label={`Role for ${u.name}`}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="member">Member</option>
                        </select>
                      ) : (
                        <StatusBadge value={u.role} />
                      )}
                    </td>
                    <td className="tabular-nums">
                      {u.created_at?.slice(0, 10) || '—'}
                    </td>
                    {isAdmin && (
                      <td>
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handleRemoveUser(u)}
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <CreateUserModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleCreateUser}
      />
    </>
  );
}
