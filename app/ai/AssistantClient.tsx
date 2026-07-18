'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AssistantClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>(initial);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingActions, setPendingActions] = useState<any[]>([]);

  async function send() {
    if (!input.trim() || busy) return;
    const userMsg = { role: 'user', content: input };
    setMessages((m) => [...m, userMsg]);
    setInput(''); setBusy(true);
    try {
      const r = await fetch('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: userMsg.content }) });
      const d = await r.json();
      setMessages((m) => [...m, { role: 'assistant', content: d.text || d.error || '(no reply)', meta: d.actions ? JSON.stringify({ actions: d.actions }) : null }]);
      if (d.actions?.length) setPendingActions(d.actions);
    } catch (e: any) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Error: ' + e.message }]);
    } finally { setBusy(false); }
  }

  async function approve(act: any) {
    setBusy(true);
    const r = await fetch('/api/ai/run-action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(act) });
    const d = await r.json();
    setMessages((m) => [...m, { role: 'system', content: d.ok ? `✅ ${act.name} executed` : `❌ ${act.name}: ${d.error}` }]);
    setPendingActions((p) => p.filter((a) => a !== act));
    setBusy(false); router.refresh();
  }

  const suggestions = [
    'What should I do today?',
    'What payments are pending?',
    'Which clients need follow-up?',
    'What goals are behind?',
    'Summarize my week',
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        {suggestions.map((s) => (
          <button key={s} className="btn btn-ghost text-xs" onClick={() => setInput(s)}>{s}</button>
        ))}
      </div>

      <div className="bg-bg-soft border border-border rounded-md p-3 h-[480px] overflow-auto scrollbar-thin space-y-3 mb-3">
        {messages.length === 0 && <div className="text-sm text-text-dim italic">Ask anything about your tasks, goals, clients, payments. Local memory + Claude.</div>}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-accent text-white' : m.role === 'system' ? 'bg-bg-hover text-text-dim border border-border italic' : 'bg-bg border border-border'}`}>
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-text-dim italic">BlueOS is thinking…</div>}
      </div>

      {pendingActions.length > 0 && (
        <div className="card mb-3 border-warn/40">
          <div className="text-xs uppercase text-warn mb-2">Proposed actions — confirm to execute</div>
          <ul className="space-y-2">
            {pendingActions.map((a, i) => (
              <li key={i} className="flex items-center justify-between bg-bg-soft rounded px-3 py-2">
                <code className="text-xs">{a.name}({JSON.stringify(a.input).slice(0, 200)})</code>
                <div className="flex gap-2">
                  <button className="btn btn-primary text-xs" onClick={() => approve(a)}>Approve</button>
                  <button className="btn btn-ghost text-xs" onClick={() => setPendingActions((p) => p.filter((x) => x !== a))}>Skip</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        <textarea className="input h-20 resize-none" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }} placeholder="Type. Cmd/Ctrl+Enter to send." />
        <button className="btn btn-primary" disabled={busy || !input.trim()} onClick={send}>Send</button>
      </div>
    </div>
  );
}
