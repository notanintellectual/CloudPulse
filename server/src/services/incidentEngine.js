import CheckLog from '../models/CheckLog.js';
import Incident from '../models/Incident.js';
import Monitor from '../models/Monitor.js';
import { executeCheck } from './pingService.js';

export async function processCheckResult(monitor, result) {
  const checkLog = await CheckLog.create({
    monitorId: monitor._id,
    statusCode: result.statusCode,
    latencyMs: result.latencyMs,
    isSuccess: result.isSuccess,
    errorMessage: result.errorMessage,
    checkedAt: result.checkedAt || new Date(),
  });

  const previousStatus = monitor.status;
  let newStatus = previousStatus;
  let newConsecutiveFailures = monitor.consecutiveFailures || 0;
  let incidentAction = { type: 'NONE', incident: null };

  if (!result.isSuccess) {
    newConsecutiveFailures += 1;

    if (previousStatus === 'DOWN') {
      // Ongoing outage: stay DOWN and never create duplicate incidents
      newStatus = 'DOWN';
    } else if (newConsecutiveFailures >= monitor.failureThreshold) {
      newStatus = 'DOWN';
      const existingActive = await Incident.findOne({
        monitorId: monitor._id,
        status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      });

      if (!existingActive) {
        const incident = await Incident.create({
          monitorId: monitor._id,
          userId: monitor.userId,
          status: 'OPEN',
          startedAt: checkLog.checkedAt,
          triggerError: result.errorMessage || 'Health check failed',
        });
        incidentAction = { type: 'CREATED', incident };
      }
    }
    // Otherwise threshold not breached yet: keep current status unchanged
  } else {
    newConsecutiveFailures = 0;
    newStatus =
      result.latencyMs > monitor.degradedThresholdMs ? 'DEGRADED' : 'UP';

    if (previousStatus === 'DOWN') {
      const activeIncident = await Incident.findOne({
        monitorId: monitor._id,
        status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      });

      if (activeIncident) {
        const resolvedAt = checkLog.checkedAt;
        activeIncident.status = 'RESOLVED';
        activeIncident.resolvedAt = resolvedAt;
        activeIncident.durationSeconds = Math.max(
          0,
          Math.round((resolvedAt.getTime() - activeIncident.startedAt.getTime()) / 1000)
        );
        await activeIncident.save();
        incidentAction = { type: 'RESOLVED', incident: activeIncident };
      }
    }
  }

  const updatedMonitor = await Monitor.findByIdAndUpdate(
    monitor._id,
    {
      $set: {
        status: newStatus,
        consecutiveFailures: newConsecutiveFailures,
        lastCheckedAt: checkLog.checkedAt,
        lastLatencyMs: result.latencyMs,
      },
    },
    { new: true }
  );

  return { checkLog, monitor: updatedMonitor, incidentAction };
}

export async function runSingleMonitorCheck(monitor) {
  const result = await executeCheck(monitor);
  return processCheckResult(monitor, result);
}
