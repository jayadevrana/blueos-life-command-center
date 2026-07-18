'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';
import { Progress } from '@/components/Card';
import { StatusBadge } from '@/components/Badges';

export function GoalsClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  async function setProgress(id: string, p: number) {
    await fetch(`/api/goals/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ progress: p, status: p >= 100 ? 'completed' : undefined }) });
    router.refresh();
  }
  async function remove(id: string) {
    if (!confirm('Delete goal?')) return;
    await fetch(`/api/goals/${id}`, { method: 'DELETE' }); router.refresh();
  }

  const atRisk = initial.filter((g) => g.status === 'active' && g.targetDate && new Date(g.targetDate).getTime() - Date.now() < 14 * 86400000 && g.progress < 60);

  return (
    <div>
      <div className="flex justify-between mb-3">
        <div className="text-sm text-text-dim">{initial.length} goals • {atRisk.length} at risk</div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>＋ New goal</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {initial.map((g) => (
          <div key={g.id} className="bg-bg-soft p-4 rounded-md border border-border">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{g.title}</div>
              <StatusBadge value={g.status} />
            </div>
            <div className="text-xs text-text-dim mt-1">{g.type === 'long_term' ? 'Long-term' : 'Short-term'} • {g.category}{g.targetDate ? ` • target ${new Date(g.targetDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}` : ''}</div>
            {g.description && <div className="text-sm mt-2">{g.description}</div>}
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1"><Progress value={g.progress} /></div>
              <input type="number" className="bg-bg border border-border rounded px-2 py-0.5 text-sm w-16" value={g.progress} onChange={(e) => setProgress(g.id, Number(e.target.value))} />
              <span className="text-xs">%</span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button className="btn btn-ghost text-xs" onClick={() => { setEditing(g); setOpen(true); }}>Edit</button>
              <button className="btn btn-danger text-xs" onClick={() => remove(g.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <GoalModal open={open} onClose={() => setOpen(false)} editing={editing} onSaved={() => router.refresh()} />
    </div>
  );
}

function GoalModal({ open, onClose, editing, onSaved }: any) {
  const blank = { title: '', description: '', category: 'personal', type: 'short_term', targetDate: '', progress: 0, status: 'active' };
  const [f, setF] = useState<any>(blank);
  if (open && editing && f.id !== editing.id) setF({ ...editing, targetDate: editing.targetDate ? new Date(editing.targetDate).toISOString().slice(0, 10) : '' });
  if (open && !editing && f.id) setF(blank);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const body = { ...f, targetDate: f.targetDate ? new Date(f.targetDate).toISOString() : null, progress: Number(f.progress) || 0 };
    if (editing) await fetch(`/api/goals/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    else await fetch('/api/goals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit goal' : 'New goal'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.title} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Title</label><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
      <div><label className="label">Description</label><textarea className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Category</label>
          <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {['work','finance','health','learning','personal','freelance','other'].map((c) => <option key={c}>{c}</option>)}
          </select></div>
        <div><label className="label">Type</label>
          <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="short_term">short_term</option><option value="long_term">long_term</option>
          </select></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Target date</label><input className="input" type="date" value={f.targetDate || ''} onChange={(e) => setF({ ...f, targetDate: e.target.value })} /></div>
        <div><label className="label">Status</label>
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            {['active','paused','completed','cancelled'].map((c) => <option key={c}>{c}</option>)}
          </select></div>
      </div>
      <div><label className="label">Progress %</label><input className="input" type="number" value={f.progress} onChange={(e) => setF({ ...f, progress: e.target.value })} /></div>
    </Modal>
  );
}
