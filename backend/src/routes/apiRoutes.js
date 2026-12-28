import express from 'express';
import { config } from '../config/environment.js';
import { isMongoConnected } from '../database/connection.js';
import { inMemoryStore } from '../database/inMemoryStore.js';
import { Reading } from '../models/Reading.js';
import { Device } from '../models/Device.js';
import { Event } from '../models/Event.js';
import { computeDeviceStatus } from '../services/deviceStatusService.js';
import { ingestionService } from '../services/ingestionService.js';
import { thingspeakService } from '../services/thingspeakService.js';

const router = express.Router();

/**
 * GET /api/device
 * Returns current device status, last-seen time, and threshold definitions
 */
router.get('/device', async (req, res) => {
  try {
    const deviceId = req.query.deviceId || config.deviceId;
    let deviceData = null;

    if (isMongoConnected()) {
      deviceData = await Device.findOne({ deviceId }).lean();
    }
    if (!deviceData) {
      deviceData = inMemoryStore.getDevice(deviceId);
    }

    // Also get the latest reading to compute accurate heartbeat
    let latestReading = null;
    if (isMongoConnected()) {
      latestReading = await Reading.findOne({ deviceId }).sort({ sourceTimestamp: -1 }).lean();
    }
    if (!latestReading) {
      latestReading = inMemoryStore.getLatestReading(deviceId);
    }

    const lastSeenAt = latestReading ? latestReading.sourceTimestamp : (deviceData ? deviceData.lastSeenAt : null);
    const statusEvaluation = computeDeviceStatus(lastSeenAt);

    res.json({
      success: true,
      data: {
        deviceId: deviceData?.deviceId || deviceId,
        displayName: deviceData?.displayName || config.deviceDisplayName,
        firmwareVersion: deviceData?.firmwareVersion || 'v1.0.0-esp32c3',
        createdAt: deviceData?.createdAt || null,
        lastSeenAt: lastSeenAt || null,
        status: statusEvaluation.status,
        statusLabel: statusEvaluation.label,
        statusColor: statusEvaluation.color,
        statusReason: statusEvaluation.reason,
        secondsSinceLastSeen: statusEvaluation.secondsSinceLastSeen,
        thresholds: {
          staleThresholdSeconds: config.statusThresholds.staleSeconds,
          offlineThresholdSeconds: config.statusThresholds.offlineSeconds,
        },
        cloudStatus: deviceData?.statusMetadata?.cloudStatus || 'UNKNOWN',
        lastError: deviceData?.statusMetadata?.lastError || null,
        lastFetchTime: deviceData?.statusMetadata?.lastFetchTime || null,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to retrieve device status', message: err.message });
  }
});

/**
 * GET /api/readings/latest
 * Returns latest stored reading with units and status
 */
router.get('/readings/latest', async (req, res) => {
  try {
    const deviceId = req.query.deviceId || config.deviceId;
    let latest = null;

    if (isMongoConnected()) {
      latest = await Reading.findOne({ deviceId }).sort({ sourceTimestamp: -1 }).lean();
    }
    if (!latest) {
      latest = inMemoryStore.getLatestReading(deviceId);
    }

    if (!latest) {
      return res.json({
        success: true,
        data: null,
        message: 'No sensor readings recorded yet. Awaiting hardware transmission.'
      });
    }

    const deviceStatus = computeDeviceStatus(latest.sourceTimestamp);

    res.json({
      success: true,
      data: latest,
      meta: {
        units: config.sensorUnits,
        deviceStatus: deviceStatus.status,
        deviceStatusLabel: deviceStatus.label,
        secondsAgo: deviceStatus.secondsSinceLastSeen,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch latest reading', message: err.message });
  }
});

/**
 * GET /api/readings
 * Paginated historical readings with optional date filters
 * Query params: page, limit, startDate, endDate, deviceId
 */
router.get('/readings', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const deviceId = req.query.deviceId || config.deviceId;
    const { startDate, endDate } = req.query;

    const query = { deviceId };
    if (startDate || endDate) {
      query.sourceTimestamp = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) query.sourceTimestamp.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) query.sourceTimestamp.$lte = end;
      }
    }

    if (isMongoConnected()) {
      const skip = (page - 1) * limit;
      const [readings, total] = await Promise.all([
        Reading.find(query).sort({ sourceTimestamp: -1 }).skip(skip).limit(limit).lean(),
        Reading.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: readings,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
        meta: {
          units: config.sensorUnits,
          storage: 'mongodb'
        }
      });
    } else {
      // Memory store fallback
      const result = inMemoryStore.getReadings({ deviceId, startDate, endDate, page, limit });
      return res.json({
        success: true,
        data: result.readings,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
        meta: {
          units: config.sensorUnits,
          storage: 'in-memory-cache (MongoDB disconnected)'
        }
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to retrieve historical readings', message: err.message });
  }
});

/**
 * GET /api/events
 * Paginated event history with optional date and eventType filters
 */
router.get('/events', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const deviceId = req.query.deviceId || config.deviceId;
    const { eventType, severity, startDate, endDate } = req.query;

    const query = { deviceId };
    if (eventType) query.eventType = eventType;
    if (severity) query.severity = severity;
    if (startDate || endDate) {
      query.occurredAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) query.occurredAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) query.occurredAt.$lte = end;
      }
    }

    if (isMongoConnected()) {
      const skip = (page - 1) * limit;
      const [events, total] = await Promise.all([
        Event.find(query).sort({ occurredAt: -1 }).skip(skip).limit(limit).lean(),
        Event.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: events,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
        meta: {
          storage: 'mongodb'
        }
      });
    } else {
      const result = inMemoryStore.getEvents({ deviceId, eventType, severity, startDate, endDate, page, limit });
      return res.json({
        success: true,
        data: result.events,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
        meta: {
          storage: 'in-memory-cache (MongoDB disconnected)'
        }
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to retrieve event history', message: err.message });
  }
});

/**
 * POST /api/ingestion/run
 * Protected manual ingestion trigger for testing.
 * Does not expose unauthenticated public trigger.
 */
router.post('/ingestion/run', async (req, res) => {
  try {
    const authToken = req.headers['x-ingestion-token'] || req.query.token;
    const isDev = config.nodeEnv === 'development';

    // Allow in dev mode or with correct secret token
    if (!isDev && authToken !== config.ingestionSecretToken) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Protected ingestion endpoint requires valid x-ingestion-token header.'
      });
    }

    const resultsCount = Math.min(100, Math.max(5, parseInt(req.body?.results, 10) || 30));
    const summary = await ingestionService.runIngestion(resultsCount);

    res.json({
      success: summary.success !== false,
      data: summary
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Manual ingestion failed', message: err.message });
  }
});

/**
 * GET /api/config/mappings
 * Safe documentation endpoint for field mapping and units (no secrets)
 */
router.get('/config/mappings', (req, res) => {
  res.json({
    success: true,
    data: {
      fieldMapping: config.fieldMapping,
      sensorUnits: config.sensorUnits,
      hardwareComponents: [
        { name: 'DHT11', measurement: 'Temperature & Humidity', mappedField: `${config.fieldMapping.temperature}, ${config.fieldMapping.humidity}`, units: '°C, %' },
        { name: 'LDR (Photoresistor)', measurement: 'Ambient Light Intensity', mappedField: config.fieldMapping.light, units: config.sensorUnits.light },
        { name: 'Buzzer', measurement: 'Audible Alert State', mappedField: config.fieldMapping.buzzer, states: 'ACTIVE / OFF' },
        { name: 'SPDT Switch', measurement: 'Mode Switch Position', mappedField: config.fieldMapping.switchState, states: 'Reported State' },
      ],
      pollIntervalSeconds: config.thingspeak.pollIntervalSeconds,
      statusThresholds: config.statusThresholds,
    }
  });
});

/**
 * POST /api/demo/seed
 * Injects sample demo data for development/demonstration purposes.
 * MUST be prominently tagged as DEMO DATA as required by Section 8.
 */
router.post('/demo/seed', async (req, res) => {
  try {
    const count = Math.min(50, Math.max(5, parseInt(req.body?.count, 10) || 20));
    const baseTime = Date.now() - (count * 20 * 1000);
    const startEntryId = Math.floor(Math.random() * 8000) + 1000;

    const inserted = [];
    for (let i = 0; i < count; i++) {
      const entryId = startEntryId + i;
      const sourceTime = new Date(baseTime + (i * 20 * 1000));
      
      // Simulate typical fire detection telemetry
      const temp = Number((24.5 + Math.sin(i / 3) * 3.5 + (Math.random() * 0.8)).toFixed(1));
      const hum = Number((55.0 + Math.cos(i / 3) * 8.0 + (Math.random() * 1.5)).toFixed(1));
      const dist = Number((45.0 + Math.sin(i / 2) * 15.0 + (Math.random() * 2)).toFixed(1));
      const light = Math.floor(400 + Math.random() * 250);
      const ir1 = i % 7 === 0 ? 'DETECTED' : 'CLEAR';
      const ir2 = i % 9 === 0 ? 'DETECTED' : 'CLEAR';
      const buzzer = i % 11 === 0 ? 'ACTIVE' : 'OFF';

      const demoReading = {
        deviceId: config.deviceId,
        sourceEntryId: entryId,
        sourceTimestamp: sourceTime,
        ingestedAt: new Date(sourceTime.getTime() + 1200),
        temperatureC: temp,
        humidityPercent: hum,
        ir1State: ir1,
        ir2State: ir2,
        distanceCm: dist,
        lightValue: light,
        buzzerState: buzzer,
        ledState: ir1 === 'DETECTED' || ir2 === 'DETECTED' ? 'RED' : 'GREEN',
        switchState: 'MODE_AUTO',
        potentiometerValue: 512,
        isDemoData: true,
        rawFields: {
          field1: String(temp),
          field2: String(hum),
          field3: ir1,
          field4: ir2,
          field5: String(dist),
          field6: String(light),
          field7: buzzer,
          field8: ir1 === 'DETECTED' || ir2 === 'DETECTED' ? 'RED' : 'GREEN'
        }
      };

      await ingestionService.persistReading(demoReading);
      await ingestionService.evaluateEvents(demoReading);
      inserted.push(demoReading);
    }

    const latest = inserted[inserted.length - 1];
    await ingestionService.updateDeviceStatus(latest, 'DEMO_MODE_ACTIVE');

    res.json({
      success: true,
      message: `Successfully seeded ${count} DEMO DATA records for development testing.`,
      seededCount: count,
      latestEntryId: latest.sourceEntryId
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to seed demo data', message: err.message });
  }
});

/**
 * POST /api/demo/clear
 * Clears demo records
 */
router.post('/demo/clear', async (req, res) => {
  try {
    let deletedMongo = 0;
    if (isMongoConnected()) {
      const resReadings = await Reading.deleteMany({});
      const resEvents = await Event.deleteMany({});
      deletedMongo = resReadings.deletedCount + resEvents.deletedCount;
    }

    inMemoryStore.clearAll();

    res.json({
      success: true,
      message: 'All records cleared. System reset to awaiting hardware transmission.',
      deletedRecords: deletedMongo
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to clear demo data', message: err.message });
  }
});

export default router;
