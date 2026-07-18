'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const NAV = [
  { href: '/', label: 'Today', icon: '🏠' },
  { href: '/tasks', label: 'Tasks', icon: '✅' },
  { href: '/goals', label: 'Goals', icon: '🎯' },
  { href: '/clients', label: 'Clients', icon: '👥' },
  { href: '/projects', label: 'Projects', icon: '📦' },
  { href: '/payments', label: 'Payments', icon: '💰' },
  { href: '/finance', label: 'Finance', icon: '📊' },
  { href: '/routine', label: 'Routine', icon: '🌅' },
  { href: '/ai', label: 'Ask BlueOS', icon: '🤖' },
  { href: '/memory', label: 'Memory', icon: '🧠' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="w-60 shrink-0 h-screen sticky top-0 bg-bg-soft border-r border-border flex flex-col">
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-glow shadow-glow grid place-items-center text-white font-bold">B</div>
          <div>
            <div className="font-semibold tracking-tight">BlueOS</div>
            <div className="text-[10px] text-text-dim uppercase tracking-widest">Life Command</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-auto scrollbar-thin py-3 px-2 space-y-0.5">
        {NAV.map((n) => {
          const active = n.href === '/' ? path === '/' : path?.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                active ? 'bg-bg-hover text-text shadow-glow' : 'text-text-dim hover:text-text hover:bg-bg-hover',
              )}
            >
              <span>{n.icon}</span>
              <span>{n.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="px-4 py-3 text-[10px] text-muted border-t border-border">
        Local-first • Asia/Kolkata
      </div>
    </aside>
  );
}
