import { Activity, Radio, WifiOff } from "lucide-react";
import { formatTime } from "../utils/levels";

export function Header({ isConnectionLost, isInitialLoading, lastUpdated, activeEventsCount }) {
  return (
    <header className="glass-panel rounded-2xl px-4 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-400/20 via-emerald-400/15 to-violet-500/25 border border-cyan-400/30 flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/10">
          <Activity className="w-5 h-5 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              CityPulse
            </h1>
            <span className="hidden sm:inline-block text-xs text-slate-400 border-l border-slate-700/80 pl-2.5">
              A living city at night
            </span>
          </div>
          <p className="text-xs text-slate-400 truncate">
            {lastUpdated ? `Last sync ${formatTime(lastUpdated)}` : "Connecting to city grid..."}
            {activeEventsCount > 0 && (
              <span className="ml-2 text-amber-300 font-medium">
                • {activeEventsCount} active {activeEventsCount === 1 ? "alert" : "alerts"}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {isConnectionLost ? (
          <span
            role="status"
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/35"
          >
            <WifiOff className="w-3.5 h-3.5" />
            Connection lost
          </span>
        ) : isInitialLoading ? (
          <span
            role="status"
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/35"
          >
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            Connecting
          </span>
        ) : (
          <span
            role="status"
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Live • 2s
          </span>
        )}
      </div>
    </header>
  );
}
