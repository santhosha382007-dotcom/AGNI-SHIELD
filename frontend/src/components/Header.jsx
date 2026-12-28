import React from 'react';
import { 
  Flame, 
  Activity, 
  BarChart2, 
  ListFilter, 
  Settings, 
  RefreshCw,
  Radio,
  LayoutDashboard
} from 'lucide-react';

export default function Header({
  activeTab,
  setActiveTab,
  deviceStatus,
  onRefresh,
  isRefreshing,
  countdown,
  hasReadings,
  isHighTemp = false,
  isHighLight = false
}) {
  const getStatusBadge = () => {
    if (isHighTemp || isHighLight) {
      const label = isHighTemp && isHighLight 
        ? 'TEMP & LDR ALARM' 
        : isHighTemp 
          ? '≥ 35°C TEMP ALARM' 
          : '> 2000 LDR ALARM';
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-red-600 text-white animate-pulse shadow-md shadow-red-900/50">
          <Flame className="w-3.5 h-3.5" />
          <span>{label}</span>
        </span>
      );
    }
    if (!deviceStatus || !hasReadings) {
      return (
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
          <span className="w-2 h-2 rounded-full bg-slate-400"></span>
          Awaiting Sensor Data
        </span>
      );
    }

    switch (deviceStatus.status) {
      case 'ONLINE':
        return (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-950 text-emerald-400 border border-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            ESP32-C3 Online
          </span>
        );
      case 'STALE':
        return (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-amber-950 text-amber-300 border border-amber-800">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            Signal Stale
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-rose-400"></span>
            ESP32-C3 Offline
          </span>
        );
    }
  };

  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-600 flex items-center justify-center text-white shadow-md shadow-orange-600/20">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-white tracking-tight">FireSafe 360</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1 sm:gap-2">
            {[
              { id: 'dual', label: 'Dual View (Live & Graphs)', icon: LayoutDashboard },
              { id: 'monitor', label: 'Monitor', icon: Activity },
              { id: 'history', label: 'History & Charts', icon: BarChart2 },
              { id: 'events', label: 'Events', icon: ListFilter },
              { id: 'settings', label: 'Setup & System', icon: Settings },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? 'bg-orange-500/10 text-orange-400 border border-orange-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Status & Refresh */}
          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              {getStatusBadge()}
            </div>

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs transition active:scale-95 disabled:opacity-50"
              title="Manual refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-orange-400' : 'text-slate-400'}`} />
              <span className="hidden sm:inline font-mono text-[11px]">Sync ({countdown}s)</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
