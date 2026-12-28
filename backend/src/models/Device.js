import mongoose from 'mongoose';

const deviceSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    displayName: {
      type: String,
      required: true,
      default: 'FireSafe 360 Primary Monitor',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    lastSeenAt: {
      type: Date,
      default: null,
    },
    firmwareVersion: {
      type: String,
      default: 'v1.0.0-esp32c3',
    },
    statusMetadata: {
      status: {
        type: String,
        enum: ['ONLINE', 'STALE', 'OFFLINE', 'UNKNOWN'],
        default: 'UNKNOWN',
      },
      lastEntryId: {
        type: Number,
        default: null,
      },
      lastFetchTime: {
        type: Date,
        default: null,
      },
      lastError: {
        type: String,
        default: null,
      },
      cloudStatus: {
        type: String,
        default: 'NOT_CHECKED',
      }
    }
  },
  {
    timestamps: true,
  }
);

export const Device = mongoose.models.Device || mongoose.model('Device', deviceSchema);
