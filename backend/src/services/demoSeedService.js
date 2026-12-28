import { config } from '../config/environment.js';
import { ingestionService } from './ingestionService.js';

/**
 * Generates and persists sample DEMO DATA records for prototype/development display.
 * All records are explicitly tagged with isDemoData: true.
 */
export async function seedDemoData(count = 25) {
  const safeCount = Math.min(50, Math.max(5, parseInt(count, 10) || 25));
  const baseTime = Date.now() - (safeCount * 20 * 1000);
  const startEntryId = Math.floor(Math.random() * 8000) + 1000;

  const inserted = [];
  for (let i = 0; i < safeCount; i++) {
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

  return {
    seededCount: safeCount,
    latestEntryId: latest.sourceEntryId,
  };
}
