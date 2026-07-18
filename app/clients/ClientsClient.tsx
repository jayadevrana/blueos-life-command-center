'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';
import { StatusBadge } from '@/components/Badges';

export function ClientsClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  async function remove(id: string) {
    if (!confirm('Delete client and ALL projects/payments under them?')) return;
    await fetch(`/api/clients/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div>
      <div className="flex justify-between mb-3">
        <div className="text-sm text-text-dim">{initial.length} clients</div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>＋ New client</button>
      </div>
      <table className="table w-full">
        <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Projects</th><th>Pending ₹</th><th></th></tr></thead>
        <tbody>
          {initial.map((c) => {
            const pending = c.payments.filter((p: any) => p.status !== 'received' && p.status !== 'cancelled').reduce((s: number, p: any) => s + (p.amount - p.amountReceived), 0);
            return (
              <tr key={c.id}>
                <td className="font-medium">{c.name}</td>
                <td className="text-text-dim">{c.email || '—'}</td>
                <td><StatusBadge value={c.status} /></td>
                <td>{c.projects.length}</td>
                <td>{pending ? `₹${pending.toLocaleString('en-IN')}` : '—'}</td>
                <td className="text-right">
                  <button className="btn btn-ghost text-xs" onClick={() => { setEditing(c); setOpen(true); }}>Edit</button>
                  <button className="btn btn-danger text-xs ml-1" onClick={() => remove(c.id)}>Del</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ClientModal open={open} onClose={() => setOpen(false)} editing={editing} onSaved={() => router.refresh()} />
    </div>
  );
}

function ClientModal({ open, onClose, editing, onSaved }: any) {
  const blank = { name: '', email: '', phone: '', telegram: '', company: '', status: 'active', notes: '' };
  const [f, setF] = useState<any>(blank);
  if (open && editing && f.id !== editing.id) setF(editing);
  if (open && !editing && f.id) setF(blank);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    if (editing) await fetch(`/api/clients/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    else await fetch('/api/clients', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit client' : 'New client'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.name} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      {(['name','email','phone','telegram','company'] as const).map((k) => (
        <div key={k}><label className="label">{k}</label><input className="input" value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
      ))}
      <div><label className="label">Status</label>
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          {['lead','active','paused','completed','lost'].map((s) => <option key={s}>{s}</option>)}
        </select></div>
      <div><label className="label">Notes</label><textarea className="input" value={f.notes || ''} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
    </Modal>
  );
}
