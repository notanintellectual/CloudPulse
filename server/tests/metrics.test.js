import { describe, expect, it } from '@jest/globals';
import CheckLog from '../src/models/CheckLog.js';
import Monitor from '../src/models/Monitor.js';
import User from '../src/models/User.js';
import { getSingleMonitorStats } from '../src/services/metricsService.js';

describe('Metrics Aggregation Pipeline (metricsService)', () => {
  async function createMonitor() {
    const user = await User.create({
      name: 'Metrics User',
      email: `metrics-${Date.now()}-${Math.random()}@cloudpulse.dev`,
      passwordHash: 'hashed-value',
    });
    return Monitor.create({
      userId: user._id,
      name: 'Auth Service',
      url: 'http://localhost:5000/api/simulator/target',
    });
  }

  it('returns null uptimePercent and null avgLatencyMs when a monitor has 0 logs', async () => {
    const monitor = await createMonitor();
    const stats = await getSingleMonitorStats(monitor._id, 24);

    expect(stats.totalChecks).toBe(0);
    expect(stats.uptimePercent).toBeNull();
    expect(stats.avgLatencyMs).toBeNull();
    expect(stats.maxLatencyMs).toBeNull();
  });

  it('computes 75% uptime and rounded average latency while excluding logs older than 24h', async () => {
    const monitor = await createMonitor();
    const now = Date.now();

    await CheckLog.insertMany([
      { monitorId: monitor._id, statusCode: 200, latencyMs: 100, isSuccess: true, checkedAt: new Date(now - 60_000) },
      { monitorId: monitor._id, statusCode: 200, latencyMs: 200, isSuccess: true, checkedAt: new Date(now - 120_000) },
      { monitorId: monitor._id, statusCode: 200, latencyMs: 300, isSuccess: true, checkedAt: new Date(now - 180_000) },
      { monitorId: monitor._id, statusCode: 500, latencyMs: 400, isSuccess: false, checkedAt: new Date(now - 240_000) },
      // Older than 24h -> must be excluded from 24h window
      { monitorId: monitor._id, statusCode: 500, latencyMs: 9000, isSuccess: false, checkedAt: new Date(now - 26 * 60 * 60 * 1000) },
    ]);

    const stats24h = await getSingleMonitorStats(monitor._id, 24);
    expect(stats24h.totalChecks).toBe(4);
    expect(stats24h.uptimePercent).toBe(75);
    expect(stats24h.avgLatencyMs).toBe(250);
    expect(stats24h.maxLatencyMs).toBe(400);

    const stats7d = await getSingleMonitorStats(monitor._id, 24 * 7);
    expect(stats7d.totalChecks).toBe(5);
    expect(stats7d.uptimePercent).toBe(60);
  });
});
