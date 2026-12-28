import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

export default function DemoDataBanner({ onClearDemo, isOperating }) {
  return (
    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs mb-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-amber-300 uppercase tracking-wider text-[11px] px-2 py-0.5 rounded bg-amber-950/80 border border-amber-800 mr-2">
            DEMO DATA ACTIVE
          </span>
          <span className="text-slate-300">
            Currently displaying simulated telemetry packets for development & UI demonstration.
          </span>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Production mode strictly accepts validated ESP32-C3 signals through ThingSpeak.
          </p>
        </div>
      </div>

      <button
        onClick={onClearDemo}
        disabled={isOperating}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-800/80 font-medium transition shrink-0 active:scale-95 disabled:opacity-50"
      >
        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
        Switch to Live Hardware Only
      </button>
    </div>
  );
}
