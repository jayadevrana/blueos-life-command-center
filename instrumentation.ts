export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Force-override any empty/blank shell-exported vars (e.g. macOS sets ANTHROPIC_API_KEY="").
    const dotenv = await import('dotenv');
    dotenv.config({ path: '.env', override: true });
    await import('./lib/scheduler-init');
  }
}
