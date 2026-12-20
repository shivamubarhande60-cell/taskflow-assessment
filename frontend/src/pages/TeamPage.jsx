import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import Alert from '../components/Alert';

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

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
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? res.user : u))
      );
      setFeedback(`Updated role for ${res.user.name} to ${nextRole}.`);
    } catch (err) {
      setError(err.message || 'Failed to update role.');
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
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={feedback} onClose={() => setFeedback('')} />

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Workspace Users ({users.length})</h2>
        </div>

        {loading ? (
          <LoadingState label="Loading team directory..." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 550 }}>
                      {u.name}
                      {u.id === currentUser?.id && (
                        <span style={{ marginLeft: 6, fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          (You)
                        </span>
                      )}
                    </td>
                    <td style={{ color: 'var(--ink-secondary)' }}>{u.email}</td>
                    <td>
                      {isAdmin ? (
                        <select
                          className="select"
                          style={{ padding: '4px 8px', fontSize: 12.5 }}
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
                    <td className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                      {u.created_at?.slice(0, 10) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
