import { prisma } from './db';
import { decrypt, encrypt } from './crypto';

export async function getSettings() {
  let s = await prisma.userSettings.findUnique({ where: { id: 1 } });
  if (!s) {
    s = await prisma.userSettings.create({ data: { id: 1 } });
  }
  return s;
}

// Optional hardcoded fallback. Leave empty and configure the API key via the
// Settings UI or the ANTHROPIC_API_KEY environment variable instead.
const HARDCODED_ANTHROPIC_KEY = '';

function ascii(s: string) {
  if (!s) return '';
  // Only printable ASCII allowed for tokens / API keys.
  return /^[\x20-\x7E]+$/.test(s) ? s : '';
}

export async function getResolvedSecrets() {
  const s = await getSettings();
  const dbKey = ascii(decrypt(s.anthropicApiKey || ''));
  const envKey = ascii((process.env.ANTHROPIC_API_KEY || '').trim());
  const apiKey = dbKey || envKey || HARDCODED_ANTHROPIC_KEY;

  const dbTg = ascii(decrypt(s.telegramBotToken || ''));
  const envTg = ascii((process.env.TELEGRAM_BOT_TOKEN || '').trim());
  const tgToken = dbTg || envTg || '';

  const tgChatId = (s.telegramChatId || process.env.TELEGRAM_CHAT_ID || '').trim();
  const model = (s.anthropicModel || process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6').trim();
  return { apiKey, tgToken, tgChatId, model, settings: s };
}

export async function updateSettings(input: {
  anthropicApiKey?: string;
  anthropicModel?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  morningReminderTime?: string;
  nightReminderTime?: string;
  enableMorning?: boolean;
  enableNight?: boolean;
  displayName?: string;
  enableNudges?: boolean;
  nudgeIntervalHours?: number;
  nudgeWindowStart?: string;
  nudgeWindowEnd?: string;
  enableClientHunt?: boolean;
  clientHuntTime?: string;
  enableMotivation?: boolean;
  motivationTime?: string;
  operatorPositioning?: string;
}) {
  const data: any = {};
  if (input.anthropicApiKey !== undefined) {
    data.anthropicApiKey = input.anthropicApiKey ? encrypt(input.anthropicApiKey) : null;
  }
  if (input.telegramBotToken !== undefined) {
    data.telegramBotToken = input.telegramBotToken ? encrypt(input.telegramBotToken) : null;
  }
  for (const k of [
    'anthropicModel', 'telegramChatId', 'morningReminderTime', 'nightReminderTime',
    'enableMorning', 'enableNight', 'displayName',
    'enableNudges', 'nudgeIntervalHours', 'nudgeWindowStart', 'nudgeWindowEnd',
    'enableClientHunt', 'clientHuntTime', 'enableMotivation', 'motivationTime',
    'operatorPositioning',
  ] as const) {
    if ((input as any)[k] !== undefined) (data as any)[k] = (input as any)[k];
  }
  await prisma.userSettings.upsert({
    where: { id: 1 },
    create: { id: 1, ...data },
    update: data,
  });
  return getSettings();
}
