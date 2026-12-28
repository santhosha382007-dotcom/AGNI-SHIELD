import React, { useState, useMemo } from 'react';
import { 
  Flame, 
  Sun, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Search, 
  ListFilter, 
  ChevronLeft, 
  ChevronRight, 
  ShieldAlert, 
  ShieldCheck, 
  Volume2, 
  Activity, 
  Info,
  ChevronDown,
  ChevronUp,
  FileText
} from 'lucide-react';

export default function EventsTable({ 
  events = [], 
  pagination, 
  onPageChange, 
  filterType, 
  setFilterType,
  latestReading
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedEventId, setExpandedEventId] = useState(null);

  // 1. Identify the most recent alert incident
  const recentAlert = useMemo(() => {
    return events.find(e => 
      e.eventType === 'DUAL_ALARM' || 
      e.eventType === 'TEMP_ALARM' || 
      e.eventType === 'LDR_ALARM' ||
      e.severity === 'CRITICAL' ||
      e.severity === 'HIGH'
    );
  }, [events]);

  // 2. Incident Statistics
  const stats = useMemo(() => {
    const total = events.length;
    const tempAlerts = events.filter(e => e.eventType === 'TEMP_ALARM').length;
    const ldrAlerts = events.filter(e => e.eventType === 'LDR_ALARM').length;
    const dualAlerts = events.filter(e => e.eventType === 'DUAL_ALARM').length;
    const resolved = events.filter(e => e.eventType === 'ALARM_RESOLVED').length;
    const criticalTotal = tempAlerts + ldrAlerts + dualAlerts;
    return { total, tempAlerts, ldrAlerts, dualAlerts, resolved, criticalTotal };
  }, [events]);

  // 3. Search and local filtering
  const filteredEvents = useMemo(() => {
    let list = events;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(e => 
        (e.sensorName && e.sensorName.toLowerCase().includes(q)) ||
        (e.eventType && e.eventType.toLowerCase().includes(q)) ||
        (e.problem && e.problem.toLowerCase().includes(q)) ||
        (e.rootCause && e.rootCause.toLowerCase().includes(q)) ||
        (e.description && e.description.toLowerCase().includes(q)) ||
        (e.sourceEntryId && String(e.sourceEntryId).includes(q))
      );
    }
    return list;
  }, [events, searchTerm]);

  const toggleExpand = (id) => {
    setExpandedEventId(prev => prev === id ? null : id);
  };

  const getSeverityBadge = (evt) => {
    switch (evt.eventType) {
      case 'DUAL_ALARM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-600 text-white animate-pulse">
            <Flame className="w-3 h-3" />
            CRITICAL DUAL
          </span>
        );
      case 'TEMP_ALARM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-orange-600 text-white">
            <Flame className="w-3 h-3" />
            TEMP &ge; 35°C
          </span>
        );
      case 'LDR_ALARM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-500 text-slate-950 font-black">
            <Sun className="w-3 h-3" />
            LDR &gt; 2000
          </span>
        );
      case 'ALARM_RESOLVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            RESOLVED
          </span>
        );
      case 'BUZZER_ALERT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-950 text-amber-300 border border-amber-800">
            <Volume2 className="w-3 h-3" />
            BUZZER
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300">
            {evt.eventValue || evt.eventType}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* 1. HERO CARD: MOST RECENT ALERT INCIDENT & ROOT CAUSE */}
      {recentAlert ? (
        <div className="bg-gradient-to-r from-red-950/70 via-slate-900 to-slate-900 border-2 border-red-500/80 rounded-2xl p-5 sm:p-6 shadow-xl shadow-red-950/40 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 relative z-10">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-red-600 text-white shadow-md shadow-red-700/40">
                  LATEST CRITICAL INCIDENT
                </span>
                <span className="text-xs font-mono text-red-300 font-semibold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(recentAlert.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} • Entry #{recentAlert.sourceEntryId}
                </span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-red-400 shrink-0" />
                  <span>
                    {recentAlert.eventType === 'DUAL_ALARM'
                      ? 'Compound Thermal & Optical Fire Emergency'
                      : recentAlert.eventType === 'TEMP_ALARM'
                        ? 'Thermal Boundary Breach (Ambient Temp ≥ 35°C)'
                        : recentAlert.eventType === 'LDR_ALARM'
                          ? 'Optical Flare Surge (Light Intensity > 2000 lux)'
                          : recentAlert.sensorName}
                  </span>
                </h2>
                <p className="text-sm text-slate-300 mt-1 font-mono">
                  Recorded Telemetry: <strong className="text-white bg-slate-950 px-2 py-0.5 rounded border border-slate-800">{recentAlert.eventValue}</strong>
                </p>
              </div>

              {/* DEDICATED PROBLEM & ROOT CAUSE DIAGNOSIS BOX */}
              <div className="bg-slate-950/90 border border-red-500/30 rounded-xl p-4 space-y-2 mt-2">
                <div>
                  <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider block mb-0.5">
                    1. What Was The Problem:
                  </span>
                  <p className="text-sm text-slate-200 leading-relaxed font-medium">
                    {recentAlert.problem || recentAlert.description || 'Threshold exceeded in active monitoring sector.'}
                  </p>
                </div>

                {recentAlert.rootCause && (
                  <div>
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block mb-0.5">
                      2. Hazard & Root Cause Analysis:
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {recentAlert.rootCause}
                    </p>
                  </div>
                )}

                {recentAlert.actionTaken && (
                  <div>
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block mb-0.5">
                      3. Automatic Action Taken:
                    </span>
                    <p className="text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{recentAlert.actionTaken}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Severity Badge */}
            <div className="shrink-0 flex lg:flex-col items-center justify-between lg:items-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800">
              <div className="text-right">
                <span className="text-[11px] text-slate-400 block">Incident Classification</span>
                <span className="text-lg font-bold text-red-400">{recentAlert.eventType.replace('_', ' ')}</span>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 shadow-inner">
                <Flame className="w-8 h-8 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-emerald-800/40 rounded-2xl p-6 flex items-center gap-4 shadow-md">
          <div className="w-12 h-12 rounded-xl bg-emerald-950/60 border border-emerald-700/50 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">All Safe — Zero Active or Historical Alert Hazards</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live telemetry is within normal boundaries (&lt; 35.0°C and &le; 2000 lux). Any incident will be analyzed and logged here automatically.
            </p>
          </div>
        </div>
      )}

      {/* 2. STATS KPI OVERVIEW CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 block">Total Alerts Logged</span>
          <span className="text-2xl font-bold font-mono text-white mt-1 block">{stats.criticalTotal}</span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Threshold violations</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 block">Thermal Alerts (&ge;35°C)</span>
          <span className="text-2xl font-bold font-mono text-orange-400 mt-1 block">{stats.tempAlerts}</span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Type 1 Fire Wail</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 block">Optical Flare (&gt;2000 lux)</span>
          <span className="text-2xl font-bold font-mono text-amber-400 mt-1 block">{stats.ldrAlerts}</span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Type 2 Strobe Warble</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 block">Compound Hazards</span>
          <span className="text-2xl font-bold font-mono text-red-400 mt-1 block">{stats.dualAlerts}</span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Type 3 Hi-Lo Horn</span>
        </div>
      </div>

      {/* 3. CONTROLS: FILTER BUTTONS & SEARCH */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 px-2 py-1">
            <ListFilter className="w-3.5 h-3.5 text-orange-400" />
            Filter:
          </span>
          {[
            { label: 'All Events', value: '' },
            { label: 'Temp (≥35°C)', value: 'TEMP_ALARM' },
            { label: 'LDR (>2000)', value: 'LDR_ALARM' },
            { label: 'Dual Hazard', value: 'DUAL_ALARM' },
            { label: 'Resolved', value: 'ALARM_RESOLVED' },
            { label: 'Buzzer', value: 'BUZZER_ALERT' },
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilterType(opt.value)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium transition ${
                filterType === opt.value
                  ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[200px] sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search problems or entries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* 4. INCIDENT LOG TABLE */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl overflow-hidden shadow-sm">
        {filteredEvents.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs">
            No events match the selected criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp (Seconds)</th>
                  <th className="py-3 px-4">Incident Classification</th>
                  <th className="py-3 px-4">Problem Diagnosis</th>
                  <th className="py-3 px-4">Trigger Reading</th>
                  <th className="py-3 px-4 text-right">Entry ID</th>
                  <th className="py-3 px-3 text-center">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredEvents.map((evt) => {
                  const isExpanded = expandedEventId === (evt._id || evt.sourceEntryId);
                  const isAlarm = evt.eventType === 'TEMP_ALARM' || evt.eventType === 'LDR_ALARM' || evt.eventType === 'DUAL_ALARM';

                  return (
                    <React.Fragment key={evt._id || `${evt.sourceEntryId}-${evt.eventType}`}>
                      <tr 
                        onClick={() => toggleExpand(evt._id || evt.sourceEntryId)}
                        className={`hover:bg-slate-800/40 transition cursor-pointer ${isAlarm ? 'bg-red-950/10' : ''}`}
                      >
                        <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {new Date(evt.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {getSeverityBadge(evt)}
                        </td>
                        <td className="py-3 px-4 text-slate-200 max-w-md">
                          <span className="font-medium text-slate-100 line-clamp-1">
                            {evt.problem || evt.description || '--'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-white whitespace-nowrap">
                          {evt.eventValue}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-orange-400 whitespace-nowrap">
                          #{evt.sourceEntryId}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-400">
                          {isExpanded ? <ChevronUp className="w-4 h-4 mx-auto" /> : <ChevronDown className="w-4 h-4 mx-auto" />}
                        </td>
                      </tr>

                      {/* Expandable Problem & Hazard Breakdown */}
                      {isExpanded && (
                        <tr className="bg-slate-950/90 border-b border-slate-800">
                          <td colSpan={6} className="p-4 sm:p-5">
                            <div className="space-y-3 max-w-4xl">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-orange-400 uppercase tracking-wider">
                                  Full Diagnostic Record for Entry #{evt.sourceEntryId}
                                </span>
                                <span className="text-slate-400 text-xs">•</span>
                                <span className="text-xs text-slate-400 font-mono">
                                  Logged: {new Date(evt.occurredAt).toLocaleString()}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                                  <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider block mb-1">
                                    Problem Encountered
                                  </span>
                                  <p className="text-xs text-slate-200 leading-relaxed font-medium">
                                    {evt.problem || evt.description || 'Threshold exceeded in active monitoring sector.'}
                                  </p>
                                </div>

                                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                                  <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
                                    Root Cause & Safety Implication
                                  </span>
                                  <p className="text-xs text-slate-300 leading-relaxed">
                                    {evt.rootCause || 'Environmental telemetry exceeded fireworks chemical safety margins.'}
                                  </p>
                                </div>
                              </div>

                              {evt.actionTaken && (
                                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex items-center gap-2 text-xs text-emerald-300">
                                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                  <span><strong>Action:</strong> {evt.actionTaken}</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="p-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)</span>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30 hover:bg-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30 hover:bg-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
