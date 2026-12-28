import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from backend root or project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  projectName: process.env.PROJECT_NAME || 'FireSafe 360',
  port: parseInt(process.env.PORT, 10) || 3058,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // Database
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/firesafe360',
  mongoDbName: process.env.MONGODB_DB_NAME || 'firesafe360',

  // Device settings
  deviceId: process.env.DEVICE_ID || 'ESP32-C3-FIRE-NODE-01',
  deviceDisplayName: process.env.DEVICE_DISPLAY_NAME || 'FireSafe 360 Primary Monitor',

  // ThingSpeak settings
  thingspeak: {
    channelId: process.env.THINGSPEAK_CHANNEL_ID || '',
    readApiKey: process.env.THINGSPEAK_READ_API_KEY || '',
    pollIntervalSeconds: parseInt(process.env.POLL_INTERVAL_SECONDS, 10) || 5,
    requestTimeoutMs: parseInt(process.env.THINGSPEAK_TIMEOUT_MS, 10) || 4000,
  },

  // Ingestion protection token for POST /api/ingestion/run
  ingestionSecretToken: process.env.INGESTION_SECRET_TOKEN || 'firesafe-manual-sync-key',

  // Device status thresholds (seconds)
  statusThresholds: {
    staleSeconds: parseInt(process.env.STALE_THRESHOLD_SECONDS, 10) || 25,
    offlineSeconds: parseInt(process.env.OFFLINE_THRESHOLD_SECONDS, 10) || 60,
  },

  // Field mapping tailored to the exact project components:
  // DHT11, LDR, Buzzer, SPDT Switch
  fieldMapping: {
    temperature: process.env.FIELD_MAPPING_TEMP || 'field1',
    humidity: process.env.FIELD_MAPPING_HUMIDITY || 'field2',
    light: process.env.FIELD_MAPPING_LIGHT || 'field3',
    buzzer: process.env.FIELD_MAPPING_BUZZER || 'field4',
    switchState: process.env.FIELD_MAPPING_SWITCH || 'field5',
  },

  // Sensor units metadata
  sensorUnits: {
    temperature: '°C',
    humidity: '%',
    light: 'lux',
  }
};
