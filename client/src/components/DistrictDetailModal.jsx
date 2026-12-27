import {
  AlertTriangle,
  Bus,
  Car,
  CloudFog,
  Loader2,
  Power,
  Trees,
  X,
  Zap,
  ZapOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatDuration, formatTime, getLevelInfo } from "../utils/levels";
import { AnimatedNumber } from "./AnimatedNumber";

export function DistrictDetailModal({
  district,
  events = [],
  isConnectionLost,
  pendingAction,
  onAction,
  onClose,
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!district) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [district, onClose]);

  useEffect(() => {
    if (!district?.activeEvent) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [district?.activeEvent]);

  if (!district) return null;

  const { id, name, traffic, power, pollution, powerOn, activeEvent } = district;
  const isBusy = Boolean(pendingAction);
  const actionsDisabled = isBusy || isConnectionLost;

  const districtEvents = events
    .filter((ev) => ev.message.toLowerCase().includes(name.toLowerCase()))
    .slice(0, 6);

  const metrics = [
    { label: "Traffic", value: traffic, icon: Car, hint: "Reduced by Add Bus (-20)" },
    { label: "Power", value: power, icon: Zap, hint: "Required for Plant Trees" },
    { label: "Pollution", value: pollution, icon: CloudFog, hint: "Reduced by Plant Trees (-15)" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} district details`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel rounded-2xl w-full max-w-lg p-5 sm:p-6 space-y-5 border border-cyan-500/30 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-white">{name}</h2>
              {!powerOn && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  <ZapOff className="w-3.5 h-3.5" /> Power off
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              District ID: <span className="font-mono-num text-slate-300">{id}</span> • Press Esc to close
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active event alert */}
        {activeEvent && (
          <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/35 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <div className="text-xs">
                <p className="font-semibold">
                  {activeEvent.type === "TRAFFIC_JAM" ? "Active Traffic Jam" : "Active Power Outage"}
                </p>
                <p className="text-amber-200/80">
                  {activeEvent.type === "TRAFFIC_JAM"
                    ? "Dispatch a bus route to clear the jam immediately."
                    : "Restore power to bring the district back online."}
                </p>
              </div>
            </div>
            <span className="font-mono-num text-xs font-semibold text-amber-300 bg-amber-500/20 px-2.5 py-1 rounded-full shrink-0">
              {formatDuration(activeEvent.startedAt, now)}
            </span>
          </div>
        )}

        {/* Metrics */}
        <div className="space-y-3">
          {metrics.map(({ label, value, icon: Icon, hint }) => {
            const level = getLevelInfo(value);
            return (
              <div key={label} className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                    <Icon className="w-4 h-4" style={{ color: level.color }} />
                    {label}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold" style={{ color: level.color }}>
                      {level.label}
                    </span>
                    <span className="text-sm font-bold text-white">
                      <AnimatedNumber value={value} />
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: level.color }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">{hint}</p>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onAction(id, "add_bus")}
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/30 disabled:opacity-50 cursor-pointer"
          >
            {pendingAction === "add_bus" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bus className="w-4 h-4" />}
            <span>Add Bus</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled || !powerOn}
            title={!powerOn ? `Disabled: ${name} has no power` : "Plant trees"}
            onClick={() => onAction(id, "plant_trees")}
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 disabled:opacity-45 cursor-pointer"
          >
            {pendingAction === "plant_trees" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trees className="w-4 h-4" />}
            <span>Plant Trees</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onAction(id, "toggle_power")}
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 disabled:opacity-50 cursor-pointer"
          >
            {pendingAction === "toggle_power" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Power className="w-4 h-4" />}
            <span>{powerOn ? "Power Off" : "Restore"}</span>
          </button>
        </div>

        {/* Recent district events */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Recent {name} Activity
          </h3>
          {districtEvents.length === 0 ? (
            <p className="text-xs text-slate-500">No recent events for {name}.</p>
          ) : (
            <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {districtEvents.map((ev) => (
                <li
                  key={ev._key || `${ev.id}-${ev.timestamp}`}
                  className="text-xs text-slate-300 flex items-center justify-between gap-2 bg-slate-900/50 rounded-lg px-2.5 py-1.5 border border-slate-800/70"
                >
                  <span className="truncate">{ev.message}</span>
                  <time className="font-mono-num text-[10px] text-slate-400 shrink-0">
                    {formatTime(ev.timestamp)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
