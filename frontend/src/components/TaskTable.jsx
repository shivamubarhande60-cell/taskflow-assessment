import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge';
import Avatar from './Avatar';
import Button from './Button';

export default function TaskTable({
  tasks,
  currentUser,
  showProject = true,
  showDescription = false,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const isPrivileged =
    currentUser?.role === 'admin' || currentUser?.role === 'manager';

  return (
    <div className="table-wrap">
      <table className="data-table data-table-stack">
        <thead>
          <tr>
            <th>Task</th>
            {showProject && <th>Project</th>}
            <th>Assignee</th>
            <th>Priority</th>
            <th>Due Date</th>
            <th>Status</th>
            {isPrivileged && (onEdit || onDelete) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const canUpdateStatus =
              isPrivileged || task.assignee_id === currentUser?.id;

            return (
              <tr key={task.id}>
                <td data-label="Task">
                  <div className="task-title-cell">{task.title}</div>
                  {showDescription && task.description && (
                    <div className="task-desc-preview">{task.description}</div>
                  )}
                </td>
                {showProject && (
                  <td data-label="Project">
                    <Link to={`/projects/${task.project_id}`}>
                      {task.project_name}
                    </Link>
                  </td>
                )}
                <td data-label="Assignee">
                  {task.assignee_name ? (
                    <span className="user-inline">
                      <Avatar name={task.assignee_name} size="sm" />
                      <span>{task.assignee_name}</span>
                    </span>
                  ) : (
                    <span style={{ color: 'var(--ink-muted)' }}>Unassigned</span>
                  )}
                </td>
                <td data-label="Priority">
                  <StatusBadge value={task.priority} />
                </td>
                <td className="tabular-nums nowrap" data-label="Due date">
                  {task.due_date || '—'}
                </td>
                <td data-label="Status">
                  {canUpdateStatus && onStatusChange ? (
                    <select
                      className="select inline-status-select"
                      value={task.status}
                      aria-label={`Status for ${task.title}`}
                      onChange={(e) => onStatusChange(task.id, e.target.value)}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  ) : (
                    <StatusBadge value={task.status} />
                  )}
                </td>
                {isPrivileged && (onEdit || onDelete) && (
                  <td data-label="Actions">
                    <div className="table-actions">
                      {onEdit && (
                        <Button size="sm" onClick={() => onEdit(task)}>
                          Edit
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          size="sm"
                          variant="danger"
                          aria-label={`Delete ${task.title}`}
                          onClick={() => onDelete(task.id)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
