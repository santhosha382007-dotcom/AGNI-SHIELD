import React from 'react';
import { Clock } from 'lucide-react';

export default function MetricCard({
  title,
  hardwareLabel,
  value,
  unit = '',
  statusLabel,
  statusType = 'neutral', // 'success' | 'danger' | 'warning' | 'neutral'
  colorDot = null,
  timestamp,
  icon: Icon
}) {
  const getBadgeStyle = () => {
    switch (statusType) {
      case 'danger':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'warning':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'success':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700/60';
    }
  };

  const hasValue = value !== null && value !== undefined && value !== '';

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 transition-all hover:border-slate-700/80">
      {/* Card Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/50 flex items-center justify-center text-orange-400">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
            <span className="text-xs text-slate-400">{hardwareLabel}</span>
          </div>
        </div>
      </div>

      {/* Main Metric Value */}
      <div className="my-3">
        {hasValue ? (
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white tracking-tight font-mono">
              {value}
            </span>
            {unit && <span className="text-sm font-medium text-slate-400">{unit}</span>}
          </div>
        ) : (
          <div className="py-1 text-slate-400 text-sm italic">
            Awaiting telemetry...
          </div>
        )}
      </div>

      {/* Status Footer */}
      <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between">
        {statusLabel ? (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getBadgeStyle()}`}>
            {colorDot && <span className={`w-2 h-2 rounded-full ${colorDot}`}></span>}
            {statusLabel}
          </span>
        ) : (
          <span className="text-xs text-slate-400">Standard telemetry</span>
        )}

        {timestamp ? (
          <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">--</span>
        )}
      </div>
    </div>
  );
}
