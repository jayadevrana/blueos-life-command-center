'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function RoutineClient({ initial }: { initial: { routine: any; recent: any[] } }) {
  const router = useRouter();
  const [r, setR] = useState({
    wakeTarget: initial.routine.wakeTarget, sleepTarget: initial.routine.sleepTarget,
    workStart: initial.routine.workStart, workEnd: initial.routine.workEnd,
    breakPrefs: initial.routine.breakPrefs,
    morningRoutine: safeArr(initial.routine.morningRoutine).join('\n'),
    nightRoutine: safeArr(initial.routine.nightRoutine).join('\n'),
  });
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState({ date: new Date().toISOString().slice(0, 10), wakeActual: '', sleepActual: '', deepWorkHrs: '', mood: '', energy: '', notes: '', wentWell: '', slipped: '' });

  async function saveRoutine() {
    setBusy(true);
    await fetch('/api/routine', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...r,
        morningRoutine: JSON.stringify(r.morningRoutine.split('\n').filter(Boolean)),
        nightRoutine: JSON.stringify(r.nightRoutine.split('\n').filter(Boolean)),
      }),
    });
    setBusy(false); router.refresh();
  }
  async function saveLog() {
    setBusy(true);
    await fetch('/api/daily-log', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...log,
        date: new Date(log.date).toISOString(),
        deepWorkHrs: log.deepWorkHrs ? Number(log.deepWorkHrs) : null,
        energy: log.energy ? Number(log.energy) : null,
      }),
    });
    setBusy(false); router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-3">
        <h4 className="h-section">Settings</h4>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Wake target</label><input className="input" type="time" value={r.wakeTarget} onChange={(e) => setR({ ...r, wakeTarget: e.target.value })} /></div>
          <div><label className="label">Sleep target</label><input className="input" type="time" value={r.sleepTarget} onChange={(e) => setR({ ...r, sleepTarget: e.target.value })} /></div>
          <div><label className="label">Work start</label><input className="input" type="time" value={r.workStart} onChange={(e) => setR({ ...r, workStart: e.target.value })} /></div>
          <div><label className="label">Work end</label><input className="input" type="time" value={r.workEnd} onChange={(e) => setR({ ...r, workEnd: e.target.value })} /></div>
        </div>
        <div><label className="label">Break preferences</label><input className="input" value={r.breakPrefs} onChange={(e) => setR({ ...r, breakPrefs: e.target.value })} /></div>
        <div><label className="label">Morning routine (one per line)</label><textarea className="input h-24" value={r.morningRoutine} onChange={(e) => setR({ ...r, morningRoutine: e.target.value })} /></div>
        <div><label className="label">Night routine (one per line)</label><textarea className="input h-24" value={r.nightRoutine} onChange={(e) => setR({ ...r, nightRoutine: e.target.value })} /></div>
        <button className="btn btn-primary" onClick={saveRoutine} disabled={busy}>{busy ? 'Saving…' : 'Save routine'}</button>
      </div>

      <div className="space-y-3">
        <h4 className="h-section">Log today</h4>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Date</label><input className="input" type="date" value={log.date} onChange={(e) => setLog({ ...log, date: e.target.value })} /></div>
          <div><label className="label">Mood</label><input className="input" value={log.mood} onChange={(e) => setLog({ ...log, mood: e.target.value })} placeholder="focused, low, mixed…" /></div>
          <div><label className="label">Wake actual</label><input className="input" type="time" value={log.wakeActual} onChange={(e) => setLog({ ...log, wakeActual: e.target.value })} /></div>
          <div><label className="label">Sleep actual</label><input className="input" type="time" value={log.sleepActual} onChange={(e) => setLog({ ...log, sleepActual: e.target.value })} /></div>
          <div><label className="label">Deep-work hrs</label><input className="input" type="number" step="0.25" value={log.deepWorkHrs} onChange={(e) => setLog({ ...log, deepWorkHrs: e.target.value })} /></div>
          <div><label className="label">Energy 1-10</label><input className="input" type="number" min="1" max="10" value={log.energy} onChange={(e) => setLog({ ...log, energy: e.target.value })} /></div>
        </div>
        <div><label className="label">What went well</label><textarea className="input" value={log.wentWell} onChange={(e) => setLog({ ...log, wentWell: e.target.value })} /></div>
        <div><label className="label">What slipped</label><textarea className="input" value={log.slipped} onChange={(e) => setLog({ ...log, slipped: e.target.value })} /></div>
        <div><label className="label">Notes</label><textarea className="input" value={log.notes} onChange={(e) => setLog({ ...log, notes: e.target.value })} /></div>
        <button className="btn btn-primary" onClick={saveLog} disabled={busy}>{busy ? 'Saving…' : 'Save log'}</button>

        <div className="mt-6">
          <h4 className="h-section mb-2">Last 14 days</h4>
          <table className="table w-full">
            <thead><tr><th>Date</th><th>Wake</th><th>Sleep</th><th>Deep</th><th>Mood</th><th>Energy</th></tr></thead>
            <tbody>
              {initial.recent.map((l) => (
                <tr key={l.id}>
                  <td>{new Date(l.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                  <td>{l.wakeActual || '—'}</td>
                  <td>{l.sleepActual || '—'}</td>
                  <td>{l.deepWorkHrs ?? '—'}</td>
                  <td>{l.mood || '—'}</td>
                  <td>{l.energy ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function safeArr(s: string): string[] { try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; } catch { return []; } }
