import React, { useState, useEffect } from 'react';
import MetricCard from './MetricCard.jsx';
import { SimpleLineChart } from './ChartsView.jsx';
import { sirenPlayer } from '../utils/sirenAudio.js';
import { 
  Thermometer, 
  Droplets, 
  Sun, 
  Volume2, 
  Flame, 
  VolumeX, 
  Radio, 
  RefreshCw, 
  AlertTriangle 
} from 'lucide-react';

export default function DualMonitorView({
  latestReading,
  readings,
  filterRange,
  setFilterRange,
  pagination,
  onPageChange,
  onRefresh,
  isRefreshing,
  deviceStatus
}) {
  const [isMuted, setIsMuted] = useState(false);
  const [sirenCountdown, setSirenCountdown] = useState(0);
  const wasAlarmActiveRef = React.useRef(false);

  // Temperature threshold check: crosses 35°C
  const rawTemp = latestReading?.temperatureC;
  const currentTemp = rawTemp !== null && rawTemp !== undefined && !isNaN(Number(rawTemp)) 
    ? Number(rawTemp) 
    : null;

  // LDR Light threshold check: goes beyond 2000
  const rawLight = latestReading?.lightValue;
  const currentLight = rawLight !== null && rawLight !== undefined && !isNaN(Number(rawLight))
    ? Number(rawLight)
    : null;

  const isTempAlarm = currentTemp !== null && currentTemp >= 35;
  const isLightAlarm = currentLight !== null && currentLight > 2000;
  const isAlarmActive = isTempAlarm || isLightAlarm;

  // 3 distinct Siren Sound Types:
  // 1. 'TEMP': Temperature beyond limit (Thermal wail)
  // 2. 'LDR' : LDR light beyond limit (Optical fast warble)
  // 3. 'DUAL': Both temperature and LDR beyond limit (Alternating Hi-Lo horn)
  const alarmType = isTempAlarm && isLightAlarm
    ? 'DUAL'
    : isTempAlarm
      ? 'TEMP'
      : isLightAlarm
        ? 'LDR'
        : null;

  const lastAlarmTypeRef = React.useRef(null);

  // Automatically trigger exact siren sound type for 10 seconds per alarm episode
  useEffect(() => {
    if (alarmType) {
      if (lastAlarmTypeRef.current !== alarmType) {
        lastAlarmTypeRef.current = alarmType;
        if (!isMuted) {
          sirenPlayer.unlock();
          sirenPlayer.start(alarmType, 10); // Automatically triggers for 10s with distinct sound
        }
        setSirenCountdown(10);
      }
    } else {
      lastAlarmTypeRef.current = null;
      sirenPlayer.stop();
      setSirenCountdown(0);
    }
  }, [alarmType, isMuted]);

  // Countdown timer for 10-second siren visual feedback
  useEffect(() => {
    let timer = null;
    if (sirenCountdown > 0) {
      timer = setInterval(() => {
        setSirenCountdown(prev => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [sirenCountdown]);

  // Stop siren cleanly when navigating away from this page
  useEffect(() => {
    return () => {
      sirenPlayer.stop();
    };
  }, []);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    sirenPlayer.setMuted(nextMuted);
  };

  const replaySiren = () => {
    if (!isMuted && alarmType) {
      sirenPlayer.unlock();
      sirenPlayer.start(alarmType, 10);
      setSirenCountdown(10);
    }
  };

  return (
    <div className="relative space-y-6">
      {/* FULL-SCREEN RED BLINKING OVERLAY WHEN ALARM IS ACTIVE (TEMP >= 35°C OR LDR > 2000) */}
      {isAlarmActive && (
        <div 
          className="fixed inset-0 pointer-events-none z-50 border-[10px] sm:border-[14px] border-red-600 animate-emergency-red"
          aria-hidden="true"
        />
      )}

      {/* TOP EMERGENCY BANNER (PULSING RED WHEN ALARM IS ACTIVE) */}
      {isAlarmActive ? (
        <div className="bg-red-950/90 border-2 border-red-500 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl shadow-red-950/80 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-red-600/30 border border-red-500 flex items-center justify-center shrink-0">
              <Flame className="w-7 h-7 text-red-400 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wider bg-red-600 text-white">
                  {alarmType === 'DUAL'
                    ? 'TYPE 3: DUAL HAZARD ALARM'
                    : alarmType === 'TEMP'
                      ? 'TYPE 1: THERMAL HAZARD ALARM'
                      : 'TYPE 2: OPTICAL HAZARD ALARM'}
                </span>
                <span className="text-xs text-red-300 font-medium">
                  {alarmType === 'DUAL'
                    ? 'Both Temp (≥ 35°C) & LDR (> 2000 lux) Limits Exceeded'
                    : alarmType === 'TEMP'
                      ? 'Temperature Limit (≥ 35.0°C) Exceeded'
                      : 'LDR Light Limit (> 2000 lux) Exceeded'}
                </span>
              </div>
              <h2 className="text-lg font-bold text-white mt-1">
                {alarmType === 'DUAL'
                  ? `Dual Hazard: Temperature ${currentTemp}°C & Light ${currentLight} lux! Type 3 Hi-Lo Siren Engaged.`
                  : alarmType === 'TEMP'
                    ? `Temperature is ${currentTemp}°C (≥ 35°C)! Type 1 Fire Wail Siren Engaged.`
                    : `LDR Light Intensity is ${currentLight} lux (> 2000)! Type 2 Strobe Warble Siren Engaged.`}
              </h2>
              <p className="text-xs text-red-200 mt-0.5">
                {sirenCountdown > 0 ? (
                  <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                    Siren automatically sounding: {sirenCountdown}s remaining (10s auto-shutoff active)
                  </span>
                ) : (
                  <span>
                    Siren automatically stopped after 10 seconds. Screen red blinking strobe remains active while values exceed limits.
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap">
            {sirenCountdown === 0 && (
              <button
                onClick={replaySiren}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold shadow transition"
                title="Re-sound the 10-second siren"
              >
                <Volume2 className="w-4 h-4" />
                <span>Replay 10s Siren</span>
              </button>
            )}
            <button
              onClick={toggleMute}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-700 text-white text-xs font-semibold border border-red-600 transition shadow"
            >
              {isMuted ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-red-200" />}
              <span>{isMuted ? 'Unmute Siren' : 'Mute Siren'}</span>
            </button>
          </div>
        </div>
      ) : (
        /* NORMAL STATUS & ALARM CONTROLS BAR */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-950/60 border border-orange-800/80 text-orange-400 flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Unified Live Monitoring & Real-time Graphs
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                  AUTO-SYNC ACTIVE (3s)
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Current: <strong className="text-slate-200">Temp: {currentTemp !== null ? `${currentTemp}°C` : '--'} | Light: {currentLight !== null ? `${currentLight} lux` : '--'}</strong> • Automatic 10s Siren: <strong className="text-orange-400">1. Temp ≥ 35°C</strong> | <strong className="text-orange-400">2. LDR &gt; 2000</strong> | <strong className="text-orange-400">3. Both Limits</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Siren armed indicator */}
            <button
              onClick={toggleMute}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                isMuted 
                  ? 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200' 
                  : 'bg-orange-950/50 text-orange-400 border-orange-800/60 hover:bg-orange-900/50'
              }`}
              title={isMuted ? 'Siren is muted. Click to arm.' : 'Siren automatically sounds for 10s if any threshold is exceeded'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5 text-orange-400" />}
              <span>{isMuted ? 'Siren Muted' : 'Siren Auto-Armed (10s)'}</span>
            </button>

            {/* Refresh */}
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title="Refresh readings"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-orange-400' : ''}`} />
            </button>
          </div>
        </div>
      )}

      {/* SECTION 1: LIVE SENSOR READINGS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Sensor Readings
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {latestReading?.sourceTimestamp ? `Updated ${new Date(latestReading.sourceTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : 'Awaiting data'}
          </span>
        </div>

        <div className="space-y-4">
          {/* Row 1: Primary Environmental Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Temperature Card (Styled with red glow if >= 35°C) */}
            <div className={isTempAlarm ? 'ring-2 ring-red-500 rounded-2xl' : ''}>
              <MetricCard
                title="Ambient Temperature"
                hardwareLabel="DHT11 Sensor"
                value={latestReading?.temperatureC}
                unit="°C"
                statusLabel={
                  isTempAlarm 
                    ? 'CRITICAL: EXCEEDS 35°C' 
                    : latestReading?.temperatureC ? `${latestReading.temperatureC}°C Nominal` : null
                }
                statusType={isTempAlarm ? 'danger' : 'neutral'}
                timestamp={latestReading?.sourceTimestamp}
                icon={Thermometer}
              />
            </div>

            {/* 2. Humidity Card */}
            <MetricCard
              title="Relative Humidity"
              hardwareLabel="DHT11 Sensor"
              value={latestReading?.humidityPercent}
              unit="%"
              statusLabel={latestReading?.humidityPercent ? `${latestReading.humidityPercent}% RH` : null}
              statusType="neutral"
              timestamp={latestReading?.sourceTimestamp}
              icon={Droplets}
            />

            {/* 3. LDR Light Card (Styled with red glow if > 2000) */}
            <div className={isLightAlarm ? 'ring-2 ring-red-500 rounded-2xl' : ''}>
              <MetricCard
                title="Light Intensity"
                hardwareLabel="LDR Photoresistor"
                value={latestReading?.lightValue}
                unit="lux"
                statusLabel={
                  isLightAlarm
                    ? 'CRITICAL: EXCEEDS 2000 LUX'
                    : latestReading?.lightValue ? `${latestReading.lightValue} lux` : null
                }
                statusType={isLightAlarm ? 'danger' : 'neutral'}
                timestamp={latestReading?.sourceTimestamp}
                icon={Sun}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: LIVE TREND GRAPHS (IN THE SAME PAGE) */}
      <div className="pt-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Historical Trend Graphs
            </h3>
          </div>

          {/* Filter Range Controls */}
          <div className="flex items-center gap-1.5">
            {[
              { label: 'All', value: 'all' },
              { label: '1 Hour', value: '1h' },
              { label: '6 Hours', value: '6h' },
              { label: '24 Hours', value: '24h' },
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => setFilterRange(opt.value)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
                  filterRange === opt.value
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Real-time SVG Trend Graphs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={isTempAlarm ? 'ring-1 ring-red-500/50 rounded-2xl' : ''}>
            <SimpleLineChart
              title="DHT11 Temperature"
              dataKey="temperatureC"
              unit="°C"
              color={isTempAlarm ? '#ef4444' : '#f97316'}
              data={readings}
              icon={Thermometer}
            />
          </div>

          <SimpleLineChart
            title="DHT11 Relative Humidity"
            dataKey="humidityPercent"
            unit="%"
            color="#38bdf8"
            data={readings}
            icon={Droplets}
          />

          <div className={isLightAlarm ? 'ring-1 ring-red-500/50 rounded-2xl' : ''}>
            <SimpleLineChart
              title="LDR Light Intensity"
              dataKey="lightValue"
              unit="lux"
              color={isLightAlarm ? '#ef4444' : '#eab308'}
              data={readings}
              icon={Sun}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
