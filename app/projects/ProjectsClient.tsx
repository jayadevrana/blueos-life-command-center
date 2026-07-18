'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';
import { StatusBadge } from '@/components/Badges';

export function ProjectsClient({ initial }: { initial: { projects: any[]; clients: any[] } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  async function setStatus(id: string, status: string) {
    await fetch(`/api/projects/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    router.refresh();
  }
  async function remove(id: string) {
    if (!confirm('Delete project?')) return;
    await fetch(`/api/projects/${id}`, { method: 'DELETE' }); router.refresh();
  }
  return (
    <div>
      <div className="flex justify-between mb-3">
        <div className="text-sm text-text-dim">{initial.projects.length} projects</div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>＋ New project</button>
      </div>
      <table className="table w-full">
        <thead><tr><th>Name</th><th>Client</th><th>Value</th><th>Deadline</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {initial.projects.map((p: any) => (
            <tr key={p.id}>
              <td className="font-medium">{p.name}</td>
              <td className="text-text-dim">{p.client?.name}</td>
              <td>{p.currency} {p.value.toLocaleString('en-IN')}</td>
              <td>{p.deadline ? new Date(p.deadline).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—'}</td>
              <td>
                <select className="bg-bg-soft border border-border text-xs rounded px-1 py-0.5" value={p.status} onChange={(e) => setStatus(p.id, e.target.value)}>
                  {['lead','active','waiting_client','review','completed','cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
              <td className="text-right">
                <button className="btn btn-ghost text-xs" onClick={() => { setEditing(p); setOpen(true); }}>Edit</button>
                <button className="btn btn-danger text-xs ml-1" onClick={() => remove(p.id)}>Del</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ProjectModal open={open} onClose={() => setOpen(false)} editing={editing} clients={initial.clients} onSaved={() => router.refresh()} />
    </div>
  );
}

function ProjectModal({ open, onClose, editing, clients, onSaved }: any) {
  const blank = { clientId: '', name: '', description: '', status: 'active', value: 0, currency: 'INR', deadline: '' };
  const [f, setF] = useState<any>(blank);
  if (open && editing && f.id !== editing.id) setF({ ...editing, deadline: editing.deadline ? new Date(editing.deadline).toISOString().slice(0, 10) : '' });
  if (open && !editing && f.id) setF(blank);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const body = { ...f, value: Number(f.value) || 0, deadline: f.deadline ? new Date(f.deadline).toISOString() : null };
    if (editing) await fetch(`/api/projects/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    else await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit project' : 'New project'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.name || !f.clientId} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Client</label>
        <select className="input" value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })}>
          <option value="">Select…</option>
          {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></div>
      <div><label className="label">Name</label><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="label">Description</label><textarea className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Value</label><input className="input" type="number" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
        <div><label className="label">Currency</label><input className="input" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} /></div>
      </div>
      <div><label className="label">Deadline</label><input className="input" type="date" value={f.deadline || ''} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div>
      <div><label className="label">Status</label>
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          {['lead','active','waiting_client','review','completed','cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select></div>
    </Modal>
  );
}
