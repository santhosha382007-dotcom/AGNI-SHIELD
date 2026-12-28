import express from 'express';
import { config } from '../config/environment.js';
import { getDbStatus, isMongoConnected } from '../database/connection.js';
import { inMemoryStore } from '../database/inMemoryStore.js';
import { thingspeakService } from '../services/thingspeakService.js';
import { ingestionService } from '../services/ingestionService.js';

const router = express.Router();
const serverStartTime = Date.now();

/**
 * GET /api/health
 * Backend, database, and ingestion status summary
 */
router.get('/health', async (req, res) => {
  try {
    const dbStatus = getDbStatus();
    const thingspeakInfo = thingspeakService.getChannelInfo();
    const latestReading = isMongoConnected() 
      ? await (await import('../models/Reading.js')).Reading.findOne({ deviceId: config.deviceId }).sort({ sourceTimestamp: -1 }).lean()
      : inMemoryStore.getLatestReading(config.deviceId);

    const uptimeSeconds = Math.floor((Date.now() - serverStartTime) / 1000);

    const systemHealthy = true; // backend process is responsive

    res.json({
      success: true,
      status: 'operational',
      projectName: config.projectName,
      timestamp: new Date().toISOString(),
      uptimeSeconds,
      backend: {
        status: 'UP',
        nodeVersion: process.version,
        environment: config.nodeEnv,
        port: config.port,
      },
      database: {
        engine: 'MongoDB',
        connected: dbStatus.connected,
        state: dbStatus.state,
        storageMode: dbStatus.connected ? 'MongoDB Replica/Standalone' : 'In-Memory Cache (Resilient Fallback)',
        lastAttempt: dbStatus.lastAttempt,
        lastError: dbStatus.lastError,
      },
      cloudRelay: {
        service: 'ThingSpeak Cloud (Free Plan)',
        configured: thingspeakInfo.configured,
        channelId: thingspeakInfo.channelId ? 'Configured (Channel ID hidden in public responses)' : 'Not Configured',
        hasReadKey: thingspeakInfo.hasReadKey,
        pollIntervalSeconds: thingspeakInfo.pollIntervalSeconds,
        lastSuccessfulFetch: thingspeakInfo.lastSuccessfulFetch,
        lastFetchError: thingspeakInfo.lastFetchError,
        lastFetchedCount: thingspeakInfo.lastFetchedCount,
      },
      ingestion: {
        lastRun: ingestionService.lastIngestionRun,
        lastSummary: ingestionService.lastIngestionSummary,
        inMemoryCachedReadings: inMemoryStore.readings.length,
        inMemoryCachedEvents: inMemoryStore.events.length,
      },
      latestReadingSummary: latestReading ? {
        sourceEntryId: latestReading.sourceEntryId,
        sourceTimestamp: latestReading.sourceTimestamp,
        isDemoData: Boolean(latestReading.isDemoData),
      } : null
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      status: 'degraded',
      error: 'Health check encountered an internal error',
      message: err.message
    });
  }
});

export default router;
