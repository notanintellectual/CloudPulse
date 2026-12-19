import mongoose from 'mongoose';

const SEVEN_DAYS_SECONDS = 604800;

const checkLogSchema = new mongoose.Schema({
  monitorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Monitor',
    required: true,
  },
  statusCode: {
    type: Number,
    default: null,
  },
  latencyMs: {
    type: Number,
    required: true,
    min: 0,
  },
  isSuccess: {
    type: Boolean,
    required: true,
  },
  errorMessage: {
    type: String,
    default: null,
  },
  checkedAt: {
    type: Date,
    default: Date.now,
  },
});

checkLogSchema.index({ monitorId: 1, checkedAt: -1 });
checkLogSchema.index({ checkedAt: 1 }, { expireAfterSeconds: SEVEN_DAYS_SECONDS });

const CheckLog = mongoose.model('CheckLog', checkLogSchema);
export default CheckLog;
