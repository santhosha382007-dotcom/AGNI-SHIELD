import mongoose from 'mongoose';

const readingSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    sourceEntryId: {
      type: Number,
      required: true,
      unique: true, // Prevents duplicate inserts
      index: true,
    },
    sourceTimestamp: {
      type: Date,
      required: true,
      index: true,
    },
    ingestedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    temperatureC: {
      type: Number,
      default: null,
    },
    humidityPercent: {
      type: Number,
      default: null,
    },
    ir1State: {
      type: String,
      enum: ['DETECTED', 'CLEAR', 'UNKNOWN'],
      default: 'UNKNOWN',
    },
    ir2State: {
      type: String,
      enum: ['DETECTED', 'CLEAR', 'UNKNOWN'],
      default: 'UNKNOWN',
    },
    distanceCm: {
      type: Number,
      default: null,
    },
    lightValue: {
      type: Number,
      default: null,
    },
    buzzerState: {
      type: String,
      default: null,
    },
    ledState: {
      type: String,
      default: null,
    },
    switchState: {
      type: String,
      default: null,
    },
    lcdText: {
      type: String,
      default: null,
    },
    potentiometerValue: {
      type: Number,
      default: null,
    },
    rawFields: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

// Compound index on deviceId + sourceTimestamp as specified in requirements
readingSchema.index({ deviceId: 1, sourceTimestamp: -1 });

export const Reading = mongoose.models.Reading || mongoose.model('Reading', readingSchema);
