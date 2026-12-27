import { Loader2 } from "lucide-react";

export function LoadingSkeleton({ isWakingUp }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading city dashboard">
      {isWakingUp && (
        <div
          role="status"
          className="glass-panel rounded-xl border-cyan-500/30 px-4 py-3.5 flex items-center gap-3 text-cyan-100"
        >
          <Loader2 className="w-5 h-5 text-cyan-300 animate-spin shrink-0" />
          <div>
            <p className="text-sm font-semibold">
              Waking up the city, this can take about a minute
            </p>
            <p className="text-xs text-slate-300">
              Still trying to reach the simulation server automatically...
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 h-64 animate-pulse">
          <div className="h-4 w-32 bg-slate-700/60 rounded mb-6" />
          <div className="h-32 w-32 rounded-full bg-slate-700/40 mx-auto" />
        </div>
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass-panel rounded-2xl p-5 h-56 animate-pulse">
              <div className="h-5 w-28 bg-slate-700/60 rounded mb-4" />
              <div className="space-y-3">
                <div className="h-2.5 w-full bg-slate-700/40 rounded" />
                <div className="h-2.5 w-full bg-slate-700/40 rounded" />
                <div className="h-2.5 w-full bg-slate-700/40 rounded" />
              </div>
              <div className="grid grid-cols-3 gap-2 mt-6">
                <div className="h-9 bg-slate-700/40 rounded-lg" />
                <div className="h-9 bg-slate-700/40 rounded-lg" />
                <div className="h-9 bg-slate-700/40 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
