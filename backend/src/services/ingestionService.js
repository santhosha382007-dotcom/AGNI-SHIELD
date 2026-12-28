import { config } from '../config/environment.js';
import { isMongoConnected } from '../database/connection.js';
import { inMemoryStore } from '../database/inMemoryStore.js';
import { Reading } from '../models/Reading.js';
import { Device } from '../models/Device.js';
import { Event } from '../models/Event.js';
import { thingspeakService } from './thingspeakService.js';
import { computeDeviceStatus } from './deviceStatusService.js';

class IngestionService {
  constructor() {
    this.pollTimer = null;
    this.isIngesting = false;
    this.lastIngestionRun = null;
    this.lastIngestionSummary = null;
    this.previousIrStates = {
      ir1: null,
      ir2: null,
      buzzer: null,
      switch: null
    };
    this.previousHazardState = {
      alarmType: null
    };
    this.hasSyncedHistory = false;
  }

  /**
   * Parse a raw value for IR sensors defensively.
   */
  parseDigitalSensor(val) {
    if (val === null || val === undefined || val === '') return 'UNKNOWN';
    const s = String(val).trim().toUpperCase();
    if (s === '1' || s === 'DETECTED' || s === 'HIGH' || s === 'TRUE' || s === 'ACTIVE') {
      return 'DETECTED';
    }
    if (s === '0' || s === 'CLEAR' || s === 'LOW' || s === 'FALSE' || s === 'INACTIVE') {
      return 'CLEAR';
    }
    return 'UNKNOWN';
  }

  /**
   * Parse numeric floating point values defensively.
   */
  parseNumeric(val) {
    if (val === null || val === undefined || val === '') return null;
    const num = parseFloat(val);
    return isNaN(num) ? null : num;
  }

  /**
   * Map raw ThingSpeak feed entry to normalized reading format
   */
  mapFeedToReading(feed, deviceId = config.deviceId) {
    const rawFields = {};
    for (let i = 1; i <= 8; i++) {
      if (feed[`field${i}`] !== undefined) {
        rawFields[`field${i}`] = feed[`field${i}`];
      }
    }

    const mapping = config.fieldMapping;

    const tempVal = mapping.temperature ? feed[mapping.temperature] : null;
    const humVal = mapping.humidity ? feed[mapping.humidity] : null;
    const lightVal = mapping.light ? feed[mapping.light] : null;
    const buzzVal = mapping.buzzer ? feed[mapping.buzzer] : null;
    const rgbVal = mapping.rgbLed ? feed[mapping.rgbLed] : null;
    const swVal = mapping.switchState ? feed[mapping.switchState] : null;
    const lcdVal = mapping.lcdText ? feed[mapping.lcdText] : null;

    const sourceTimestamp = feed.created_at ? new Date(feed.created_at) : new Date();

    return {
      deviceId,
      sourceEntryId: parseInt(feed.entry_id, 10),
      sourceTimestamp: isNaN(sourceTimestamp.getTime()) ? new Date() : sourceTimestamp,
      ingestedAt: new Date(),
      temperatureC: this.parseNumeric(tempVal),
      humidityPercent: this.parseNumeric(humVal),
      lightValue: this.parseNumeric(lightVal),
      buzzerState: buzzVal ? String(buzzVal).trim() : null,
      ledState: rgbVal ? String(rgbVal).trim() : null,
      switchState: swVal ? String(swVal).trim() : null,
      lcdText: lcdVal ? String(lcdVal).trim() : null,
      rawFields,
      isDemoData: Boolean(feed.isDemoData),
    };
  }

  /**
   * Save a normalized reading into MongoDB or in-memory fallback.
   * Prevents duplicates using sourceEntryId.
   */
  async persistReading(reading) {
    let savedDoc = null;
    let isDuplicate = false;

    if (isMongoConnected()) {
      try {
        const existing = await Reading.findOne({ sourceEntryId: reading.sourceEntryId }).lean();
        if (existing) {
          isDuplicate = true;
          savedDoc = existing;
        } else {
          savedDoc = await Reading.create(reading);
        }
      } catch (err) {
        // Handle race conditions or duplicate key error (code 11000)
        if (err.code === 11000) {
          isDuplicate = true;
          savedDoc = await Reading.findOne({ sourceEntryId: reading.sourceEntryId }).lean();
        } else {
          console.error('[Ingest] MongoDB save error, falling back to memory store:', err.message);
          savedDoc = inMemoryStore.saveReading(reading);
        }
      }
    } else {
      // In-memory fallback
      const beforeCount = inMemoryStore.readings.length;
      savedDoc = inMemoryStore.saveReading(reading);
      if (inMemoryStore.readings.length === beforeCount) {
        isDuplicate = true;
      }
    }

    // Always keep memory store updated for rapid cache queries
    inMemoryStore.saveReading(reading);

    return { doc: savedDoc, isDuplicate };
  }

  /**
   * Persist detected event to MongoDB or in-memory fallback
   */
  async persistEvent(eventData) {
    if (isMongoConnected()) {
      try {
        await Event.create(eventData);
      } catch (err) {
        console.error('[Event] MongoDB save failed, saving to memory:', err.message);
        inMemoryStore.saveEvent(eventData);
      }
    } else {
      inMemoryStore.saveEvent(eventData);
    }
  }

  /**
   * Check for state changes and trigger events
   */
  async evaluateEvents(reading) {
    // IR1 state transition event
    if (this.previousIrStates.ir1 !== null && reading.ir1State !== 'UNKNOWN' && reading.ir1State !== this.previousIrStates.ir1) {
      await this.persistEvent({
        deviceId: reading.deviceId,
        eventType: 'IR1_STATE_CHANGE',
        sensorName: 'IR Sensor 1',
        eventValue: reading.ir1State,
        occurredAt: reading.sourceTimestamp,
        recordedAt: new Date(),
        sourceEntryId: reading.sourceEntryId,
        description: `IR Sensor 1 transitioned to ${reading.ir1State}`,
        isDemoData: reading.isDemoData
      });
    }
    if (reading.ir1State !== 'UNKNOWN') {
      this.previousIrStates.ir1 = reading.ir1State;
    }

    // IR2 state transition event
    if (this.previousIrStates.ir2 !== null && reading.ir2State !== 'UNKNOWN' && reading.ir2State !== this.previousIrStates.ir2) {
      await this.persistEvent({
        deviceId: reading.deviceId,
        eventType: 'IR2_STATE_CHANGE',
        sensorName: 'IR Sensor 2',
        eventValue: reading.ir2State,
        occurredAt: reading.sourceTimestamp,
        recordedAt: new Date(),
        sourceEntryId: reading.sourceEntryId,
        description: `IR Sensor 2 transitioned to ${reading.ir2State}`,
        isDemoData: reading.isDemoData
      });
    }
    if (reading.ir2State !== 'UNKNOWN') {
      this.previousIrStates.ir2 = reading.ir2State;
    }

    // Buzzer alert event if explicitly published
    if (reading.buzzerState) {
      const buzzUpper = reading.buzzerState.toUpperCase();
      if (buzzUpper === 'ON' || buzzUpper === 'ACTIVE' || buzzUpper === 'ALERT' || buzzUpper === '1') {
        if (this.previousIrStates.buzzer !== buzzUpper) {
          await this.persistEvent({
            deviceId: reading.deviceId,
            eventType: 'BUZZER_ALERT',
            sensorName: 'Buzzer',
            eventValue: reading.buzzerState,
            occurredAt: reading.sourceTimestamp,
            recordedAt: new Date(),
            sourceEntryId: reading.sourceEntryId,
            description: `Audible alert active: ${reading.buzzerState}`,
            isDemoData: reading.isDemoData
          });
        }
      }
      this.previousIrStates.buzzer = buzzUpper;
    }

    // SPDT Switch state change event
    if (reading.switchState && reading.switchState !== this.previousIrStates.switch) {
      if (this.previousIrStates.switch !== null) {
        await this.persistEvent({
          deviceId: reading.deviceId,
          eventType: 'SWITCH_TOGGLED',
          sensorName: 'SPDT Switch',
          eventValue: reading.switchState,
          occurredAt: reading.sourceTimestamp,
          recordedAt: new Date(),
          sourceEntryId: reading.sourceEntryId,
          description: `Physical switch position changed to: ${reading.switchState}`,
          isDemoData: reading.isDemoData
        });
      }
      this.previousIrStates.switch = reading.switchState;
    }

    // Safety Alert Evaluation: Temperature (>=35°C), LDR Light (>2000 lux), or Dual Hazard
    const temp = reading.temperatureC !== null && reading.temperatureC !== undefined && !isNaN(Number(reading.temperatureC))
      ? Number(reading.temperatureC)
      : null;
    const light = reading.lightValue !== null && reading.lightValue !== undefined && !isNaN(Number(reading.lightValue))
      ? Number(reading.lightValue)
      : null;

    const isTempAlarm = temp !== null && temp >= 35;
    const isLightAlarm = light !== null && light > 2000;
    const currentAlarmType = isTempAlarm && isLightAlarm
      ? 'DUAL_ALARM'
      : isTempAlarm
        ? 'TEMP_ALARM'
        : isLightAlarm
          ? 'LDR_ALARM'
          : null;

    if (currentAlarmType) {
      if (this.previousHazardState.alarmType !== currentAlarmType) {
        if (currentAlarmType === 'DUAL_ALARM') {
          await this.persistEvent({
            deviceId: reading.deviceId,
            eventType: 'DUAL_ALARM',
            severity: 'CRITICAL',
            sensorName: 'DHT11 & LDR Photoresistor',
            eventValue: `${temp}°C & ${light} lux`,
            occurredAt: reading.sourceTimestamp,
            recordedAt: new Date(),
            sourceEntryId: reading.sourceEntryId,
            problem: `CRITICAL DUAL HAZARD: Both thermal (temp: ${temp}°C ≥ 35°C) and optical (light: ${light} lux > 2000 lux) safety limits breached simultaneously.`,
            rootCause: `Coincident temperature surge and high luminous intensity detected. Indicates imminent flash combustion, flame breakout, or active thermal runaway in fireworks processing zone.`,
            actionTaken: `Type 3 European Hi-Lo Evacuation Horn Siren engaged (10s auto-shutoff). Full-screen emergency red strobe active. Immediate zone evacuation recommended.`,
            description: `Dual emergency alarm triggered at entry #${reading.sourceEntryId}. Temp: ${temp}°C, Light: ${light} lux.`,
            isDemoData: reading.isDemoData
          });
        } else if (currentAlarmType === 'TEMP_ALARM') {
          await this.persistEvent({
            deviceId: reading.deviceId,
            eventType: 'TEMP_ALARM',
            severity: 'HIGH',
            sensorName: 'DHT11 Temperature Sensor',
            eventValue: `${temp}°C (≥35°C)`,
            occurredAt: reading.sourceTimestamp,
            recordedAt: new Date(),
            sourceEntryId: reading.sourceEntryId,
            problem: `Over-Temperature Warning: Ambient temperature escalated to ${temp}°C, crossing the 35.0°C fireworks safety ceiling.`,
            rootCause: `Heat accumulation in storage/preparation shed. High ambient temperature destabilizes pyrotechnic oxidizers and black powder binders, drastically lowering activation energy.`,
            actionTaken: `Type 1 Thermal Wail Siren sounded (10s auto-shutoff). Emergency screen strobe activated. Ventilation and cooling checks advised.`,
            description: `Temperature threshold exceeded at entry #${reading.sourceEntryId}: ${temp}°C measured (safe limit is <35.0°C).`,
            isDemoData: reading.isDemoData
          });
        } else if (currentAlarmType === 'LDR_ALARM') {
          await this.persistEvent({
            deviceId: reading.deviceId,
            eventType: 'LDR_ALARM',
            severity: 'HIGH',
            sensorName: 'LDR Optical Photoresistor',
            eventValue: `${light} lux (>2000 lux)`,
            occurredAt: reading.sourceTimestamp,
            recordedAt: new Date(),
            sourceEntryId: reading.sourceEntryId,
            problem: `Optical Flare Detected: Light intensity surged to ${light} lux, exceeding the 2000 lux safe ambient limit.`,
            rootCause: `Sudden intense radiation detected by photoresistor. Possible electrical spark discharge, direct sunlight flare, pyrotechnic flash, or ignition arc.`,
            actionTaken: `Type 2 Optical Strobe Warble Siren sounded (10s auto-shutoff). Screen strobe triggered. Visual inspection of shed required.`,
            description: `Light intensity threshold exceeded at entry #${reading.sourceEntryId}: ${light} lux measured (safe limit is ≤2000 lux).`,
            isDemoData: reading.isDemoData
          });
        }
      }
    } else if (this.previousHazardState.alarmType !== null) {
      await this.persistEvent({
        deviceId: reading.deviceId,
        eventType: 'ALARM_RESOLVED',
        severity: 'RESOLVED',
        sensorName: 'FireSafe 360 System',
        eventValue: `Nominal (${temp !== null ? temp + '°C' : '--'}, ${light !== null ? light + ' lux' : '--'})`,
        occurredAt: reading.sourceTimestamp,
        recordedAt: new Date(),
        sourceEntryId: reading.sourceEntryId,
        problem: `Hazard Resolved: Environmental telemetry has returned below emergency thresholds.`,
        rootCause: `Temperature and light readings normalized back to safe levels (Temp: ${temp !== null ? temp + '°C' : '--'}, Light: ${light !== null ? light + ' lux' : '--'}).`,
        actionTaken: `Emergency sirens and screen strobe cleared. System restored to continuous background monitoring.`,
        description: `Alert cleared at entry #${reading.sourceEntryId}. All environmental parameters within nominal safety bounds.`,
        isDemoData: reading.isDemoData
      });
    }

    this.previousHazardState.alarmType = currentAlarmType;
  }

  /**
   * Update device metadata and health status
   */
  async updateDeviceStatus(latestReading, fetchStatus, lastError = null) {
    const deviceId = latestReading ? latestReading.deviceId : config.deviceId;
    const lastSeenAt = latestReading ? latestReading.sourceTimestamp : null;
    const statusMeta = computeDeviceStatus(lastSeenAt);

    const deviceUpdate = {
      deviceId,
      displayName: config.deviceDisplayName,
      lastSeenAt,
      statusMetadata: {
        status: statusMeta.status,
        lastEntryId: latestReading ? latestReading.sourceEntryId : null,
        lastFetchTime: new Date(),
        lastError,
        cloudStatus: fetchStatus
      }
    };

    inMemoryStore.updateDevice(deviceUpdate);

    if (isMongoConnected()) {
      try {
        await Device.findOneAndUpdate(
          { deviceId },
          { $set: deviceUpdate },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.warn('[Device] MongoDB device update failed:', err.message);
      }
    }
  }

  /**
   * Scan historical readings to populate alert history for entries that exceeded limits
   */
  async syncHistoricalAlerts(readings) {
    if (!readings || readings.length === 0) return;
    const sorted = [...readings].sort((a, b) => a.sourceEntryId - b.sourceEntryId);
    let previousState = null;

    for (const r of sorted) {
      const temp = r.temperatureC !== null && r.temperatureC !== undefined && !isNaN(Number(r.temperatureC))
        ? Number(r.temperatureC)
        : null;
      const light = r.lightValue !== null && r.lightValue !== undefined && !isNaN(Number(r.lightValue))
        ? Number(r.lightValue)
        : null;

      const isTemp = temp !== null && temp >= 35;
      const isLight = light !== null && light > 2000;
      const currentType = isTemp && isLight ? 'DUAL_ALARM' : isTemp ? 'TEMP_ALARM' : isLight ? 'LDR_ALARM' : null;

      if (currentType && currentType !== previousState) {
        if (currentType === 'DUAL_ALARM') {
          await this.persistEvent({
            deviceId: r.deviceId || config.deviceId,
            eventType: 'DUAL_ALARM',
            severity: 'CRITICAL',
            sensorName: 'DHT11 & LDR Photoresistor',
            eventValue: `${temp}°C & ${light} lux`,
            occurredAt: r.sourceTimestamp,
            recordedAt: r.ingestedAt || r.sourceTimestamp,
            sourceEntryId: r.sourceEntryId,
            problem: `CRITICAL DUAL HAZARD: Both thermal (temp: ${temp}°C ≥ 35°C) and optical (light: ${light} lux > 2000 lux) safety limits breached simultaneously.`,
            rootCause: `Coincident temperature surge and high luminous intensity detected. Indicates imminent flash combustion, flame breakout, or active thermal runaway in fireworks processing zone.`,
            actionTaken: `Type 3 European Hi-Lo Evacuation Horn Siren engaged (10s auto-shutoff). Full-screen emergency red strobe active. Immediate zone evacuation recommended.`,
            description: `Dual emergency alarm triggered at entry #${r.sourceEntryId}. Temp: ${temp}°C, Light: ${light} lux.`,
            isDemoData: r.isDemoData
          });
        } else if (currentType === 'TEMP_ALARM') {
          await this.persistEvent({
            deviceId: r.deviceId || config.deviceId,
            eventType: 'TEMP_ALARM',
            severity: 'HIGH',
            sensorName: 'DHT11 Temperature Sensor',
            eventValue: `${temp}°C (≥35°C)`,
            occurredAt: r.sourceTimestamp,
            recordedAt: r.ingestedAt || r.sourceTimestamp,
            sourceEntryId: r.sourceEntryId,
            problem: `Over-Temperature Warning: Ambient temperature escalated to ${temp}°C, crossing the 35.0°C fireworks safety ceiling.`,
            rootCause: `Heat accumulation in storage/preparation shed. High ambient temperature destabilizes pyrotechnic oxidizers and black powder binders, drastically lowering activation energy.`,
            actionTaken: `Type 1 Thermal Wail Siren sounded (10s auto-shutoff). Emergency screen strobe activated. Ventilation and cooling checks advised.`,
            description: `Temperature threshold exceeded at entry #${r.sourceEntryId}: ${temp}°C measured (safe limit is <35.0°C).`,
            isDemoData: r.isDemoData
          });
        } else if (currentType === 'LDR_ALARM') {
          await this.persistEvent({
            deviceId: r.deviceId || config.deviceId,
            eventType: 'LDR_ALARM',
            severity: 'HIGH',
            sensorName: 'LDR Optical Photoresistor',
            eventValue: `${light} lux (>2000 lux)`,
            occurredAt: r.sourceTimestamp,
            recordedAt: r.ingestedAt || r.sourceTimestamp,
            sourceEntryId: r.sourceEntryId,
            problem: `Optical Flare Detected: Light intensity surged to ${light} lux, exceeding the 2000 lux safe ambient limit.`,
            rootCause: `Sudden intense radiation detected by photoresistor. Possible electrical spark discharge, direct sunlight flare, pyrotechnic flash, or ignition arc.`,
            actionTaken: `Type 2 Optical Strobe Warble Siren sounded (10s auto-shutoff). Screen strobe triggered. Visual inspection of shed required.`,
            description: `Light intensity threshold exceeded at entry #${r.sourceEntryId}: ${light} lux measured (safe limit is ≤2000 lux).`,
            isDemoData: r.isDemoData
          });
        }
      } else if (!currentType && previousState !== null) {
        await this.persistEvent({
          deviceId: r.deviceId || config.deviceId,
          eventType: 'ALARM_RESOLVED',
          severity: 'RESOLVED',
          sensorName: 'FireSafe 360 System',
          eventValue: `Nominal (${temp !== null ? temp + '°C' : '--'}, ${light !== null ? light + ' lux' : '--'})`,
          occurredAt: r.sourceTimestamp,
          recordedAt: r.ingestedAt || r.sourceTimestamp,
          sourceEntryId: r.sourceEntryId,
          problem: `Hazard Resolved: Environmental telemetry has returned below emergency thresholds.`,
          rootCause: `Temperature and light readings normalized back to safe levels (Temp: ${temp !== null ? temp + '°C' : '--'}, Light: ${light !== null ? light + ' lux' : '--'}).`,
          actionTaken: `Emergency sirens and screen strobe cleared. System restored to continuous background monitoring.`,
          description: `Alert cleared at entry #${r.sourceEntryId}. All environmental parameters within nominal safety bounds.`,
          isDemoData: r.isDemoData
        });
      }
      previousState = currentType;
    }
  }

  /**
   * Main Ingestion Run
   * Fetches data from ThingSpeak and saves to MongoDB
   */
  async runIngestion(resultsCount = 30) {
    if (this.isIngesting) {
      return { status: 'busy', message: 'Ingestion is already running' };
    }

    this.isIngesting = true;
    this.lastIngestionRun = new Date();

    let insertedCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;

    try {
      const fetchResult = await thingspeakService.fetchFeeds(resultsCount);

      if (!fetchResult.success) {
        if (!fetchResult.awaitingConfig) {
          console.warn(`[Ingest] ThingSpeak fetch issue: ${fetchResult.error}`);
        }
        await this.updateDeviceStatus(
          inMemoryStore.getLatestReading(config.deviceId),
          fetchResult.awaitingConfig ? 'AWAITING_CREDENTIALS' : 'FETCH_ERROR',
          fetchResult.awaitingConfig ? null : fetchResult.error
        );

        this.lastIngestionSummary = {
          success: false,
          awaitingConfig: Boolean(fetchResult.awaitingConfig),
          error: fetchResult.error,
          insertedCount: 0,
          duplicateCount: 0,
          runAt: new Date()
        };
        return this.lastIngestionSummary;
      }

      const feeds = fetchResult.feeds;
      let newestReading = null;

      // Process in chronological order
      for (const feed of feeds) {
        if (!feed.entry_id) continue;

        try {
          const reading = this.mapFeedToReading(feed);
          const { isDuplicate } = await this.persistReading(reading);

          if (isDuplicate) {
            duplicateCount++;
          } else {
            insertedCount++;
            await this.evaluateEvents(reading);
          }

          if (!newestReading || reading.sourceEntryId > newestReading.sourceEntryId) {
            newestReading = reading;
          }
        } catch (err) {
          errorCount++;
          console.error(`[Ingest] Error parsing feed #${feed.entry_id}:`, err.message);
        }
      }

      const latest = newestReading || inMemoryStore.getLatestReading(config.deviceId);
      await this.updateDeviceStatus(latest, 'FETCH_SUCCESS', null);

      if (!this.hasSyncedHistory) {
        this.hasSyncedHistory = true;
        const allStored = inMemoryStore.getReadings({ limit: 500 }).readings;
        await this.syncHistoricalAlerts(allStored);
      }

      this.lastIngestionSummary = {
        success: true,
        channelId: fetchResult.channel?.id || config.thingspeak.channelId,
        channelName: fetchResult.channel?.name || 'FireSafe 360',
        totalFeedsReceived: feeds.length,
        insertedCount,
        duplicateCount,
        errorCount,
        latestEntryId: latest?.sourceEntryId || null,
        runAt: new Date()
      };

      console.log(`[Ingest] Ingestion completed: ${insertedCount} new, ${duplicateCount} duplicates, ${errorCount} errors.`);
      return this.lastIngestionSummary;
    } catch (err) {
      console.error('[Ingest] Unexpected ingestion failure:', err.message);
      this.lastIngestionSummary = {
        success: false,
        error: err.message,
        insertedCount,
        duplicateCount,
        runAt: new Date()
      };
      return this.lastIngestionSummary;
    } finally {
      this.isIngesting = false;
    }
  }

  /**
   * Start scheduled background polling compatible with ThingSpeak Free rate limits
   */
  startScheduler() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }

    const intervalSeconds = Math.max(1, config.thingspeak.pollIntervalSeconds || 5);
    console.log(`[Scheduler] ThingSpeak polling initialized every ${intervalSeconds}s.`);

    // Initial run after a short delay
    setTimeout(() => {
      this.runIngestion().catch(err => console.error('[Scheduler] Initial run failed:', err.message));
    }, 2000);

    this.pollTimer = setInterval(() => {
      this.runIngestion().catch(err => console.error('[Scheduler] Scheduled run failed:', err.message));
    }, intervalSeconds * 1000);
  }

  stopScheduler() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
      console.log('[Scheduler] Ingestion polling stopped.');
    }
  }
}

export const ingestionService = new IngestionService();
