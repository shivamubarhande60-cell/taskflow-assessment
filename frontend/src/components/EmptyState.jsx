import React from 'react';

export default function EmptyState({ title, description, action }) {
  return (
    <div className="state-box">
      <p className="state-title">{title}</p>
      {description && <p style={{ maxWidth: 380, fontSize: 13 }}>{description}</p>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
