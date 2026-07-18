'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SettingsClient({ initial }: { initial: { s: any; apiMasked: string; tgMasked: string } }) {
  const router = useRouter();
  const [f, setF] = useState({
    displayName: initial.s.displayName,
    anthropicModel: initial.s.anthropicModel,
    morningReminderTime: initial.s.morningReminderTime,
    nightReminderTime: initial.s.nightReminderTime,
    enableMorning: initial.s.enableMorning,
    enableNight: initial.s.enableNight,
    telegramChatId: initial.s.telegramChatId || '',
    enableNudges: initial.s.enableNudges ?? true,
    nudgeIntervalHours: initial.s.nudgeIntervalHours ?? 2,
    nudgeWindowStart: initial.s.nudgeWindowStart ?? '10:00',
    nudgeWindowEnd: initial.s.nudgeWindowEnd ?? '19:00',
    enableClientHunt: initial.s.enableClientHunt ?? true,
    clientHuntTime: initial.s.clientHuntTime ?? '09:30',
    enableMotivation: initial.s.enableMotivation ?? true,
    motivationTime: initial.s.motivationTime ?? '13:30',
    operatorPositioning: initial.s.operatorPositioning ?? '',
  });
  const [secrets, setSecrets] = useState({ anthropicApiKey: '', telegramBotToken: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function save(includeSecrets = false) {
    setBusy(true); setMsg('');
    const body: any = { ...f };
    if (includeSecrets) {
      if (secrets.anthropicApiKey) body.anthropicApiKey = secrets.anthropicApiKey;
      if (secrets.telegramBotToken) body.telegramBotToken = secrets.telegramBotToken;
    }
    const r = await fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json();
    setMsg(d.ok === false ? `Error: ${d.error}` : 'Saved.');
    setSecrets({ anthropicApiKey: '', telegramBotToken: '' });
    setBusy(false); router.refresh();
  }

  async function clearSecret(field: 'anthropicApiKey' | 'telegramBotToken') {
    if (!confirm(`Clear ${field}?`)) return;
    await fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [field]: '' }) });
    router.refresh();
  }

  async function testTg() {
    const r = await fetch('/api/telegram/test', { method: 'POST' });
    const d = await r.json();
    setMsg(d.ok ? 'Test message sent.' : `Telegram error: ${d.error}`);
  }

  async function findChat() {
    setMsg('Looking up chat IDs from Telegram…');
    const r = await fetch('/api/telegram/find-chat');
    const d = await r.json();
    if (!d.ok) { setMsg(`Error: ${d.error}`); return; }
    if (!d.chats?.length) {
      setMsg('No chats found. Open Telegram → message your bot → click again.');
      return;
    }
    const first = d.chats[0];
    setF((p) => ({ ...p, telegramChatId: String(first.id) }));
    setMsg(`Found chat: ${first.title || first.id} (${first.type}). ID auto-filled. Click "Save settings" to persist.`);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Display name</label><input className="input" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} /></div>
        <div><label className="label">Anthropic model</label><input className="input" value={f.anthropicModel} onChange={(e) => setF({ ...f, anthropicModel: e.target.value })} placeholder="claude-sonnet-4-6" /></div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
        <div>
          <label className="label">Anthropic API key</label>
          <div className="text-xs text-text-dim mb-1">Saved: <code>{initial.apiMasked || '—'}</code></div>
          <input className="input" type="password" placeholder="paste new key to update" value={secrets.anthropicApiKey} onChange={(e) => setSecrets({ ...secrets, anthropicApiKey: e.target.value })} />
          <button className="btn btn-ghost text-xs mt-1" onClick={() => clearSecret('anthropicApiKey')}>Clear</button>
        </div>
        <div>
          <label className="label">Telegram bot token</label>
          <div className="text-xs text-text-dim mb-1">Saved: <code>{initial.tgMasked || '—'}</code></div>
          <input className="input" type="password" placeholder="123456:AB-CDEF..." value={secrets.telegramBotToken} onChange={(e) => setSecrets({ ...secrets, telegramBotToken: e.target.value })} />
          <button className="btn btn-ghost text-xs mt-1" onClick={() => clearSecret('telegramBotToken')}>Clear</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Telegram chat ID</label>
          <input className="input" value={f.telegramChatId} onChange={(e) => setF({ ...f, telegramChatId: e.target.value })} placeholder="e.g. 123456789" />
          <details className="mt-2 text-xs text-text-dim">
            <summary className="cursor-pointer">How to get my chat ID</summary>
            <ol className="list-decimal pl-5 mt-2 space-y-1">
              <li>Create bot in Telegram via @BotFather → save the token.</li>
              <li>Open Telegram, search your bot, send any message to it.</li>
              <li>Visit <code>https://api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code> in browser.</li>
              <li>Copy <code>chat.id</code> from the JSON.</li>
            </ol>
          </details>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Morning time IST</label><input className="input" type="time" value={f.morningReminderTime} onChange={(e) => setF({ ...f, morningReminderTime: e.target.value })} /></div>
          <div><label className="label">Night time IST</label><input className="input" type="time" value={f.nightReminderTime} onChange={(e) => setF({ ...f, nightReminderTime: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.enableMorning} onChange={(e) => setF({ ...f, enableMorning: e.target.checked })} /> Enable morning</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.enableNight} onChange={(e) => setF({ ...f, enableNight: e.target.checked })} /> Enable night</label>
        </div>
      </div>

      <div className="border-t border-border pt-4 space-y-3">
        <h4 className="h-section">Proactive coach</h4>
        <div><label className="label">Operator positioning (used by client-hunt + nudges)</label>
          <textarea className="input h-20" value={f.operatorPositioning} onChange={(e) => setF({ ...f, operatorPositioning: e.target.value })} placeholder="What you do, who you serve, your stack." />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.enableClientHunt} onChange={(e) => setF({ ...f, enableClientHunt: e.target.checked })} /> Daily client hunt</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.enableMotivation} onChange={(e) => setF({ ...f, enableMotivation: e.target.checked })} /> Mid-day motivation</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.enableNudges} onChange={(e) => setF({ ...f, enableNudges: e.target.checked })} /> Hourly nudges</label>
          <div><label className="label">Hunt time</label><input className="input" type="time" value={f.clientHuntTime} onChange={(e) => setF({ ...f, clientHuntTime: e.target.value })} /></div>
          <div><label className="label">Motivation time</label><input className="input" type="time" value={f.motivationTime} onChange={(e) => setF({ ...f, motivationTime: e.target.value })} /></div>
          <div><label className="label">Nudge every (hrs)</label><input className="input" type="number" min="1" max="8" value={f.nudgeIntervalHours} onChange={(e) => setF({ ...f, nudgeIntervalHours: Number(e.target.value) })} /></div>
          <div><label className="label">Nudge window start</label><input className="input" type="time" value={f.nudgeWindowStart} onChange={(e) => setF({ ...f, nudgeWindowStart: e.target.value })} /></div>
          <div><label className="label">Nudge window end</label><input className="input" type="time" value={f.nudgeWindowEnd} onChange={(e) => setF({ ...f, nudgeWindowEnd: e.target.value })} /></div>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button className="btn btn-primary" disabled={busy} onClick={() => save(true)}>{busy ? 'Saving…' : 'Save settings'}</button>
        <button className="btn btn-ghost" onClick={findChat}>🔎 Auto-detect chat ID</button>
        <button className="btn btn-ghost" onClick={testTg}>📨 Test Telegram</button>
        <button className="btn btn-ghost" onClick={async () => { await fetch('/api/coach/hunt', { method: 'POST' }); setMsg('Sent client-hunt to Telegram.'); }}>🎯 Send hunt now</button>
        <button className="btn btn-ghost" onClick={async () => { await fetch('/api/coach/nudge', { method: 'POST' }); setMsg('Nudge sent.'); }}>⏰ Send nudge</button>
        <button className="btn btn-ghost" onClick={async () => { await fetch('/api/coach/motivate', { method: 'POST' }); setMsg('Motivation sent.'); }}>🔥 Send motivation</button>
      </div>
      {msg && <div className="text-xs text-text-dim">{msg}</div>}
    </div>
  );
}
