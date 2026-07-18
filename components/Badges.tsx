import clsx from 'clsx';

export function StatusBadge({ value }: { value: string }) {
  const map: Record<string, string> = {
    todo: 'badge-todo',
    in_progress: 'badge-progress',
    done: 'badge-done',
    cancelled: 'badge-cancel',
    active: 'badge-progress',
    paused: 'badge-warn',
    completed: 'badge-done',
    lost: 'badge-cancel',
    lead: 'badge-medium',
    waiting_client: 'badge-warn',
    review: 'badge-warn',
    pending: 'badge-warn',
    partially_received: 'badge-warn',
    received: 'badge-done',
    overdue: 'badge-urgent',
  };
  return <span className={clsx(map[value] || 'badge-todo')}>{value.replaceAll('_', ' ')}</span>;
}

export function PriorityBadge({ value }: { value: string }) {
  const cls = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high', urgent: 'badge-urgent' }[value] || 'badge-low';
  return <span className={cls}>{value}</span>;
}
