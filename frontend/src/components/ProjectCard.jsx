import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import Avatar from './Avatar';

export default function ProjectCard({ project }) {
  const total = project.task_count || 0;
  const done = project.completed_task_count || 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <article className="project-card">
      <div className="project-card-top">
        <div className="project-card-header">
          <Link to={`/projects/${project.id}`} className="project-card-title">
            {project.name}
          </Link>
          <StatusBadge value={project.status} />
        </div>
        <p className="project-card-desc">
          {project.description || 'No description provided.'}
        </p>
      </div>

      <div className="project-card-footer">
        <div className="progress-track">
          <div
            className={`progress-fill progress-fill--${project.status}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="project-card-stats tabular-nums">
          <span>
            {done}/{total} tasks done ({pct}%)
          </span>
          <span>{project.member_count} members</span>
        </div>
        <div className="project-card-meta">
          <span className="user-inline">
            <Avatar name={project.owner_name} size="sm" />
            <span>{project.owner_name}</span>
          </span>
          <Link to={`/projects/${project.id}`}>Open →</Link>
        </div>
      </div>
    </article>
  );
}
