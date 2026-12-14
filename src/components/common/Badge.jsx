import { cn } from '../../utils/formatters';

const TONES = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  navy: 'bg-navy-50 text-navy-800 border-navy-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        TONES[tone] || TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div className={cn('rounded-xl border border-slate-200 bg-white shadow-xs', padding, className)}>
      {children}
    </div>
  );
}
