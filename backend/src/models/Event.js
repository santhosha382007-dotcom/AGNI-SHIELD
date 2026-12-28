import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    eventType: {
      type: String,
      required: true,
      index: true,
    },
    severity: {
      type: String,
      default: 'HIGH',
      index: true,
    },
    sensorName: {
      type: String,
      required: true,
    },
    eventValue: {
      type: String,
      required: true,
    },
    problem: {
      type: String,
      default: '',
    },
    rootCause: {
      type: String,
      default: '',
    },
    actionTaken: {
      type: String,
      default: '',
    },
    occurredAt: {
      type: Date,
      required: true,
      index: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    sourceEntryId: {
      type: Number,
      required: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
    },
    isDemoData: {
      type: Boolean,
      default: false,
    }
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ deviceId: 1, occurredAt: -1 });

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
