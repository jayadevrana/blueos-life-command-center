// Standalone reminder scheduler. Run alongside `npm run dev` if you want a separate process.
// Otherwise the Next.js app already starts the scheduler via instrumentation.ts.
import 'dotenv/config';
import { startScheduler } from '../lib/scheduler';

startScheduler().then(() => {
  console.log('[blueos] standalone scheduler running. Ctrl+C to stop.');
}).catch((e) => { console.error(e); process.exit(1); });
