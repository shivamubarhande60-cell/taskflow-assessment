import React from 'react';

export function Card({ children, className = '' }) {
  return <section className={`panel ${className}`.trim()}>{children}</section>;
}

export function CardHeader({ title, actions, children }) {
  return (
    <div className="panel-header">
      {title ? <h2 className="panel-title">{title}</h2> : null}
      {children}
      {actions ? <div>{actions}</div> : null}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={`panel-body ${className}`.trim()}>{children}</div>;
}
