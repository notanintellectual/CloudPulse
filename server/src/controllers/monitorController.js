import CheckLog from '../models/CheckLog.js';
import Incident from '../models/Incident.js';
import Monitor from '../models/Monitor.js';
import { runSingleMonitorCheck } from '../services/incidentEngine.js';
import {
  computeSummaryKpis,
  EMPTY_STATS,
  getMonitorStatsMap,
  getSingleMonitorStats,
} from '../services/metricsService.js';
import AppError from '../utils/AppError.js';

export async function listMonitors(req, res) {
  const userId = req.user.id;
  const { status } = req.validatedQuery;

  const filter = { userId };
  if (status) filter.status = status;

  const [allUserMonitors, activeIncidents] = await Promise.all([
    Monitor.find({ userId }).sort({ createdAt: -1 }).lean(),
    Incident.countDocuments({ userId, status: { $in: ['OPEN', 'ACKNOWLEDGED'] } }),
  ]);

  const statsMap = await getMonitorStatsMap(
    allUserMonitors.map((m) => m._id),
    24
  );

  const enrichedAll = allUserMonitors.map((monitor) => {
    const stats24h = statsMap.get(monitor._id.toString()) || { ...EMPTY_STATS };
    return {
      ...monitor,
      uptimePercent: stats24h.uptimePercent,
      avgLatencyMs: stats24h.avgLatencyMs,
      stats24h,
    };
  });

  const filtered = status
    ? enrichedAll.filter((m) => m.status === status)
    : enrichedAll;

  const summary = computeSummaryKpis(enrichedAll, activeIncidents);

  res.status(200).json({
    success: true,
    data: filtered,
    meta: { summary },
  });
}

export async function createMonitor(req, res) {
  const monitor = await Monitor.create({
    ...req.body,
    userId: req.user.id,
  });

  res.status(201).json({
    success: true,
    data: monitor,
  });
}

export async function getMonitorById(req, res) {
  const limit = req.validatedQuery?.limit ?? 50;
  const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user.id }).lean();

  if (!monitor) {
    throw new AppError('Monitor not found', 404, 'NOT_FOUND');
  }

  const [stats24h, stats7d, recentLogs, activeIncident] = await Promise.all([
    getSingleMonitorStats(monitor._id, 24),
    getSingleMonitorStats(monitor._id, 24 * 7),
    CheckLog.find({ monitorId: monitor._id })
      .sort({ checkedAt: -1 })
      .limit(limit)
      .lean(),
    Incident.findOne({
      monitorId: monitor._id,
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
    }).lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      monitor,
      stats24h,
      stats7d,
      recentLogs,
      activeIncident,
    },
  });
}

export async function updateMonitor(req, res) {
  const monitor = await Monitor.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!monitor) {
    throw new AppError('Monitor not found', 404, 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: monitor,
  });
}

export async function deleteMonitor(req, res) {
  const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user.id });

  if (!monitor) {
    throw new AppError('Monitor not found', 404, 'NOT_FOUND');
  }

  await Promise.all([
    CheckLog.deleteMany({ monitorId: monitor._id }),
    Incident.deleteMany({ monitorId: monitor._id }),
    Monitor.deleteOne({ _id: monitor._id }),
  ]);

  res.status(200).json({
    success: true,
    data: { deletedId: monitor._id.toString() },
  });
}

export async function triggerMonitorCheck(req, res) {
  const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user.id });

  if (!monitor) {
    throw new AppError('Monitor not found', 404, 'NOT_FOUND');
  }

  const result = await runSingleMonitorCheck(monitor);

  res.status(200).json({
    success: true,
    data: result,
  });
}
