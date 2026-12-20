import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from './StatusBadge';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/projects': 'Projects',
  '/tasks': 'Tasks',
  '/team': 'Team & Roles',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  const currentTitle =
    Object.entries(PAGE_TITLES).find(([prefix]) =>
      location.pathname.startsWith(prefix)
    )?.[1] || 'Workspace';

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={closeDrawer}
      />
      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-header">
            <div className="brand-mark">
              <span className="brand-square">TF</span>
              <span>TaskFlow</span>
            </div>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={closeDrawer}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="Main navigation">
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeDrawer}
            >
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink
              to="/projects"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeDrawer}
            >
              <FolderKanban size={16} />
              <span>Projects</span>
            </NavLink>
            <NavLink
              to="/tasks"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeDrawer}
            >
              <CheckSquare size={16} />
              <span>Tasks</span>
            </NavLink>
            <NavLink
              to="/team"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeDrawer}
            >
              <Users size={16} />
              <span>Team</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span className="user-chip-name">{user?.name}</span>
              <StatusBadge value={user?.role} />
            </div>
            <span className="user-chip-email">{user?.email}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={logout}>
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <span style={{ fontWeight: 600, fontSize: 14.5 }}>{currentTitle}</span>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            Signed in as <strong style={{ color: 'var(--ink-primary)' }}>{user?.name}</strong>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
