'use client';
import { useEffect, useState } from 'react';

export function Topbar({ title }: { title: string }) {
  const [now, setNow] = useState('');
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="h-14 sticky top-0 z-20 bg-bg/80 backdrop-blur border-b border-border flex items-center justify-between px-6">
      <div className="font-semibold text-lg">{title}</div>
      <div className="text-xs text-text-dim font-mono">{now} IST</div>
    </div>
  );
}
