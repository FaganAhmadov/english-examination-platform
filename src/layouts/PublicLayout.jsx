import { Link, Outlet } from 'react-router-dom';
import { BookOpenCheck, KeyRound, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../config/constants';

export function PublicLayout() {
  const { isAuthenticated, role } = useAuth();

  const dashboardPath =
    role === ROLES.ADMIN ? '/admin' : role === ROLES.TEACHER ? '/teacher' : '/student';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-navy-900">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">LexisExam</span>
              <span className="hidden text-xs text-slate-500 sm:block">English Assessment Suite</span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/join"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <KeyRound className="h-4 w-4 text-brand-600" />
              <span className="hidden sm:inline">Join by Code</span>
              <span className="sm:hidden">Code</span>
            </Link>

            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-navy-800"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">Student Register</span>
                  <span className="sm:hidden">Register</span>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4">
          LexisExam Online English Examination Platform &middot; Unofficial IELTS-style assessment practice &amp; institutional testing.
        </div>
      </footer>
    </div>
  );
}
