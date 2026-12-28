import React from 'react';
import { 
  Radio, 
  Clock, 
  AlertTriangle, 
  RefreshCw, 
  Info, 
  CheckCircle2,
  XCircle,
  Database
} from 'lucide-react';

export default function LiveFeedView({
  readings = [],
  isLoading,
  error,
  deviceStatus,
  countdown,
  pollInterval,
  onRefresh
}) {
  const isStale = deviceStatus?.status === 'STALE';
  const isOffline = deviceStatus?.status === 'OFFLINE';

  return (
    <div className="space-y-4">
      {/* Cloud Polling & Distinguish Notice */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-orange-950/60 text-orange-400 border border-orange-800/80 mt-0.5 md:mt-0">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-200">
              Cloud Relay Stream Buffer (ThingSpeak Live Relay)
            </h4>
            <p className="text-slate-400 mt-0.5">
              <strong className="text-orange-400">Notice:</strong> Readings shown here reflect data received via ThingSpeak Cloud relay polled every {pollInterval}s. They represent the latest recorded cloud packet, distinguished from raw instantaneous physical signals.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-slate-400">Next automatic poll in: <strong className="text-orange-400">{countdown}s</strong></span>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
            title="Refresh feed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error or Stale Banners */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 flex items-center gap-3 text-xs">
          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <p className="font-semibold">Cloud Ingestion Notice</p>
            <p className="text-rose-400/90">{error}</p>
          </div>
        </div>
      )}

      {isStale && !error && (
        <div className="p-4 rounded-xl bg-amber-950/60 border border-amber-800/80 text-amber-300 flex items-center gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <p className="font-semibold">Data Stream Stale</p>
            <p className="text-amber-400/90">{deviceStatus.statusReason}</p>
          </div>
        </div>
      )}

      {isOffline && !error && (
        <div className="p-4 rounded-xl bg-slate-900 border border-rose-800/80 text-rose-300 flex items-center gap-3 text-xs">
          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <p className="font-semibold">Device Stream Offline</p>
            <p className="text-rose-400/90">{deviceStatus.statusReason}</p>
          </div>
        </div>
      )}

      {/* Recent Feed Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Recent Stream Packets (Latest 50 Ingested)</h3>
          <span className="text-xs text-slate-400 font-mono">Count: {readings.length}</span>
        </div>

        {readings.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Info className="w-8 h-8 mx-auto mb-2 text-slate-600" />
            <p className="text-sm font-medium">No readings in feed buffer</p>
            <p className="text-xs text-slate-400 mt-1">Waiting for incoming telemetry transmissions from ThingSpeak.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/50 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Entry ID</th>
                  <th className="py-2.5 px-3">Hardware Time</th>
                  <th className="py-2.5 px-3">Backend Ingested</th>
                  <th className="py-2.5 px-3">Temp (°C)</th>
                  <th className="py-2.5 px-3">Humidity (%)</th>
                  <th className="py-2.5 px-3">IR1 State</th>
                  <th className="py-2.5 px-3">IR2 State</th>
                  <th className="py-2.5 px-3">Distance (cm)</th>
                  <th className="py-2.5 px-3">LDR Light</th>
                  <th className="py-2.5 px-3">Buzzer</th>
                  <th className="py-2.5 px-3">RGB LED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {readings.map((r) => (
                  <tr key={r._id || r.sourceEntryId} className="hover:bg-slate-800/30 transition">
                    <td className="py-2.5 px-3 text-orange-400 font-bold">
                      #{r.sourceEntryId}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                      {new Date(r.sourceTimestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">
                      {new Date(r.ingestedAt).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-200">
                      {r.temperatureC !== null ? `${r.temperatureC}°C` : <span className="text-slate-600">--</span>}
                    </td>
                    <td className="py-2.5 px-3 text-slate-200">
                      {r.humidityPercent !== null ? `${r.humidityPercent}%` : <span className="text-slate-600">--</span>}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        r.ir1State === 'DETECTED' ? 'bg-red-950 text-red-400 border border-red-800' :
                        r.ir1State === 'CLEAR' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                        'bg-slate-800 text-slate-500'
                      }`}>
                        {r.ir1State}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        r.ir2State === 'DETECTED' ? 'bg-red-950 text-red-400 border border-red-800' :
                        r.ir2State === 'CLEAR' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                        'bg-slate-800 text-slate-500'
                      }`}>
                        {r.ir2State}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-200">
                      {r.distanceCm !== null ? `${r.distanceCm} cm` : <span className="text-slate-600">--</span>}
                    </td>
                    <td className="py-2.5 px-3 text-slate-200">
                      {r.lightValue !== null ? r.lightValue : <span className="text-slate-600">--</span>}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {r.buzzerState || '--'}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.ledState ? (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                          {r.ledState}
                        </span>
                      ) : '--'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
