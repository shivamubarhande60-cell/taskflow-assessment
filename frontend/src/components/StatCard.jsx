import React from 'react';

export default function StatCard({ label, value, meta, icon: Icon, tone = 'indigo' }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <div className="stat-content">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        {meta && <span className="stat-meta">{meta}</span>}
      </div>
      {Icon && (
        <div className={`stat-icon stat-icon--${tone}`} aria-hidden="true">
          <Icon size={18} />
        </div>
      )}
    </div>
  );
}
