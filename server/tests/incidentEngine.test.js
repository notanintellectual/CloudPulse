import { describe, expect, it } from '@jest/globals';
import Incident from '../src/models/Incident.js';
import Monitor from '../src/models/Monitor.js';
import User from '../src/models/User.js';
import { processCheckResult } from '../src/services/incidentEngine.js';

describe('Incident State Machine (incidentEngine)', () => {
  async function createTestMonitor(overrides = {}) {
    const user = await User.create({
      name: 'FSM User',
      email: `fsm-${Date.now()}-${Math.random()}@cloudpulse.dev`,
      passwordHash: 'hashed-value',
    });
    return Monitor.create({
      userId: user._id,
      name: 'Payments API',
      url: 'http://localhost:5000/api/simulator/target',
      failureThreshold: 2,
      degradedThresholdMs: 1000,
      ...overrides,
    });
  }

  it('opens 1 incident on threshold breach, avoids duplicates, and auto-resolves on recovery', async () => {
    let monitor = await createTestMonitor();
    const t0 = new Date('2026-01-01T10:00:00.000Z');
    const t1 = new Date('2026-01-01T10:01:00.000Z');
    const t2 = new Date('2026-01-01T10:02:00.000Z');
    const t3 = new Date('2026-01-01T10:03:00.000Z');

    // 1st failure (below threshold 2) -> NO incident
    const step1 = await processCheckResult(monitor, {
      statusCode: 500,
      latencyMs: 100,
      isSuccess: false,
      errorMessage: 'Expected HTTP 200, got 500',
      checkedAt: t0,
    });
    monitor = step1.monitor;
    expect(monitor.consecutiveFailures).toBe(1);
    expect(monitor.status).toBe('PENDING');
    expect(await Incident.countDocuments({ monitorId: monitor._id })).toBe(0);

    // 2nd consecutive failure -> DOWN + 1 OPEN incident
    const step2 = await processCheckResult(monitor, {
      statusCode: 500,
      latencyMs: 110,
      isSuccess: false,
      errorMessage: 'Expected HTTP 200, got 500',
      checkedAt: t1,
    });
    monitor = step2.monitor;
    expect(monitor.consecutiveFailures).toBe(2);
    expect(monitor.status).toBe('DOWN');
    expect(step2.incidentAction.type).toBe('CREATED');
    expect(await Incident.countDocuments({ monitorId: monitor._id })).toBe(1);

    // 3rd consecutive failure -> still DOWN, NO duplicate incident
    const step3 = await processCheckResult(monitor, {
      statusCode: 500,
      latencyMs: 95,
      isSuccess: false,
      errorMessage: 'Expected HTTP 200, got 500',
      checkedAt: t2,
    });
    monitor = step3.monitor;
    expect(monitor.consecutiveFailures).toBe(3);
    expect(monitor.status).toBe('DOWN');
    expect(step3.incidentAction.type).toBe('NONE');
    expect(await Incident.countDocuments({ monitorId: monitor._id })).toBe(1);

    // Recovery success -> resets failures, UP, resolves incident with exact durationSeconds
    const step4 = await processCheckResult(monitor, {
      statusCode: 200,
      latencyMs: 150,
      isSuccess: true,
      errorMessage: null,
      checkedAt: t3,
    });
    monitor = step4.monitor;
    expect(monitor.consecutiveFailures).toBe(0);
    expect(monitor.status).toBe('UP');
    expect(step4.incidentAction.type).toBe('RESOLVED');
    expect(step4.incidentAction.incident.status).toBe('RESOLVED');
    expect(step4.incidentAction.incident.durationSeconds).toBe(120);
  });

  it('marks recovered slow responses as DEGRADED while still resolving the open incident', async () => {
    let monitor = await createTestMonitor({ failureThreshold: 1, degradedThresholdMs: 1000 });
    const t0 = new Date('2026-01-01T11:00:00.000Z');
    const t1 = new Date('2026-01-01T11:01:30.000Z');

    const failStep = await processCheckResult(monitor, {
      statusCode: 503,
      latencyMs: 80,
      isSuccess: false,
      errorMessage: 'Expected HTTP 200, got 503',
      checkedAt: t0,
    });
    monitor = failStep.monitor;
    expect(monitor.status).toBe('DOWN');

    const recoverSlowStep = await processCheckResult(monitor, {
      statusCode: 200,
      latencyMs: 2200,
      isSuccess: true,
      errorMessage: null,
      checkedAt: t1,
    });
    expect(recoverSlowStep.monitor.status).toBe('DEGRADED');
    expect(recoverSlowStep.monitor.consecutiveFailures).toBe(0);
    expect(recoverSlowStep.incidentAction.type).toBe('RESOLVED');
    expect(recoverSlowStep.incidentAction.incident.durationSeconds).toBe(90);
  });
});
