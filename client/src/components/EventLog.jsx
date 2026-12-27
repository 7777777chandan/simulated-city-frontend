import { AlertTriangle, CheckCircle2, Terminal } from "lucide-react";
import { formatTime } from "../utils/levels";

const TYPE_STYLES = {
  ACTION: {
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    row: "border-l-cyan-400",
    icon: Terminal,
  },
  EVENT: {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    row: "border-l-amber-400",
    icon: AlertTriangle,
  },
  RESOLVED: {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    row: "border-l-emerald-400",
    icon: CheckCircle2,
  },
};

export function EventLog({ events }) {
  return (
    <section
      aria-label="City event log"
      className="glass-panel rounded-2xl p-5 flex flex-col gap-3 h-full max-h-[540px]"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Event Log
          </h2>
          <p className="text-xs text-slate-400">Newest first • live feed</p>
        </div>
        <span className="text-xs font-mono-num text-slate-400 bg-slate-900/70 px-2.5 py-1 rounded-full border border-slate-800">
          {events.length}
        </span>
      </div>

      {events.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-10 text-center text-xs text-slate-400">
          No events recorded yet. Trigger an action or wait for city simulation events.
        </div>
      ) : (
        <ul className="space-y-2 overflow-y-auto pr-1 flex-1">
          {events.map((ev) => {
            const style = TYPE_STYLES[ev.type] || TYPE_STYLES.ACTION;
            const Icon = style.icon;
            return (
              <li
                key={ev._key || `${ev.id}-${ev.timestamp}`}
                className={`rounded-xl bg-slate-900/65 border border-slate-800/80 border-l-2 ${style.row} p-3 space-y-1`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${style.badge}`}
                  >
                    <Icon className="w-3 h-3" />
                    {ev.type}
                  </span>
                  <time className="text-[11px] font-mono-num text-slate-400">
                    {formatTime(ev.timestamp)}
                  </time>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{ev.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
