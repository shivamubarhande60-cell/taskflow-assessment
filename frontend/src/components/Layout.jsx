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
import Avatar from './Avatar';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/projects': 'Projects',
  '/tasks': 'Tasks',
  '/team': 'Team & Roles',
};

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/team', label: 'Team', icon: Users },
];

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
            <span className="nav-section-label">Workspace</span>
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeDrawer}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <Avatar name={user?.name} size="md" />
            <div className="user-chip-info">
              <div className="user-chip-name">{user?.name}</div>
              <div className="user-chip-email">{user?.email}</div>
            </div>
          </div>
          <button type="button" className="sidebar-signout-btn" onClick={logout}>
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
            <span className="topbar-title">{currentTitle}</span>
          </div>
          <div className="topbar-user">
            <span>{user?.name}</span>
            <StatusBadge value={user?.role} />
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
