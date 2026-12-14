import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  LayoutDashboard,
  FileText,
  PlusCircle,
  Users,
  ClipboardCheck,
  BarChart3,
  KeyRound,
  Settings,
  LogOut,
  Menu,
  X,
  History,
  Library,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../config/constants';
import { cn } from '../utils/formatters';

const NAV_BY_ROLE = {
  [ROLES.STUDENT]: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/library', label: 'Exam Library', icon: Library },
    { to: '/join', label: 'Join by Code', icon: KeyRound },
    { to: '/student/results', label: 'Results & History', icon: History },
  ],
  [ROLES.TEACHER]: [
    { to: '/teacher', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/teacher/exams/new', label: 'Create Exam', icon: PlusCircle },
    { to: '/teacher/sessions', label: 'Group Sessions', icon: Users },
    { to: '/teacher/evaluations', label: 'Writing Grading', icon: ClipboardCheck },
    { to: '/teacher/results', label: 'Results', icon: BarChart3 },
  ],
  [ROLES.ADMIN]: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Users & Roles', icon: Users },
    { to: '/admin/exams', label: 'Examinations', icon: FileText },
    { to: '/admin/sessions', label: 'Sessions & Codes', icon: KeyRound },
    { to: '/admin/results', label: 'Results & Analytics', icon: BarChart3 },
    { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
  ],
};

export function DashboardLayout() {
  const { profile, role, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = NAV_BY_ROLE[role] || [];

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <BookOpenCheck className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight">LexisExam</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3">
        <span className="inline-flex rounded-md bg-navy-800 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-300">
          {role} portal
        </span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-navy-800 p-4">
        <div className="mb-3 truncate">
          <p className="truncate text-sm font-medium text-white">{profile?.full_name || 'User'}</p>
          <p className="truncate text-xs text-slate-400">{profile?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-navy-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-navy-900">LexisExam</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
