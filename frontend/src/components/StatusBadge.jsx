import React from 'react';

const LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  completed: 'Completed',
  active: 'Active',
  on_hold: 'On Hold',
  archived: 'Archived',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  admin: 'Admin',
  manager: 'Manager',
  member: 'Member',
};

export default function StatusBadge({ value }) {
  return (
    <span className={`badge badge-${value}`}>
      <span className="badge-dot" aria-hidden="true" />
      {LABELS[value] || value}
    </span>
  );
}
