'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';
import { StatusBadge } from '@/components/Badges';

export function PaymentsClient({ initial }: { initial: { payments: any[]; clients: any[]; projects: any[] } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  async function setStatus(id: string, status: string) {
    if (status === 'received' && !confirm('Mark as fully received?')) return;
    await fetch(`/api/payments/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    router.refresh();
  }
  async function remove(id: string) {
    if (!confirm('Delete payment?')) return;
    await fetch(`/api/payments/${id}`, { method: 'DELETE' }); router.refresh();
  }

  return (
    <div>
      <div className="flex justify-between mb-3">
        <div className="text-sm text-text-dim">{initial.payments.length} payments</div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>＋ New invoice</button>
      </div>
      <table className="table w-full">
        <thead><tr><th>Client</th><th>Project</th><th>Amount</th><th>Received</th><th>Due</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {initial.payments.map((p: any) => (
            <tr key={p.id}>
              <td>{p.client?.name}</td>
              <td className="text-text-dim">{p.project?.name || '—'}</td>
              <td>{p.currency} {p.amount.toLocaleString('en-IN')}</td>
              <td>{p.amountReceived ? `₹${p.amountReceived.toLocaleString('en-IN')}` : '—'}</td>
              <td>{p.dueDate ? new Date(p.dueDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—'}</td>
              <td>
                <select className="bg-bg-soft border border-border text-xs rounded px-1 py-0.5" value={p.status} onChange={(e) => setStatus(p.id, e.target.value)}>
                  {['pending','partially_received','received','overdue','cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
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
      <PayModal open={open} onClose={() => setOpen(false)} editing={editing} clients={initial.clients} projects={initial.projects} onSaved={() => router.refresh()} />
    </div>
  );
}

function PayModal({ open, onClose, editing, clients, projects, onSaved }: any) {
  const blank = { clientId: '', projectId: '', amount: 0, currency: 'INR', dueDate: '', status: 'pending', amountReceived: 0, method: '', notes: '' };
  const [f, setF] = useState<any>(blank);
  if (open && editing && f.id !== editing.id) setF({ ...editing, dueDate: editing.dueDate ? new Date(editing.dueDate).toISOString().slice(0, 10) : '' });
  if (open && !editing && f.id) setF(blank);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const body = { ...f, amount: Number(f.amount), amountReceived: Number(f.amountReceived) || 0, dueDate: f.dueDate ? new Date(f.dueDate).toISOString() : null, projectId: f.projectId || null };
    if (editing) await fetch(`/api/payments/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    else await fetch('/api/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false); onClose(); onSaved();
  }
  const filteredProjects = projects.filter((p: any) => !f.clientId || p.clientId === f.clientId);
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit payment' : 'New invoice'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.clientId || !f.amount} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Client</label>
        <select className="input" value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value, projectId: '' })}>
          <option value="">Select…</option>
          {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></div>
      <div><label className="label">Project (optional)</label>
        <select className="input" value={f.projectId || ''} onChange={(e) => setF({ ...f, projectId: e.target.value })}>
          <option value="">—</option>
          {filteredProjects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Amount</label><input className="input" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><label className="label">Received</label><input className="input" type="number" value={f.amountReceived} onChange={(e) => setF({ ...f, amountReceived: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Currency</label><input className="input" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} /></div>
        <div><label className="label">Due</label><input className="input" type="date" value={f.dueDate || ''} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></div>
      </div>
      <div><label className="label">Status</label>
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          {['pending','partially_received','received','overdue','cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select></div>
      <div><label className="label">Method</label><input className="input" value={f.method || ''} onChange={(e) => setF({ ...f, method: e.target.value })} placeholder="upi, bank, stripe" /></div>
      <div><label className="label">Notes</label><textarea className="input" value={f.notes || ''} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
    </Modal>
  );
}
