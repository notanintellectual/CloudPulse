import Incident from '../models/Incident.js';
import AppError from '../utils/AppError.js';

export async function listIncidents(req, res) {
  const filter = { userId: req.user.id };
  const { status } = req.validatedQuery;
  if (status) filter.status = status;

  const incidents = await Incident.find(filter)
    .populate('monitorId', 'name url status')
    .sort({ startedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: incidents,
  });
}

export async function updateIncident(req, res) {
  const incident = await Incident.findOne({ _id: req.params.id, userId: req.user.id });

  if (!incident) {
    throw new AppError('Incident not found', 404, 'NOT_FOUND');
  }

  const { status, resolutionNote } = req.body;

  if (resolutionNote !== undefined) {
    incident.resolutionNote = resolutionNote;
  }

  if (status === 'ACKNOWLEDGED' && incident.status !== 'RESOLVED') {
    incident.status = 'ACKNOWLEDGED';
    if (!incident.acknowledgedAt) {
      incident.acknowledgedAt = new Date();
    }
  } else if (status === 'RESOLVED' && incident.status !== 'RESOLVED') {
    const resolvedAt = new Date();
    incident.status = 'RESOLVED';
    incident.resolvedAt = resolvedAt;
    incident.durationSeconds = Math.max(
      0,
      Math.round((resolvedAt.getTime() - incident.startedAt.getTime()) / 1000)
    );
  }

  await incident.save();
  await incident.populate('monitorId', 'name url status');

  res.status(200).json({
    success: true,
    data: incident,
  });
}
