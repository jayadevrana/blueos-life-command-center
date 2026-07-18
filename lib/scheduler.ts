import cron from 'node-cron';
import { getSettings } from './settings';
import { sendMorning, sendNight } from './reminders';
import { sendClientHunt, sendNudge, sendMotivation } from './coach';

let started = false;
const tasks: cron.ScheduledTask[] = [];

function parseTime(t: string) {
  const [h, m] = t.split(':').map((x) => parseInt(x, 10));
  return { h: isNaN(h) ? 7 : h, m: isNaN(m) ? 0 : m };
}

function safeRun(fn: () => Promise<any>) {
  return () => { fn().catch((e) => console.error('[scheduler] job failed', e)); };
}

export async function startScheduler() {
  if (started) return;
  started = true;
  await reloadScheduler();
}

export async function reloadScheduler() {
  tasks.forEach((t) => t.stop());
  tasks.length = 0;
  const s = await getSettings();

  if (s.enableMorning) {
    const { h, m } = parseTime(s.morningReminderTime);
    tasks.push(cron.schedule(`${m} ${h} * * *`, safeRun(sendMorning), { timezone: 'Asia/Kolkata' }));
    console.log(`[scheduler] morning @ ${h}:${String(m).padStart(2, '0')} IST`);
  }
  if (s.enableNight) {
    const { h, m } = parseTime(s.nightReminderTime);
    tasks.push(cron.schedule(`${m} ${h} * * *`, safeRun(sendNight), { timezone: 'Asia/Kolkata' }));
    console.log(`[scheduler] night @ ${h}:${String(m).padStart(2, '0')} IST`);
  }
  if (s.enableClientHunt) {
    const { h, m } = parseTime(s.clientHuntTime);
    tasks.push(cron.schedule(`${m} ${h} * * *`, safeRun(sendClientHunt), { timezone: 'Asia/Kolkata' }));
    console.log(`[scheduler] client-hunt @ ${h}:${String(m).padStart(2, '0')} IST`);
  }
  if (s.enableMotivation) {
    const { h, m } = parseTime(s.motivationTime);
    tasks.push(cron.schedule(`${m} ${h} * * *`, safeRun(sendMotivation), { timezone: 'Asia/Kolkata' }));
    console.log(`[scheduler] motivation @ ${h}:${String(m).padStart(2, '0')} IST`);
  }
  if (s.enableNudges) {
    const winS = parseTime(s.nudgeWindowStart);
    const winE = parseTime(s.nudgeWindowEnd);
    const interval = Math.max(1, Math.min(8, s.nudgeIntervalHours || 2));
    // Cron: at minute 0, every `interval` hours, but only between window
    const hourExpr = `${winS.h}-${winE.h}/${interval}`;
    tasks.push(cron.schedule(`0 ${hourExpr} * * 1-6`, safeRun(sendNudge), { timezone: 'Asia/Kolkata' }));
    console.log(`[scheduler] nudges every ${interval}h between ${winS.h}:00–${winE.h}:00 IST (Mon–Sat)`);
  }
}
