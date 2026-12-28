import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { config } from './config/environment.js';
import { connectDatabase } from './database/connection.js';
import { ingestionService } from './services/ingestionService.js';
import { seedDemoData } from './services/demoSeedService.js';
import { inMemoryStore } from './database/inMemoryStore.js';
import apiRoutes from './routes/apiRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('etag', false);

// Security, CORS & Anti-Caching headers
app.use(cors({
  origin: '*', // Allow local frontend during development/demo
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-ingestion-token'],
}));

app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Request logging (sanitized - never logs query params that might have secrets or passwords)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.path !== '/api/health') {
      console.log(`[HTTP] ${req.method} ${req.path} -> ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Mount Routes
app.use('/api', healthRoutes);
app.use('/api', apiRoutes);

// Serve built frontend assets if present
const distPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  // Informational endpoint if frontend has not been compiled
  app.get('/', (req, res) => {
    res.json({
      project: 'FireSafe 360',
      description: 'Hardware-first detection & environmental monitoring system backend',
      version: '1.0.0',
      documentation: '/api/config/mappings',
      healthCheck: '/api/health'
    });
  });
}

// Centralized Error Handler
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({
    success: false,
    error: 'Internal Server Error',
    message: config.nodeEnv === 'development' ? err.message : 'An unexpected error occurred.'
  });
});

// Start Server bound to all network interfaces
const server = app.listen(config.port, '0.0.0.0', async () => {
  console.log(`====================================================`);
  console.log(`  FireSafe 360 - Backend & Ingestion Service`);
  console.log(`  Environment: ${config.nodeEnv}`);
  console.log(`  Target Device ID: ${config.deviceId}`);
  console.log(`  Local Access:   http://localhost:${config.port}`);

  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`  Network Access: http://${net.address}:${config.port} (${name})`);
      }
    }
  }
  console.log(`====================================================`);

  // Attempt MongoDB connection
  await connectDatabase();

  // Seed initial dummy prototype data when store is empty (disable with SEED_DEMO_DATA=false)
  if (process.env.SEED_DEMO_DATA !== 'false' && inMemoryStore.readings.length === 0) {
    try {
      const result = await seedDemoData(25);
      console.log(`[Demo] Auto-seeded ${result.seededCount} DEMO DATA records (latest entry #${result.latestEntryId}).`);
    } catch (err) {
      console.warn('[Demo] Failed to auto-seed demo data:', err.message);
    }
  }

  // Start background ThingSpeak poller (respecting Free Tier rate limits)
  ingestionService.startScheduler();
});

// Graceful termination
const shutdown = () => {
  console.log('\nShutting down FireSafe 360 backend gracefully...');
  ingestionService.stopScheduler();
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export default app;
