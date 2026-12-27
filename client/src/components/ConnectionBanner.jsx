import { RefreshCw, WifiOff } from "lucide-react";

export function ConnectionBanner({ visible }) {
  if (!visible) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-500/40 bg-rose-950/60 backdrop-blur-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-rose-100 shadow-lg shadow-rose-950/40"
    >
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
          <WifiOff className="w-4 h-4 text-rose-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-rose-100">
            Connection lost — showing last known city state
          </p>
          <p className="text-xs text-rose-200/80">
            Actions are paused until the server responds. Retrying automatically every 2 seconds.
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-200 bg-rose-500/20 px-2.5 py-1 rounded-full">
        <RefreshCw className="w-3 h-3 animate-spin" />
        Retrying...
      </span>
    </div>
  );
}
