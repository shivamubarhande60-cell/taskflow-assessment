import React from 'react';

const PALETTE = ['indigo', 'emerald', 'amber', 'sky', 'rose', 'violet'];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColorTone(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % PALETTE.length;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function Avatar({ name, size = 'md' }) {
  const tone = getColorTone(name);
  return (
    <span className={`avatar avatar--${size} avatar--${tone}`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
