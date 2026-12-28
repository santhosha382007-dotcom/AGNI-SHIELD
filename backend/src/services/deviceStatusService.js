import { config } from '../config/environment.js';

export const computeDeviceStatus = (lastSeenAt) => {
  if (!lastSeenAt) {
    return {
      status: 'OFFLINE',
      label: 'Awaiting Telemetry',
      color: 'gray',
      reason: 'Awaiting ThingSpeak channel credentials and incoming ESP32-C3 data.',
      secondsSinceLastSeen: null,
      staleThresholdSeconds: config.statusThresholds.staleSeconds,
      offlineThresholdSeconds: config.statusThresholds.offlineSeconds,
    };
  }

  const lastSeenDate = new Date(lastSeenAt);
  if (isNaN(lastSeenDate.getTime())) {
    return {
      status: 'UNKNOWN',
      label: 'Unknown / Malformed Time',
      color: 'gray',
      reason: 'Last seen timestamp is malformed.',
      secondsSinceLastSeen: null,
      staleThresholdSeconds: config.statusThresholds.staleSeconds,
      offlineThresholdSeconds: config.statusThresholds.offlineSeconds,
    };
  }

  const now = Date.now();
  const diffSeconds = Math.max(0, Math.floor((now - lastSeenDate.getTime()) / 1000));

  if (diffSeconds <= config.statusThresholds.staleSeconds) {
    return {
      status: 'ONLINE',
      label: 'Online',
      color: 'green',
      reason: `Heartbeat active (${diffSeconds}s ago)`,
      secondsSinceLastSeen: diffSeconds,
      staleThresholdSeconds: config.statusThresholds.staleSeconds,
      offlineThresholdSeconds: config.statusThresholds.offlineSeconds,
    };
  } else if (diffSeconds <= config.statusThresholds.offlineSeconds) {
    return {
      status: 'STALE',
      label: 'Stale',
      color: 'yellow',
      reason: `No updates for ${diffSeconds}s (exceeds ${config.statusThresholds.staleSeconds}s threshold)`,
      secondsSinceLastSeen: diffSeconds,
      staleThresholdSeconds: config.statusThresholds.staleSeconds,
      offlineThresholdSeconds: config.statusThresholds.offlineSeconds,
    };
  } else {
    return {
      status: 'OFFLINE',
      label: 'Offline',
      color: 'red',
      reason: `No updates for ${diffSeconds}s (exceeds ${config.statusThresholds.offlineSeconds}s offline limit)`,
      secondsSinceLastSeen: diffSeconds,
      staleThresholdSeconds: config.statusThresholds.staleSeconds,
      offlineThresholdSeconds: config.statusThresholds.offlineSeconds,
    };
  }
};
