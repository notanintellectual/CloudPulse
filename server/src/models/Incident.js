import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema({
  monitorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Monitor',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'],
    default: 'OPEN',
  },
  startedAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  acknowledgedAt: {
    type: Date,
    default: null,
  },
  resolvedAt: {
    type: Date,
    default: null,
  },
  durationSeconds: {
    type: Number,
    default: null,
  },
  triggerError: {
    type: String,
    required: true,
  },
  resolutionNote: {
    type: String,
    default: '',
    maxlength: 500,
  },
});

incidentSchema.index({ userId: 1, status: 1, startedAt: -1 });
incidentSchema.index({ monitorId: 1, status: 1 });

const Incident = mongoose.model('Incident', incidentSchema);
export default Incident;
