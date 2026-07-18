'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';

export function FinanceClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  async function remove(id: string) {
    if (!confirm('Delete transaction?')) return;
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' }); router.refresh();
  }
  return (
    <div>
      <div className="flex justify-end mb-2"><button className="btn btn-primary" onClick={() => setOpen(true)}>＋ Transaction</button></div>
      <table className="table w-full">
        <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Category</th><th>Notes</th><th></th></tr></thead>
        <tbody>
          {initial.map((t) => (
            <tr key={t.id}>
              <td>{new Date(t.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
              <td className={t.type === 'income' ? 'text-ok' : t.type === 'expense' ? 'text-bad' : ''}>{t.type}</td>
              <td>{t.currency} {t.amount.toLocaleString('en-IN')}</td>
              <td>{t.category || '—'}</td>
              <td className="text-text-dim">{t.notes || '—'}</td>
              <td className="text-right"><button className="btn btn-danger text-xs" onClick={() => remove(t.id)}>Del</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <TxModal open={open} onClose={() => setOpen(false)} onSaved={() => router.refresh()} />
    </div>
  );
}

function TxModal({ open, onClose, onSaved }: any) {
  const [f, setF] = useState({ type: 'expense', amount: 0, currency: 'INR', category: '', method: '', notes: '', date: new Date().toISOString().slice(0, 10) });
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, amount: Number(f.amount), date: new Date(f.date).toISOString() }) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title="New transaction" footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.amount} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Type</label>
          <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            {['income','expense','transfer'].map((s) => <option key={s}>{s}</option>)}
          </select></div>
        <div><label className="label">Date</label><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Amount</label><input className="input" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} /></div>
        <div><label className="label">Currency</label><input className="input" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} /></div>
      </div>
      <div><label className="label">Category</label><input className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></div>
      <div><label className="label">Method</label><input className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} /></div>
      <div><label className="label">Notes</label><textarea className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
    </Modal>
  );
}
