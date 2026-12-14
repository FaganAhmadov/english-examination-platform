import { Link } from 'react-router-dom';
import {
  BookOpenCheck,
  Headphones,
  BookOpen,
  PenTool,
  ShieldCheck,
  Clock,
  Users,
  CheckCircle2,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../config/constants';

export function LandingPage() {
  const { isAuthenticated, role, isConfigured } = useAuth();
  const dashboardPath =
    role === ROLES.ADMIN ? '/admin' : role === ROLES.TEACHER ? '/teacher' : '/student';

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                <BookOpenCheck className="h-3.5 w-3.5" />
                IELTS-Inspired Assessment Workspace
              </span>
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-navy-900 sm:text-5xl">
                Focused Online English Examinations for Institutions &amp; Learners
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                A distraction-free two-panel examination player for Listening, Reading, and Writing, paired with a full Teacher Exam Builder, scheduled group sessions, and combined AI + teacher evaluation.
              </p>

              {!isConfigured && (
                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <strong>Supabase Setup Pending:</strong> Connect your free-tier Supabase project in{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">.env</code> to enable authentication, database persistence, and exam sessions.
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800"
                  >
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
                    >
                      Start as Student
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/join"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <KeyRound className="h-4 w-4 text-brand-600" />
                      Enter Access Code
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Two-panel preview illustration */}
            <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-sm">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 bg-navy-900 px-4 py-2.5 text-xs text-white">
                  <span className="font-semibold">Academic Mock Test &middot; Reading</span>
                  <span className="rounded bg-navy-800 px-2 py-0.5 font-mono">58:42</span>
                </div>
                <div className="grid divide-x divide-slate-200 sm:grid-cols-2">
                  <div className="space-y-2 p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">
                      Passage 1 (Independent Scroll)
                    </span>
                    <div className="h-3 w-3/4 rounded bg-slate-200" />
                    <div className="h-2.5 w-full rounded bg-slate-100" />
                    <div className="h-2.5 w-5/6 rounded bg-slate-100" />
                    <div className="h-2.5 w-full rounded bg-slate-100" />
                    <div className="h-2.5 w-4/5 rounded bg-slate-100" />
                  </div>
                  <div className="space-y-3 p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Questions 1–5
                    </span>
                    <div className="rounded-lg border border-slate-200 p-2.5">
                      <div className="h-2.5 w-2/3 rounded bg-slate-200" />
                      <div className="mt-2 flex gap-2">
                        <span className="rounded border border-brand-500 bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                          TRUE
                        </span>
                        <span className="rounded border border-slate-200 px-2 py-0.5 text-[10px] text-slate-600">
                          FALSE
                        </span>
                        <span className="rounded border border-slate-200 px-2 py-0.5 text-[10px] text-slate-600">
                          NOT GIVEN
                        </span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-2.5">
                      <div className="h-2.5 w-1/2 rounded bg-slate-200" />
                      <div className="mt-2 h-6 rounded border border-slate-200 bg-slate-50" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-navy-900">Built for Authentic Examination Workflows</h2>
          <p className="mt-2 text-sm text-slate-600">
            Every role—Student, Teacher, and Administrator—gets purpose-built tools backed by PostgreSQL Row Level Security.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Headphones,
              title: 'Listening Assessment',
              desc: 'Sectioned audio playback with configurable replay limits, diagrams, and 10+ IELTS question formats.',
            },
            {
              icon: BookOpen,
              title: 'Two-Panel Reading',
              desc: 'Side-by-side passage and question panels with independent vertical scrolling and mobile tab switching.',
            },
            {
              icon: PenTool,
              title: 'Writing & Dual Grading',
              desc: 'Word-counted response editor with autosave, optional AI-assisted rubric feedback, and teacher approval.',
            },
            {
              icon: Clock,
              title: 'Server-Authoritative Timing',
              desc: 'Deadlines enforced in PostgreSQL with continuous autosave, refresh recovery, and auto-submission.',
            },
            {
              icon: Users,
              title: 'Individual & Group Sessions',
              desc: 'Run self-paced practice or scheduled group cohorts using secure access codes and live monitoring.',
            },
            {
              icon: ShieldCheck,
              title: 'Protected Answer Keys',
              desc: 'Answer keys are isolated from student queries and graded inside trusted database functions.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-600">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Disclaimer: This platform provides unofficial IELTS-style practice and institutional assessments. It does not issue official IELTS certificates.
          </span>
        </div>
      </section>
    </div>
  );
}
