import React from 'react';

export default function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <p style={{ fontSize: 13 }}>{label}</p>
    </div>
  );
}
