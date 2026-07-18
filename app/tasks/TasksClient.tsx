'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PriorityBadge, StatusBadge } from '@/components/Badges';
import { Modal } from '@/components/Modal';

type T = any;
const TABS = ['today', 'upcoming', 'overdue', 'completed', 'all'] as const;

function todayBounds() {
  const s = new Date(); s.setHours(0,0,0,0);
  const e = new Date(); e.setHours(23,59,59,999);
  return { s, e };
}

export function TasksClient({ initial }: { initial: { tasks: T[]; goals: T[]; projects: T[]; clients: T[] } }) {
  const router = useRouter();
  const [tab, setTab] = useState<typeof TABS[number]>('today');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);

  const filtered = useMemo(() => {
    const { s, e } = todayBounds();
    let arr = [...initial.tasks];
    if (tab === 'today') arr = arr.filter((t) => t.dueAt && new Date(t.dueAt) >= s && new Date(t.dueAt) <= e && t.status !== 'done');
    else if (tab === 'upcoming') arr = arr.filter((t) => t.dueAt && new Date(t.dueAt) > e && t.status !== 'done');
    else if (tab === 'overdue') arr = arr.filter((t) => t.dueAt && new Date(t.dueAt) < s && !['done', 'cancelled'].includes(t.status));
    else if (tab === 'completed') arr = arr.filter((t) => t.status === 'done');
    return arr;
  }, [initial.tasks, tab]);

  async function setStatus(id: string, status: string) {
    await fetch(`/api/tasks/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    router.refresh();
  }
  async function remove(id: string) {
    if (!confirm('Delete this task?')) return;
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <div className="flex bg-bg-soft rounded-md border border-border p-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 text-xs rounded ${tab === t ? 'bg-bg-hover text-text' : 'text-text-dim'}`}>{t}</button>
          ))}
        </div>
        <div className="flex-1" />
        <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>＋ New task</button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-sm text-text-dim italic py-8 text-center">No tasks here.</div>
      ) : (
        <table className="table w-full">
          <thead><tr><th>✓</th><th>Title</th><th>Due</th><th>Priority</th><th>Status</th><th>Goal/Project</th><th></th></tr></thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id}>
                <td><input type="checkbox" checked={t.status === 'done'} onChange={() => setStatus(t.id, t.status === 'done' ? 'todo' : 'done')} /></td>
                <td className="font-medium">{t.title}</td>
                <td>{t.dueAt ? new Date(t.dueAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                <td><PriorityBadge value={t.priority} /></td>
                <td>
                  <select className="bg-bg-soft border border-border text-xs rounded px-1 py-0.5" value={t.status} onChange={(e) => setStatus(t.id, e.target.value)}>
                    {['todo','in_progress','done','cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td className="text-xs text-text-dim">
                  {initial.goals.find((g) => g.id === t.goalId)?.title || initial.projects.find((p) => p.id === t.projectId)?.name || '—'}
                </td>
                <td className="text-right">
                  <button className="btn btn-ghost text-xs" onClick={() => { setEditing(t); setOpen(true); }}>Edit</button>
                  <button className="btn btn-danger text-xs ml-1" onClick={() => remove(t.id)}>Del</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <TaskModal open={open} onClose={() => setOpen(false)} editing={editing} initial={initial} onSaved={() => router.refresh()} />
    </div>
  );
}

function TaskModal({ open, onClose, editing, initial, onSaved }: any) {
  const [f, setF] = useState<any>(editing || { title: '', priority: 'medium', status: 'todo', dueAt: '', description: '', goalId: '', projectId: '', clientId: '', recurring: 'none', category: '' });
  if (open && editing && f.id !== editing.id) setF({ ...editing, dueAt: editing.dueAt ? new Date(editing.dueAt).toISOString().slice(0, 16) : '' });
  if (open && !editing && f.id) setF({ title: '', priority: 'medium', status: 'todo', dueAt: '', description: '', goalId: '', projectId: '', clientId: '', recurring: 'none', category: '' });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const body = { ...f, dueAt: f.dueAt ? new Date(f.dueAt).toISOString() : null, goalId: f.goalId || null, projectId: f.projectId || null, clientId: f.clientId || null };
    if (editing) await fetch(`/api/tasks/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    else await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit task' : 'New task'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.title} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Title</label><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
      <div><label className="label">Description</label><textarea className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Priority</label>
          <select className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
            {['low','medium','high','urgent'].map((p) => <option key={p}>{p}</option>)}
          </select></div>
        <div><label className="label">Status</label>
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            {['todo','in_progress','done','cancelled'].map((p) => <option key={p}>{p}</option>)}
          </select></div>
      </div>
      <div><label className="label">Due</label><input className="input" type="datetime-local" value={f.dueAt || ''} onChange={(e) => setF({ ...f, dueAt: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Goal</label>
          <select className="input" value={f.goalId || ''} onChange={(e) => setF({ ...f, goalId: e.target.value })}>
            <option value="">—</option>
            {initial.goals.map((g: any) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select></div>
        <div><label className="label">Project</label>
          <select className="input" value={f.projectId || ''} onChange={(e) => setF({ ...f, projectId: e.target.value })}>
            <option value="">—</option>
            {initial.projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Client</label>
          <select className="input" value={f.clientId || ''} onChange={(e) => setF({ ...f, clientId: e.target.value })}>
            <option value="">—</option>
            {initial.clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label className="label">Category</label><input className="input" value={f.category || ''} onChange={(e) => setF({ ...f, category: e.target.value })} /></div>
      </div>
    </Modal>
  );
}
