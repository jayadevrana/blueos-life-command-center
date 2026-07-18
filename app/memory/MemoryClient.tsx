'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';

export function MemoryClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  async function remove(id: string) {
    if (!confirm('Delete memory?')) return;
    await fetch(`/api/memory/${id}`, { method: 'DELETE' }); router.refresh();
  }
  async function pin(id: string, pinned: boolean) {
    await fetch(`/api/memory/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pinned }) });
    router.refresh();
  }

  return (
    <div>
      <div className="flex justify-between mb-3">
        <div className="text-sm text-text-dim">{initial.length} entries</div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>＋ Add memory</button>
      </div>
      <table className="table w-full">
        <thead><tr><th>Pin</th><th>Kind</th><th>Key</th><th>Value</th><th>Weight</th><th>Updated</th><th></th></tr></thead>
        <tbody>
          {initial.map((m) => (
            <tr key={m.id}>
              <td><button className="text-lg" onClick={() => pin(m.id, !m.pinned)}>{m.pinned ? '📌' : '📍'}</button></td>
              <td className="text-text-dim">{m.kind}</td>
              <td>{m.key || '—'}</td>
              <td className="max-w-[420px] truncate">{m.value}</td>
              <td>{m.weight}</td>
              <td className="text-text-dim text-xs">{new Date(m.updatedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
              <td className="text-right">
                <button className="btn btn-ghost text-xs" onClick={() => { setEditing(m); setOpen(true); }}>Edit</button>
                <button className="btn btn-danger text-xs ml-1" onClick={() => remove(m.id)}>Del</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <MemModal open={open} onClose={() => setOpen(false)} editing={editing} onSaved={() => router.refresh()} />
    </div>
  );
}

function MemModal({ open, onClose, editing, onSaved }: any) {
  const blank = { kind: 'fact', key: '', value: '', weight: 5, pinned: false };
  const [f, setF] = useState<any>(blank);
  if (open && editing && f.id !== editing.id) setF(editing);
  if (open && !editing && f.id) setF(blank);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    if (editing) await fetch(`/api/memory/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    else await fetch('/api/memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit memory' : 'New memory'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !f.value} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Kind</label>
          <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            {['profile','preference','fact','goal','project','recurring','note','summary'].map((s) => <option key={s}>{s}</option>)}
          </select></div>
        <div><label className="label">Weight 1-10</label><input className="input" type="number" min="1" max="10" value={f.weight} onChange={(e) => setF({ ...f, weight: Number(e.target.value) })} /></div>
      </div>
      <div><label className="label">Key</label><input className="input" value={f.key || ''} onChange={(e) => setF({ ...f, key: e.target.value })} /></div>
      <div><label className="label">Value</label><textarea className="input h-32" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /> Pin</label>
    </Modal>
  );
}
