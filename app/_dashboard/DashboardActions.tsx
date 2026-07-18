'use client';
import { useState } from 'react';
import { Modal } from '@/components/Modal';
import { useRouter } from 'next/navigation';

type Kind = null | 'task' | 'client' | 'payment' | 'expense' | 'plan' | 'tg-test' | 'tg-morning' | 'tg-night';

export function DashboardActions() {
  const [open, setOpen] = useState<Kind>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();

  async function fire(path: string, body?: any) {
    setBusy(true); setMsg('');
    try {
      const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const d = await r.json().catch(() => ({}));
      setMsg(d.ok === false ? `Error: ${d.error || r.statusText}` : 'Done.');
      router.refresh();
    } catch (e: any) {
      setMsg(`Error: ${e.message}`);
    } finally { setBusy(false); }
  }

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={() => setOpen('task')}>＋ Add task</button>
        <button className="btn btn-ghost" onClick={() => setOpen('client')}>＋ Client</button>
        <button className="btn btn-ghost" onClick={() => setOpen('payment')}>＋ Payment</button>
        <button className="btn btn-ghost" onClick={() => setOpen('expense')}>＋ Expense</button>
        <div className="flex-1" />
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/ai/plan-today')}>🤖 Generate today's plan</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/telegram/test')}>📨 Test Telegram</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/reminders/morning')}>☀️ Morning push</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/reminders/night')}>🌙 Night push</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/coach/hunt')}>🎯 Client hunt</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/coach/nudge')}>⏰ Nudge me</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => fire('/api/coach/motivate')}>🔥 Motivate</button>
      </div>
      {msg && <div className="mt-2 text-xs text-text-dim">{msg}</div>}

      <QuickTask open={open === 'task'} onClose={() => setOpen(null)} onSaved={() => router.refresh()} />
      <QuickClient open={open === 'client'} onClose={() => setOpen(null)} onSaved={() => router.refresh()} />
      <QuickPayment open={open === 'payment'} onClose={() => setOpen(null)} onSaved={() => router.refresh()} />
      <QuickExpense open={open === 'expense'} onClose={() => setOpen(null)} onSaved={() => router.refresh()} />
    </div>
  );
}

function QuickTask({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueAt, setDueAt] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    await fetch('/api/tasks', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, priority, dueAt: dueAt ? new Date(dueAt).toISOString() : null }),
    });
    setBusy(false); setTitle(''); setDueAt(''); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title="Add task" footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !title} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Send invoice to Acme" /></div>
      <div><label className="label">Priority</label>
        <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
        </select>
      </div>
      <div><label className="label">Due (datetime)</label><input className="input" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></div>
    </Modal>
  );
}

function QuickClient({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '' });
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    await fetch('/api/clients', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    setBusy(false); setForm({ name: '', email: '', phone: '', company: '' }); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title="Add client" footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !form.name} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      {(['name', 'email', 'phone', 'company'] as const).map((k) => (
        <div key={k}><label className="label">{k}</label><input className="input" value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
      ))}
    </Modal>
  );
}

function QuickPayment({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [clients, setClients] = useState<any[]>([]);
  const [form, setForm] = useState({ clientId: '', amount: 0, currency: 'INR', dueDate: '', notes: '' });
  const [busy, setBusy] = useState(false);
  async function load() { const r = await fetch('/api/clients'); const d = await r.json(); setClients(d.clients || []); }
  if (open && clients.length === 0) load();
  async function save() {
    setBusy(true);
    await fetch('/api/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, amount: Number(form.amount), dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null }) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title="Add payment" footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !form.clientId || !form.amount} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Client</label>
        <select className="input" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
          <option value="">Select…</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label">Amount</label><input className="input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
      <div><label className="label">Currency</label><input className="input" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
      <div><label className="label">Due date</label><input className="input" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
      <div><label className="label">Notes</label><textarea className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
    </Modal>
  );
}

function QuickExpense({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ amount: 0, category: '', method: '', notes: '' });
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'expense', amount: Number(form.amount), category: form.category, method: form.method, notes: form.notes }) });
    setBusy(false); onClose(); onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title="Add expense" footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy || !form.amount} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div><label className="label">Amount (INR)</label><input className="input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
      <div><label className="label">Category</label><input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="food, hosting…" /></div>
      <div><label className="label">Method</label><input className="input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} placeholder="upi, card, cash" /></div>
      <div><label className="label">Notes</label><textarea className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
    </Modal>
  );
}
