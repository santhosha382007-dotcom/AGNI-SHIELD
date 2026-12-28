import React from 'react';
import { Cpu, Database, Server } from 'lucide-react';

export default function SystemDiagnostics({
  deviceStatus,
  healthData,
  configMappings
}) {
  const dbConnected = healthData?.database?.connected;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Field Mapping Reference */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-white">Hardware to ThingSpeak Field Assignments</h3>
          <p className="text-xs text-slate-400 mt-0.5">Approved hardware sensors and their assigned data fields</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 font-medium">
                <th className="py-2.5 px-4">Component</th>
                <th className="py-2.5 px-4">Sensor Role</th>
                <th className="py-2.5 px-4">ThingSpeak Field</th>
                <th className="py-2.5 px-4">Units / Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {[
                { name: 'DHT11', role: 'Ambient Temperature', field: 'field1', unit: '°C' },
                { name: 'DHT11', role: 'Relative Humidity', field: 'field2', unit: '%' },
                { name: 'LDR Photoresistor', role: 'Ambient Light Level', field: 'field3', unit: 'lux / ADC' },
                { name: 'Buzzer', role: 'Local Audible Alarm State', field: 'field4', unit: 'ACTIVE / OFF' },
                { name: 'SPDT Switch', role: 'Operating Mode Selector', field: 'field5', unit: 'Switch Position' },
              ].map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-200">{item.name}</td>
                  <td className="py-2.5 px-4 font-sans text-slate-400">{item.role}</td>
                  <td className="py-2.5 px-4 text-orange-400 font-bold">{item.field}</td>
                  <td className="py-2.5 px-4 text-slate-300">{item.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Status Details */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2 text-slate-400 text-xs">
            <Server className="w-4 h-4 text-orange-400" />
            <span>Local Backend</span>
          </div>
          <p className="text-sm font-semibold text-white">Port 3058</p>
          <p className="text-[11px] text-slate-400 mt-1">Status: Operational</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2 text-slate-400 text-xs">
            <Database className="w-4 h-4 text-orange-400" />
            <span>Storage Layer</span>
          </div>
          <p className="text-sm font-semibold text-white">{dbConnected ? 'MongoDB' : 'In-Memory Cache'}</p>
          <p className="text-[11px] text-slate-400 mt-1">Status: Active & Resilient</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2 text-slate-400 text-xs">
            <Cpu className="w-4 h-4 text-orange-400" />
            <span>Target Hardware</span>
          </div>
          <p className="text-sm font-semibold text-white">{deviceStatus?.deviceId || 'ESP32-C3'}</p>
          <p className="text-[11px] text-slate-400 mt-1">Status: {deviceStatus?.status || 'Awaiting Data'}</p>
        </div>
      </div>
    </div>
  );
}
