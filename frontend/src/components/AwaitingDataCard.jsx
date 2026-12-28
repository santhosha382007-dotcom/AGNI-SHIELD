import React from 'react';
import { Radio, Cloud, Key, CheckCircle, ShieldCheck } from 'lucide-react';

export default function AwaitingDataCard() {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-3xl mx-auto my-8 shadow-sm">
      <div className="text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-orange-600/10 border border-orange-500/20 text-orange-400 mx-auto flex items-center justify-center">
          <Cloud className="w-7 h-7" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Portal Initialized & Ready for Stream
          </h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto mt-2 leading-relaxed">
            All dummy and test data have been wiped. The portal is idling in clean mode, awaiting your ThingSpeak Channel ID and Read API Key.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-left">
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="flex items-center gap-2 text-orange-400 mb-1 text-xs font-semibold">
              <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-800 flex items-center justify-center text-[10px]">1</span>
              Local Server Active
            </div>
            <p className="text-xs text-slate-400">Running smoothly on <strong className="text-slate-200">Port 3058</strong>.</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="flex items-center gap-2 text-orange-400 mb-1 text-xs font-semibold">
              <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-800 flex items-center justify-center text-[10px]">2</span>
              Database Clean
            </div>
            <p className="text-xs text-slate-400">0 dummy records. Ready for pure hardware telemetry.</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="flex items-center gap-2 text-orange-400 mb-1 text-xs font-semibold">
              <span className="w-5 h-5 rounded-full bg-orange-950 border border-orange-800 flex items-center justify-center text-[10px]">3</span>
              ThingSpeak Relay
            </div>
            <p className="text-xs text-slate-400">Awaiting your Channel ID & Read Key to start polling.</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 text-xs text-slate-400 font-mono text-left">
          <p className="text-slate-300 font-sans font-semibold mb-1 flex items-center gap-2">
            <Key className="w-4 h-4 text-orange-400" />
            Configuring Your ThingSpeak Credentials:
          </p>
          <p className="text-slate-400 font-sans mb-2">
            Whenever you are ready, provide your channel details in chat or save them in <span className="text-orange-300">backend/.env</span>:
          </p>
          <div className="bg-slate-900 p-2.5 rounded border border-slate-800 text-[11px] text-slate-300 space-y-0.5">
            <div>THINGSPEAK_CHANNEL_ID="your_channel_id"</div>
            <div>THINGSPEAK_READ_API_KEY="your_read_api_key"</div>
          </div>
        </div>
      </div>
    </div>
  );
}
