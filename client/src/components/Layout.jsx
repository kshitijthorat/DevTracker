import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bug,
  FolderKanban,
  GitPullRequest,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  Users,
  X,
  Zap
} from 'lucide-react';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { RoleBadge } from './ui/Badges';

const ROLE_NAV_ITEMS = {
  admin: [
    { label: 'Admin Console', to: '/admin', icon: ShieldCheck, end: true },
    { label: 'Delivery Analytics', to: '/analytics', icon: BarChart3, end: true },
    { label: 'Users & Access', to: '/admin#users', icon: Users, end: false },
    { label: 'Projects', to: '/admin#projects', icon: FolderKanban, end: false }
  ],
  manager: [
    { label: 'Manager Workspace', to: '/manager', icon: LayoutDashboard, end: true },
    { label: 'Delivery Analytics', to: '/analytics', icon: BarChart3, end: true },
    { label: 'Managed Projects', to: '/manager#projects', icon: FolderKanban, end: false }
  ],
  developer: [
    { label: 'Developer Workbench', to: '/developer', icon: LayoutDashboard, end: true },
    { label: 'Delivery Analytics', to: '/analytics', icon: BarChart3, end: true },
    { label: 'Assigned Tasks', to: '/developer#tasks', icon: FolderKanban, end: false },
    { label: 'Assigned Bugs', to: '/developer#bugs', icon: Bug, end: false },
    { label: 'Code Reviews', to: '/developer#reviews', icon: GitPullRequest, end: false }
  ],
  client: [
    { label: 'Client Portal', to: '/client', icon: LayoutDashboard, end: true },
    { label: 'Delivery Analytics', to: '/analytics', icon: BarChart3, end: true },
    { label: 'Releases', to: '/client#releases', icon: PackageCheck, end: false },
    { label: 'Reported Issues', to: '/client#bugs', icon: Bug, end: false }
  ]
};

export default function Layout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = ROLE_NAV_ITEMS[user?.role] || [
    { label: 'Dashboard', to: getRoleHomePath(user?.role), icon: LayoutDashboard, end: true }
  ];

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800">
        <NavLink
          to={getRoleHomePath(user?.role)}
          className="flex items-center gap-2.5 text-white font-bold tracking-tight text-lg"
          onClick={() => setSidebarOpen(false)}
        >
          <span className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
            <Zap className="w-4 h-4 text-white" />
          </span>
          <span>DevTrack</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isHashLink = item.to.includes('#');
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => {
                const highlighted = isActive && !isHashLink;
                return `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  highlighted
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`;
              }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-slate-800/60">
          <div className="w-9 h-9 rounded-full bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
            {user?.profile?.avatarInitials || user?.name?.slice(0, 2)?.toUpperCase() || 'DT'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">
              {user?.profile?.designation || user?.email}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-full h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-sm font-medium text-slate-700">{user?.name}</span>
              <RoleBadge role={user?.role} />
            </div>
            <div className="sm:hidden">
              <RoleBadge role={user?.role} />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
