import React from 'react';
import { Monitor } from 'lucide-react';

export default function LcdCard({ reading, fieldRef = 'field7' }) {
  // If firmware publishes raw LCD text, use it; otherwise show dynamic mirror of current physical readings
  let line1 = 'FireSafe 360';
  let line2 = 'READY & IDLE';

  if (reading) {
    if (reading.lcdText) {
      const parts = String(reading.lcdText).split('|');
      line1 = (parts[0] || 'FireSafe 360').substring(0, 16);
      line2 = (parts[1] || 'MONITOR ACTIVE').substring(0, 16);
    } else {
      const tempStr = reading.temperatureC !== null && reading.temperatureC !== undefined ? `${reading.temperatureC}C` : '--C';
      const humStr = reading.humidityPercent !== null && reading.humidityPercent !== undefined ? `${reading.humidityPercent}%` : '--%';
      const lightStr = reading.lightValue !== null && reading.lightValue !== undefined ? `L:${reading.lightValue}` : 'L:--';
      const buzzStr = reading.buzzerState === 'ACTIVE' || reading.buzzerState === 'ON' ? 'ALARM!' : 'NORM';

      line1 = `T:${tempStr} H:${humStr}`.padEnd(16, ' ').substring(0, 16);
      line2 = `${lightStr} ${buzzStr}`.padEnd(16, ' ').substring(0, 16);
    }
  }

  // Format to standard 16 chars per line
  const formattedLine1 = line1.padEnd(16, ' ').substring(0, 16);
  const formattedLine2 = line2.padEnd(16, ' ').substring(0, 16);

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 transition-all hover:border-slate-700/80 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/50 flex items-center justify-center text-orange-400">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">16×2 LCD Screen</h3>
            <span className="text-xs text-slate-400">Physical On-Device Display</span>
          </div>
        </div>
      </div>

      {/* 16x2 Character LCD Glass Container */}
      <div className="my-2 p-3.5 rounded-xl bg-emerald-950/80 border-2 border-emerald-800/70 shadow-inner relative overflow-hidden">
        {/* Subtle LCD glass backlight effect */}
        <div className="absolute inset-0 bg-emerald-500/5 pointer-events-none"></div>

        <div className="font-mono text-sm tracking-widest text-emerald-300 font-bold space-y-1 select-none">
          {/* Row 1 */}
          <div className="bg-emerald-950/90 px-2 py-1 rounded border border-emerald-900/60 shadow-sm flex items-center justify-between overflow-hidden whitespace-pre">
            {formattedLine1}
          </div>
          {/* Row 2 */}
          <div className="bg-emerald-950/90 px-2 py-1 rounded border border-emerald-900/60 shadow-sm flex items-center justify-between overflow-hidden whitespace-pre">
            {formattedLine2}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
        <span>Hardware Driven</span>
        <span className="font-mono text-[11px] text-emerald-400">16×2 I2C Screen</span>
      </div>
    </div>
  );
}
