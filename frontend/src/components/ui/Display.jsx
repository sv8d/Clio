import React from 'react';
import { Inbox } from 'lucide-react';

const BADGE_TONES = ['neutral', 'bronze', 'sage', 'ochre', 'terracotta', 'mist'];

export function Badge({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`badge-${BADGE_TONES.includes(tone) ? tone : 'neutral'} ${className}`}>
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}

const STATUS = {
  present: { label: 'Present', tone: 'sage' },
  absent: { label: 'Absent', tone: 'terracotta' },
  late: { label: 'Late', tone: 'ochre' },
  excused: { label: 'Excused', tone: 'mist' },
};

export function StatusBadge({ status }) {
  const config = STATUS[status] || { label: status || 'Unknown', tone: 'neutral' };
  return <Badge tone={config.tone}>{config.label}</Badge>;
}

export function Avatar({ firstName, lastName, size = 36, className = '' }) {
  const initials = `${(firstName || '?')[0] || ''}${(lastName || '')[0] || ''}`.toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-bronze/30 bg-sand font-semibold text-bronze-dark ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Metric({ label, value, hint, icon: Icon, className = '' }) {
  return (
    <div className={`px-5 py-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold text-stone">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-bronze" strokeWidth={1.7} />}
      </div>
      <div className="mt-2 font-display text-[2rem] leading-none tracking-tight text-charcoal">
        {value}
      </div>
      {hint && <div className="mt-2 text-xs text-stone">{hint}</div>}
    </div>
  );
}

export function MetricStrip({ children, className = '' }) {
  return (
    <div className={`surface divide-x divide-line overflow-hidden ${className}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 [&>div]:border-line [&>div]:sm:border-b-0">
        {children}
      </div>
    </div>
  );
}

export function SectionHeader({ title, description, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div>
        <h2 className="font-display text-xl tracking-tight text-charcoal">{title}</h2>
        {description && <p className="mt-1 text-sm text-stone">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, action, className = '' }) {
  return (
    <header className={`mb-7 flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight tracking-tight text-charcoal sm:text-[2.15rem]">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-sand/60">
        <Icon className="h-5 w-5 text-bronze-dark" strokeWidth={1.6} />
      </span>
      <h3 className="mt-4 font-display text-lg text-charcoal">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-stone">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} />;
}

export function SkeletonRows({ rows = 5, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

export function ProgressBar({ value, tone = 'bronze', className = '' }) {
  const width = Math.max(0, Math.min(100, Number(value) || 0));
  const fill = { bronze: 'bg-bronze', sage: 'bg-sage-ink', terracotta: 'bg-terracotta-ink', ochre: 'bg-ochre-ink' }[tone] || 'bg-bronze';
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-parchment ${className}`} role="progressbar" aria-valuenow={width} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${fill} transition-[width] duration-500 ease-editorial`} style={{ width: `${width}%` }} />
    </div>
  );
}

export function Definition({ label, value, className = '' }) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-charcoal">{value ?? '—'}</dd>
    </div>
  );
}
