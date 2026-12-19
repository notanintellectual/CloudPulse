import cron from 'node-cron';
import { env } from '../config/env.js';
import Monitor from '../models/Monitor.js';
import { runSingleMonitorCheck } from './incidentEngine.js';

const BATCH_SIZE = 10;

let cronTask = null;
let isRunning = false;

export async function runMonitorSweep() {
  if (isRunning) {
    console.warn('[MonitorWorker] Previous sweep still running; skipping tick.');
    return;
  }

  isRunning = true;
  try {
    const activeMonitors = await Monitor.find({ isActive: true });

    for (let i = 0; i < activeMonitors.length; i += BATCH_SIZE) {
      const batch = activeMonitors.slice(i, i + BATCH_SIZE);
      const settled = await Promise.allSettled(
        batch.map((monitor) => runSingleMonitorCheck(monitor))
      );

      for (const outcome of settled) {
        if (outcome.status === 'rejected') {
          console.error('[MonitorWorker] Check execution error:', outcome.reason?.message || outcome.reason);
        }
      }
    }
  } catch (err) {
    console.error('[MonitorWorker] Sweep failed:', err.message);
  } finally {
    isRunning = false;
  }
}

export function startWorker() {
  if (cronTask) return cronTask;

  cronTask = cron.schedule(env.checkIntervalCron, () => {
    void runMonitorSweep();
  });

  return cronTask;
}

export function stopWorker() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}
