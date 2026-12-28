/**
 * Resilient In-Memory Storage Fallback
 * Used when MongoDB is temporarily disconnected or unavailable,
 * preventing server crashes and ensuring endpoints remain functional.
 */

class InMemoryStore {
  constructor() {
    this.readings = [];
    this.events = [];
    this.device = {
      deviceId: 'ESP32-C3-FIRE-NODE-01',
      displayName: 'FireSafe 360 Primary Monitor',
      createdAt: new Date(),
      lastSeenAt: null,
      firmwareVersion: 'v1.0.0-esp32c3',
      statusMetadata: {
        status: 'UNKNOWN',
        lastEntryId: null,
        lastFetchTime: null,
        lastError: null,
        cloudStatus: 'INITIALIZING'
      }
    };
    this.maxReadings = 1000;
    this.maxEvents = 500;
  }

  saveReading(reading) {
    // Prevent duplicate entries by sourceEntryId
    const existingIndex = this.readings.findIndex(r => r.sourceEntryId === reading.sourceEntryId);
    if (existingIndex !== -1) {
      return this.readings[existingIndex];
    }

    const doc = {
      _id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ...reading,
      ingestedAt: reading.ingestedAt || new Date(),
    };

    this.readings.unshift(doc);
    if (this.readings.length > this.maxReadings) {
      this.readings.pop();
    }
    return doc;
  }

  getLatestReading(deviceId) {
    if (deviceId) {
      return this.readings.find(r => r.deviceId === deviceId) || null;
    }
    return this.readings[0] || null;
  }

  getReadings({ deviceId, startDate, endDate, page = 1, limit = 50 } = {}) {
    let list = this.readings;
    if (deviceId) {
      list = list.filter(r => r.deviceId === deviceId);
    }
    if (startDate) {
      const start = new Date(startDate);
      list = list.filter(r => new Date(r.sourceTimestamp) >= start);
    }
    if (endDate) {
      const end = new Date(endDate);
      list = list.filter(r => new Date(r.sourceTimestamp) <= end);
    }

    const total = list.length;
    const startIndex = (page - 1) * limit;
    const items = list.slice(startIndex, startIndex + limit);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      readings: items
    };
  }

  saveEvent(event) {
    if (event.sourceEntryId && event.eventType) {
      const exists = this.events.some(
        e => e.sourceEntryId === event.sourceEntryId && e.eventType === event.eventType
      );
      if (exists) return null;
    }
    const doc = {
      _id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ...event,
      recordedAt: event.recordedAt || new Date()
    };
    this.events.unshift(doc);
    if (this.events.length > this.maxEvents) {
      this.events.pop();
    }
    return doc;
  }

  getEvents({ deviceId, eventType, severity, startDate, endDate, page = 1, limit = 50 } = {}) {
    let list = this.events;
    if (deviceId) {
      list = list.filter(e => e.deviceId === deviceId);
    }
    if (eventType) {
      list = list.filter(e => e.eventType === eventType);
    }
    if (severity) {
      list = list.filter(e => e.severity === severity);
    }
    if (startDate) {
      const start = new Date(startDate);
      list = list.filter(e => new Date(e.occurredAt) >= start);
    }
    if (endDate) {
      const end = new Date(endDate);
      list = list.filter(e => new Date(e.occurredAt) <= end);
    }

    const total = list.length;
    const startIndex = (page - 1) * limit;
    const items = list.slice(startIndex, startIndex + limit);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      events: items
    };
  }

  clearAll() {
    this.readings = [];
    this.events = [];
    this.device.lastSeenAt = null;
    this.device.statusMetadata = {
      status: 'AWAITING_DATA',
      lastEntryId: null,
      lastFetchTime: null,
      lastError: null,
      cloudStatus: 'AWAITING_CREDENTIALS'
    };
  }

  updateDevice(deviceInfo) {
    this.device = {
      ...this.device,
      ...deviceInfo,
      statusMetadata: {
        ...this.device.statusMetadata,
        ...(deviceInfo.statusMetadata || {})
      }
    };
    return this.device;
  }

  getDevice(deviceId) {
    return this.device;
  }
}

export const inMemoryStore = new InMemoryStore();
