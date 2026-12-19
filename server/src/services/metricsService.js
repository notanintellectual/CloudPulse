import mongoose from 'mongoose';
import CheckLog from '../models/CheckLog.js';

export const EMPTY_STATS = {
  totalChecks: 0,
  avgLatencyMs: null,
  maxLatencyMs: null,
  uptimePercent: null,
};

/**
 * Computes rolling uptime & latency stats for one or more monitors in a single
 * MongoDB aggregation pipeline (eliminates N+1 queries and division by zero).
 */
export async function getMonitorStatsMap(monitorIds, windowHours = 24) {
  const resultMap = new Map();
  if (!monitorIds || monitorIds.length === 0) return resultMap;

  const objectIds = monitorIds.map((id) =>
    id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(id)
  );
  const since = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  const stats = await CheckLog.aggregate([
    {
      $match: {
        monitorId: { $in: objectIds },
        checkedAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: '$monitorId',
        totalChecks: { $sum: 1 },
        successfulChecks: {
          $sum: { $cond: [{ $eq: ['$isSuccess', true] }, 1, 0] },
        },
        avgLatencyMs: { $avg: '$latencyMs' },
        maxLatencyMs: { $max: '$latencyMs' },
      },
    },
    {
      $project: {
        _id: 1,
        totalChecks: 1,
        avgLatencyMs: { $round: ['$avgLatencyMs', 0] },
        maxLatencyMs: 1,
        uptimePercent: {
          $cond: [
            { $eq: ['$totalChecks', 0] },
            null,
            {
              $round: [
                { $multiply: [{ $divide: ['$successfulChecks', '$totalChecks'] }, 100] },
                2,
              ],
            },
          ],
        },
      },
    },
  ]);

  for (const row of stats) {
    resultMap.set(row._id.toString(), {
      totalChecks: row.totalChecks,
      avgLatencyMs: row.avgLatencyMs,
      maxLatencyMs: row.maxLatencyMs,
      uptimePercent: row.uptimePercent,
    });
  }

  return resultMap;
}

export async function getSingleMonitorStats(monitorId, windowHours = 24) {
  const map = await getMonitorStatsMap([monitorId], windowHours);
  return map.get(monitorId.toString()) || { ...EMPTY_STATS };
}

export function computeSummaryKpis(enrichedMonitors, activeIncidents) {
  const totalMonitors = enrichedMonitors.length;

  const uptimeValues = enrichedMonitors
    .map((m) => m.stats24h?.uptimePercent)
    .filter((v) => typeof v === 'number');
  const latencyValues = enrichedMonitors
    .map((m) => m.stats24h?.avgLatencyMs)
    .filter((v) => typeof v === 'number');

  const overallUptimePercent =
    uptimeValues.length > 0
      ? Number((uptimeValues.reduce((a, b) => a + b, 0) / uptimeValues.length).toFixed(2))
      : null;

  const avgLatencyMs =
    latencyValues.length > 0
      ? Math.round(latencyValues.reduce((a, b) => a + b, 0) / latencyValues.length)
      : null;

  return {
    totalMonitors,
    activeIncidents,
    overallUptimePercent,
    avgLatencyMs,
  };
}
