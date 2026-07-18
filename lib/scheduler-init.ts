// Imported once via instrumentation hook.
import { startScheduler } from './scheduler';
import { startTelegramListener } from './telegram-listener';

declare global {
  // eslint-disable-next-line no-var
  var __blueosSchedulerStarted: boolean | undefined;
  // eslint-disable-next-line no-var
  var __blueosTgStarted: boolean | undefined;
}

if (!global.__blueosSchedulerStarted) {
  global.__blueosSchedulerStarted = true;
  startScheduler().catch((e) => console.error('scheduler start failed', e));
}
if (!global.__blueosTgStarted) {
  global.__blueosTgStarted = true;
  startTelegramListener().catch((e) => console.error('telegram listener failed', e));
}
export {};
