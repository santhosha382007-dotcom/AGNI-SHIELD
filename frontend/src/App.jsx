import React, { useState, useEffect, useCallback, useRef } from 'react';
import Header from './components/Header.jsx';
import MetricCard from './components/MetricCard.jsx';
import ChartsView from './components/ChartsView.jsx';
import EventsTable from './components/EventsTable.jsx';
import SystemDiagnostics from './components/SystemDiagnostics.jsx';
import AwaitingDataCard from './components/AwaitingDataCard.jsx';
import DualMonitorView from './components/DualMonitorView.jsx';
import { sirenPlayer } from './utils/sirenAudio.js';
import { api } from './services/api.js';
import { 
  Thermometer, 
  Droplets, 
  Sun, 
  Volume2, 
  ToggleLeft,
  Clock, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dual');
  const [latestReading, setLatestReading] = useState(null);
  const [readings, setReadings] = useState([]);
  const [readingsPagination, setReadingsPagination] = useState(null);
  const [readingsPage, setReadingsPage] = useState(1);
  const [events, setEvents] = useState([]);
  const [eventsPagination, setEventsPagination] = useState(null);
  const [eventsPage, setEventsPage] = useState(1);
  const [eventsFilterType, setEventsFilterType] = useState('');
  const [chartsFilterRange, setChartsFilterRange] = useState('all');

  const [deviceStatus, setDeviceStatus] = useState(null);
  const [healthData, setHealthData] = useState(null);
  const [configMappings, setConfigMappings] = useState(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const pollInterval = configMappings?.pollIntervalSeconds || 5;
  const [countdown, setCountdown] = useState(5);
  const timerRef = useRef(null);

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsRefreshing(true);
    try {
      const [healthRes, devRes, latestRes, readingsRes, eventsRes, cfgRes] = await Promise.all([
        api.getHealth().catch(e => ({ error: e.message })),
        api.getDevice().catch(e => ({ error: e.message })),
        api.getLatestReading().catch(e => ({ error: e.message })),
        api.getReadings({ page: readingsPage, limit: 50 }).catch(e => ({ data: [] })),
        api.getEvents({ page: eventsPage, limit: 30, eventType: eventsFilterType }).catch(e => ({ data: [] })),
        api.getConfigMappings().catch(e => ({ data: null }))
      ]);

      if (healthRes.success) setHealthData(healthRes);
      if (devRes.success) setDeviceStatus(devRes.data);
      if (latestRes.success) setLatestReading(latestRes.data);
      if (readingsRes.success) {
        setReadings(readingsRes.data || []);
        setReadingsPagination(readingsRes.pagination || null);
      }
      if (eventsRes.success) {
        setEvents(eventsRes.data || []);
        setEventsPagination(eventsRes.pagination || null);
      }
      if (cfgRes.success) setConfigMappings(cfgRes.data);
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [readingsPage, eventsPage, eventsFilterType]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          loadData(true);
          return pollInterval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [loadData, pollInterval]);

  // Continuous automated polling every 3 seconds for instant live updates
  useEffect(() => {
    const autoPoll = setInterval(() => {
      loadData(true);
    }, 3000);
    return () => clearInterval(autoPoll);
  }, [loadData]);

  const handleManualRefresh = async () => {
    setCountdown(pollInterval);
    await loadData(false);
  };

  const filteredReadingsForCharts = React.useMemo(() => {
    if (chartsFilterRange === 'all' || readings.length === 0) return readings;
    const now = Date.now();
    const hours = chartsFilterRange === '1h' ? 1 : chartsFilterRange === '6h' ? 6 : 24;
    const cutoff = now - (hours * 60 * 60 * 1000);
    return readings.filter(r => new Date(r.sourceTimestamp).getTime() >= cutoff);
  }, [readings, chartsFilterRange]);

  const hasRealData = Boolean(latestReading && readings.length > 0);

  const currentTemp = latestReading?.temperatureC !== null && latestReading?.temperatureC !== undefined
    ? Number(latestReading.temperatureC)
    : null;
  const isHighTemp = currentTemp !== null && !isNaN(currentTemp) && currentTemp >= 35;

  const currentLight = latestReading?.lightValue !== null && latestReading?.lightValue !== undefined
    ? Number(latestReading.lightValue)
    : null;
  const isHighLight = currentLight !== null && !isNaN(currentLight) && currentLight > 2000;

  // 3 Distinct Siren Sound Types:
  // 1. 'TEMP' -> Temperature >= 35°C (Thermal continuous fire wail)
  // 2. 'LDR'  -> Light > 2000 lux (Rapid piercing warble strobe)
  // 3. 'DUAL' -> Both Temperature & LDR exceeded (Alternating Hi-Lo horn)
  const globalAlarmType = isHighTemp && isHighLight
    ? 'DUAL'
    : isHighTemp
      ? 'TEMP'
      : isHighLight
        ? 'LDR'
        : null;

  const globalAlarmTriggeredRef = useRef(null);

  // Global automatic 10-second siren alarm when activeTab is not 'dual'
  useEffect(() => {
    if (globalAlarmType && activeTab !== 'dual') {
      if (globalAlarmTriggeredRef.current !== globalAlarmType) {
        globalAlarmTriggeredRef.current = globalAlarmType;
        sirenPlayer.unlock();
        sirenPlayer.start(globalAlarmType, 10);
      }
    } else if (!globalAlarmType) {
      globalAlarmTriggeredRef.current = null;
      if (activeTab !== 'dual') {
        sirenPlayer.stop();
      }
    }
  }, [globalAlarmType, activeTab]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Clean, Streamlined Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        deviceStatus={deviceStatus}
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
        countdown={countdown}
        hasReadings={hasRealData}
        isHighTemp={isHighTemp}
        isHighLight={isHighLight}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* TAB 0: DUAL MONITOR (READINGS & CHARTS & SIREN ALARM) */}
        {activeTab === 'dual' && (
          <DualMonitorView
            latestReading={latestReading}
            readings={filteredReadingsForCharts}
            filterRange={chartsFilterRange}
            setFilterRange={setChartsFilterRange}
            pagination={readingsPagination}
            onPageChange={setReadingsPage}
            onRefresh={handleManualRefresh}
            isRefreshing={isRefreshing}
            deviceStatus={deviceStatus}
          />
        )}

        {/* TAB 1: SENSOR MONITOR */}
        {activeTab === 'monitor' && (
          <div className="space-y-6">
            {!hasRealData && <AwaitingDataCard />}

            {/* Project Hardware Sensors: DHT11 (Temp & Humidity), LDR Light, Buzzer, SPDT Switch */}
            <div className="space-y-5">
              {/* Top Row: 3 Primary Environmental & Light Telemetry Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* 1. DHT11 Temperature */}
                <MetricCard
                  title="Ambient Temperature"
                  hardwareLabel="DHT11 Sensor"
                  value={latestReading?.temperatureC}
                  unit="°C"
                  statusLabel={latestReading?.temperatureC ? `${latestReading.temperatureC}°C Nominal` : null}
                  statusType="neutral"
                  timestamp={latestReading?.sourceTimestamp}
                  icon={Thermometer}
                />

                {/* 2. DHT11 Relative Humidity */}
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

                {/* 3. LDR Ambient Light */}
                <div className={isHighLight ? 'ring-2 ring-red-500 rounded-2xl' : ''}>
                  <MetricCard
                    title="Light Intensity"
                    hardwareLabel="LDR Photoresistor"
                    value={latestReading?.lightValue}
                    unit="lux"
                    statusLabel={isHighLight ? 'CRITICAL: EXCEEDS 2000 LUX' : (latestReading?.lightValue ? `${latestReading.lightValue} lux` : null)}
                    statusType={isHighLight ? 'danger' : 'neutral'}
                    timestamp={latestReading?.sourceTimestamp}
                    icon={Sun}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: HISTORY & CHARTS */}
        {activeTab === 'history' && (
          <ChartsView
            readings={filteredReadingsForCharts}
            pagination={readingsPagination}
            onPageChange={(page) => setReadingsPage(page)}
            filterRange={chartsFilterRange}
            setFilterRange={setChartsFilterRange}
          />
        )}

        {/* TAB 3: EVENTS LOG */}
        {activeTab === 'events' && (
          <EventsTable
            events={events}
            pagination={eventsPagination}
            onPageChange={(page) => setEventsPage(page)}
            filterType={eventsFilterType}
            setFilterType={setEventsFilterType}
            latestReading={latestReading}
          />
        )}

        {/* TAB 4: SETUP & SYSTEM */}
        {activeTab === 'settings' && (
          <SystemDiagnostics
            deviceStatus={deviceStatus}
            healthData={healthData}
            configMappings={configMappings}
          />
        )}
      </main>

      {/* Slogan Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-5 text-center">
        <p className="text-sm font-semibold tracking-wide text-orange-400">
          Firework Safety is Makkal Safety
        </p>
      </footer>
    </div>
  );
}
