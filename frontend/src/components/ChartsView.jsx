import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  ChevronLeft, 
  ChevronRight, 
  Thermometer, 
  Droplets, 
  Ruler, 
  Sun,
  Filter,
  Info
} from 'lucide-react';

export function SimpleLineChart({
  title,
  dataKey,
  unit,
  color = '#ea580c',
  data = [],
  icon: Icon
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const validPoints = useMemo(() => {
    return data
      .filter(item => item[dataKey] !== null && item[dataKey] !== undefined && !isNaN(Number(item[dataKey])))
      .map(item => ({
        val: Number(item[dataKey]),
        time: new Date(item.sourceTimestamp),
        entryId: item.sourceEntryId
      }))
      .sort((a, b) => a.time.getTime() - b.time.getTime());
  }, [data, dataKey]);

  if (validPoints.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-center items-center min-h-[220px] text-slate-500">
        <Icon className="w-6 h-6 mb-2 text-slate-600" />
        <p className="text-xs font-medium text-slate-400">Awaiting data for {title}</p>
      </div>
    );
  }

  const values = validPoints.map(p => p.val);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const avgVal = (values.reduce((acc, curr) => acc + curr, 0) / values.length).toFixed(1);
  const latestVal = values[values.length - 1];

  const valRange = maxVal - minVal || 1;
  const paddingY = valRange * 0.15;
  const chartMin = minVal - paddingY;
  const chartMax = maxVal + paddingY;
  const totalRange = chartMax - chartMin;

  const width = 600;
  const height = 180;
  const padLeft = 45;
  const padRight = 15;
  const padTop = 15;
  const padBottom = 25;
  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;

  const getX = (index) => {
    if (validPoints.length <= 1) return padLeft + chartWidth / 2;
    return padLeft + (index / (validPoints.length - 1)) * chartWidth;
  };

  const getY = (val) => {
    return padTop + chartHeight - ((val - chartMin) / totalRange) * chartHeight;
  };

  const pointsSvg = validPoints.map((p, i) => `${getX(i)},${getY(p.val)}`).join(' ');

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-slate-800 text-orange-400 border border-slate-700/50">
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-200">{title}</h4>
            <span className="text-xs text-slate-400">Unit: {unit}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-slate-400">Min: <strong className="text-slate-200">{minVal}{unit}</strong></span>
          <span className="text-slate-400">Max: <strong className="text-slate-200">{maxVal}{unit}</strong></span>
          <span className="text-orange-400 font-bold">Latest: {latestVal}{unit}</span>
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-44 select-none"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {/* Horizontal Grid lines */}
          {[0, 0.5, 1].map((pct, idx) => {
            const y = padTop + chartHeight * pct;
            const gridVal = (chartMax - pct * totalRange).toFixed(1);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                  strokeWidth="0.8"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="#475569"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {gridVal}
                </text>
              </g>
            );
          })}

          <defs>
            <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <polygon
            points={`${padLeft},${padTop + chartHeight} ${pointsSvg} ${getX(validPoints.length - 1)},${padTop + chartHeight}`}
            fill={`url(#grad-${dataKey})`}
          />

          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pointsSvg}
          />

          {validPoints.map((p, idx) => (
            <circle
              key={idx}
              cx={getX(idx)}
              cy={getY(p.val)}
              r={hoveredIndex === idx ? 5 : 2}
              fill={hoveredIndex === idx ? '#fff' : color}
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoveredIndex(idx)}
            />
          ))}
        </svg>

        {hoveredIndex !== null && validPoints[hoveredIndex] && (
          <div
            className="absolute pointer-events-none bg-slate-800 text-white border border-slate-700 px-2 py-1 rounded shadow text-xs font-mono transform -translate-x-1/2 -translate-y-full"
            style={{
              left: `${(getX(hoveredIndex) / width) * 100}%`,
              top: `${(getY(validPoints[hoveredIndex].val) / height) * 100 - 8}%`
            }}
          >
            <strong>{validPoints[hoveredIndex].val} {unit}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChartsView({ readings = [], pagination, onPageChange, filterRange, setFilterRange }) {
  if (readings.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center max-w-xl mx-auto my-12">
        <BarChart3 className="w-10 h-10 text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-200">No Telemetry Recorded Yet</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
          Once your ESP32-C3 starts publishing readings to ThingSpeak, time-series trend charts will populate automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Top Filter Bar */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Filter className="w-3.5 h-3.5 text-orange-400" />
          <span>Time Window:</span>
        </div>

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
              className={`px-3 py-1 text-xs rounded-lg font-medium transition ${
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

      {/* Charts for Project Numeric Sensors: Temperature, Humidity, and Light */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <SimpleLineChart
          title="DHT11 Temperature"
          dataKey="temperatureC"
          unit="°C"
          color="#f97316"
          data={readings}
          icon={Thermometer}
        />
        <SimpleLineChart
          title="DHT11 Relative Humidity"
          dataKey="humidityPercent"
          unit="%"
          color="#38bdf8"
          data={readings}
          icon={Droplets}
        />
        <SimpleLineChart
          title="LDR Light Intensity"
          dataKey="lightValue"
          unit="lux"
          color="#eab308"
          data={readings}
          icon={Sun}
        />
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="p-1 rounded bg-slate-800 text-slate-300 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="p-1 rounded bg-slate-800 text-slate-300 disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
