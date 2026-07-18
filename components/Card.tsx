import clsx from 'clsx';
import { ReactNode } from 'react';

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={clsx('card', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-3">
          {title && <h3 className="h-section">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = 'default' }: { label: string; value: ReactNode; hint?: string; tone?: 'default' | 'ok' | 'bad' | 'warn' }) {
  const toneCls = { default: 'text-text', ok: 'text-ok', bad: 'text-bad', warn: 'text-warn' }[tone];
  return (
    <div className="card">
      <div className="text-[10px] uppercase tracking-widest text-text-dim">{label}</div>
      <div className={clsx('mt-1 text-2xl font-semibold', toneCls)}>{value}</div>
      {hint && <div className="text-xs text-text-dim mt-1">{hint}</div>}
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
