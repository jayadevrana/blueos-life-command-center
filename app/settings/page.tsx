import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { getSettings } from '@/lib/settings';
import { decrypt, maskSecret } from '@/lib/crypto';
import { SettingsClient } from './SettingsClient';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const s = await getSettings();
  const apiMasked = maskSecret(decrypt(s.anthropicApiKey || ''));
  const tgMasked = maskSecret(decrypt(s.telegramBotToken || ''));
  return (
    <>
      <Topbar title="Settings" />
      <div className="p-6 space-y-4">
        <Card title="Secrets — local only">
          <SettingsClient initial={{ s, apiMasked, tgMasked }} />
        </Card>
        <Card title="Backup">
          <BackupBlock />
        </Card>
        <div className="text-xs text-text-dim">
          Tokens are AES-256-GCM encrypted at rest with the key from <code>BLUEOS_SECRET</code> in <code>.env</code>. Never commit <code>.env</code> or <code>prisma/dev.db</code>. Anthropic and Telegram calls run server-side only.
        </div>
      </div>
    </>
  );
}

function BackupBlock() {
  return (
    <div className="flex flex-wrap gap-2">
      <a className="btn btn-ghost" href="/api/backup/export" target="_blank" rel="noreferrer">⬇️ Export JSON backup</a>
      <a className="btn btn-ghost" href="/api/export/transactions.csv" target="_blank" rel="noreferrer">⬇️ Transactions CSV</a>
      <a className="btn btn-ghost" href="/api/export/payments.csv" target="_blank" rel="noreferrer">⬇️ Payments CSV</a>
      <a className="btn btn-ghost" href="/api/export/tasks.csv" target="_blank" rel="noreferrer">⬇️ Tasks CSV</a>
    </div>
  );
}
