import { cn } from '../../utils/formatters';

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'navy' }) {
  const iconTone =
    tone === 'blue'
      ? 'bg-blue-50 text-brand-600'
      : tone === 'green'
      ? 'bg-emerald-50 text-emerald-600'
      : tone === 'amber'
      ? 'bg-amber-50 text-amber-600'
      : 'bg-navy-50 text-navy-900';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-navy-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', iconTone)}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
