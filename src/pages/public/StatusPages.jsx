import { Link } from 'react-router-dom';
import { ShieldAlert, Wrench } from 'lucide-react';

export function UnauthorizedPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-navy-900">Access Restricted</h1>
      <p className="mt-2 text-sm text-slate-600">
        Your current account role does not have permission to view this page.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
      >
        Return Home
      </Link>
    </div>
  );
}

export function SetupRequiredPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <Wrench className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-navy-900">Supabase Configuration Required</h1>
      <p className="mt-2 text-sm text-slate-600">
        Set <code className="rounded bg-slate-100 px-1.5 py-0.5">VITE_SUPABASE_URL</code> and{' '}
        <code className="rounded bg-slate-100 px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code> in your{' '}
        <code className="rounded bg-slate-100 px-1.5 py-0.5">.env</code> file and run the SQL migrations in{' '}
        <code className="rounded bg-slate-100 px-1.5 py-0.5">supabase/migrations/</code>.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
      >
        Back to Home
      </Link>
    </div>
  );
}
