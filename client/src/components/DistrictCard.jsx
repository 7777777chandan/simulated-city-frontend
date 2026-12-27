import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Bus,
  Car,
  CloudFog,
  Loader2,
  Maximize2,
  Power,
  Trees,
  Zap,
  ZapOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatDuration, getLevelInfo } from "../utils/levels";
import { AnimatedNumber } from "./AnimatedNumber";

export function DistrictCard({
  district,
  isHighlighted,
  isConnectionLost,
  pendingAction,
  onAction,
  onSelect,
}) {
  const [now, setNow] = useState(() => Date.now());
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!district.activeEvent) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [district.activeEvent]);

  const { id, name, traffic, power, pollution, powerOn, activeEvent } = district;
  const isBusy = Boolean(pendingAction);
  const actionsDisabled = isBusy || isConnectionLost;

  const metrics = [
    { key: "traffic", label: "Traffic", value: traffic, icon: Car },
    { key: "power", label: "Power", value: power, icon: Zap },
    { key: "pollution", label: "Pollution", value: pollution, icon: CloudFog },
  ];

  const isJam = activeEvent?.type === "TRAFFIC_JAM";

  return (
    <motion.article
      aria-label={`${name} district`}
      whileHover={prefersReducedMotion ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={[
        "glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors duration-300 relative overflow-hidden",
        !powerOn ? "bg-slate-950/90 border-slate-800/70 saturate-50 brightness-75" : "",
        isHighlighted
          ? "ring-2 ring-cyan-400 shadow-[0_0_28px_rgba(34,211,238,0.35)] border-cyan-400/60"
          : "",
        activeEvent && !isHighlighted
          ? isJam
            ? "border-amber-400/50 shadow-[0_0_20px_rgba(251,191,36,0.12)]"
            : "border-rose-400/50 shadow-[0_0_20px_rgba(248,113,113,0.12)]"
          : "",
      ].join(" ")}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onSelect(id)}
              className="text-base font-bold text-white hover:text-cyan-300 transition-colors text-left cursor-pointer"
            >
              {name}
            </button>
            {!powerOn && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                <ZapOff className="w-3 h-3 text-slate-400" />
                Power off
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            ID: <span className="font-mono-num">{id}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelect(id)}
          aria-label={`Open ${name} details`}
          title="View district details"
          className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 text-slate-400 hover:text-cyan-300 border border-slate-800 transition-colors shrink-0 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Active Event Pill */}
      {activeEvent && (
        <div
          role="status"
          className={[
            "inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border",
            isJam
              ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
              : "bg-rose-500/15 text-rose-300 border-rose-500/40",
          ].join(" ")}
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {isJam ? "Traffic Jam" : "Power Outage"}
          </span>
          <span className="font-mono-num opacity-95">
            {formatDuration(activeEvent.startedAt, now)}
          </span>
        </div>
      )}

      {/* Metric bars */}
      <div className="space-y-3">
        {metrics.map(({ key, label, value, icon: Icon }) => {
          const level = getLevelInfo(value);
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                  <Icon className="w-3.5 h-3.5" style={{ color: level.color }} />
                  {label}
                </span>
                <span className="flex items-center gap-2 font-mono-num">
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.2 rounded border"
                    style={{
                      color: level.color,
                      borderColor: `${level.color}44`,
                      backgroundColor: `${level.color}18`,
                    }}
                  >
                    {level.label}
                  </span>
                  <span className="text-slate-100 font-semibold w-7 text-right">
                    <AnimatedNumber value={value} />
                  </span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(0, Math.min(100, value))}%`,
                    backgroundColor: level.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Action buttons — stacked icon + label so text never truncates */}
      <div className="space-y-1.5 pt-1">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onAction(id, "add_bus")}
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {pendingAction === "add_bus" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Bus className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Add Bus</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled || !powerOn}
            title={!powerOn ? `Disabled: ${name} has no power` : "Reduce pollution by 15"}
            onClick={() => onAction(id, "plant_trees")}
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {pendingAction === "plant_trees" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Trees className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Plant Trees</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onAction(id, "toggle_power")}
            className={[
              "flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold border disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer",
              powerOn
                ? "bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border-amber-500/30"
                : "bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 border-violet-400/40",
            ].join(" ")}
          >
            {pendingAction === "toggle_power" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Power className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{powerOn ? "Power Off" : "Restore"}</span>
          </button>
        </div>

        {!powerOn && (
          <p className="text-[11px] text-slate-400">
            Plant Trees disabled: district has no power.
          </p>
        )}
      </div>
    </motion.article>
  );
}
