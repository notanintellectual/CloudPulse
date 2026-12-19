import mongoose from 'mongoose';

const monitorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    method: {
      type: String,
      enum: ['GET', 'HEAD'],
      default: 'GET',
    },
    expectedStatus: {
      type: Number,
      min: 100,
      max: 599,
      default: 200,
    },
    timeoutMs: {
      type: Number,
      min: 1000,
      max: 15000,
      default: 5000,
    },
    degradedThresholdMs: {
      type: Number,
      min: 200,
      max: 10000,
      default: 1500,
    },
    failureThreshold: {
      type: Number,
      min: 1,
      max: 5,
      default: 2,
    },
    status: {
      type: String,
      enum: ['PENDING', 'UP', 'DEGRADED', 'DOWN'],
      default: 'PENDING',
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    lastLatencyMs: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

monitorSchema.index({ userId: 1, createdAt: -1 });
monitorSchema.index({ isActive: 1 });

const Monitor = mongoose.model('Monitor', monitorSchema);
export default Monitor;
