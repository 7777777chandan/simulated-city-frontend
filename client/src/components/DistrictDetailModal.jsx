import { AlertTriangle, Bus, Loader2, Power, Trees, X, ZapOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDuration, formatTime, getLevelInfo } from "../utils/levels";

export function DistrictDetailModal({
  district,
  events = [],
  isConnectionLost,
  pendingAction,
  onAction,
  onClose,
}) {
  const [now, setNow] = useState(() => Date.now());
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!district) return undefined;
    closeBtnRef.current?.focus();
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
  const isJam = activeEvent?.type === "TRAFFIC_JAM";

  const districtEvents = events
    .filter((ev) => ev.message.toLowerCase().includes(name.toLowerCase()))
    .slice(0, 6);

  const metrics = [
    { label: "Traffic", value: traffic, hint: "Reduced by Add bus (-20)" },
    { label: "Power", value: power, hint: "Required for Plant trees" },
    { label: "Pollution", value: pollution, hint: "Reduced by Plant trees (-15)" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} district details`}
      className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#0F172A]/40"
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-lg p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-semibold text-[#0F172A]">{name}</h2>
              {!powerOn && (
                <span className="control-radius inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 bg-[#E2E8F0] text-[#1E293B] border border-[#94A3B8]">
                  <ZapOff className="w-3.5 h-3.5" />
                  Power off
                </span>
              )}
            </div>
            <p className="text-xs text-[#475569] mt-0.5">Press Escape to close</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="control-radius p-1.5 bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active event alert */}
        {activeEvent && (
          <div
            className="control-radius p-3 flex items-center justify-between gap-3 border"
            style={
              isJam
                ? { backgroundColor: "#FFFBEB", borderColor: "#FDE68A", color: "#92400E" }
                : { backgroundColor: "#FEF2F2", borderColor: "#FECACA", color: "#991B1B" }
            }
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold">
                  {isJam ? "Active traffic jam" : "Active power outage"}
                </p>
                <p>
                  {isJam
                    ? "Add a bus route to clear the jam."
                    : "Turn on power to restore the district."}
                </p>
              </div>
            </div>
            <span className="tabular-nums text-xs font-semibold shrink-0">
              {formatDuration(activeEvent.startedAt, now)}
            </span>
          </div>
        )}

        {/* Metrics as clean divided rows (no nested cards) */}
        <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
          {metrics.map(({ label, value, hint }) => {
            const level = getLevelInfo(value);
            return (
              <div key={label} className="py-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F172A]">{label}</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    <span className="font-semibold" style={{ color: level.textColor }}>
                      {level.label}
                    </span>
                    <span className="text-sm font-semibold text-[#0F172A]">{value}</span>
                  </span>
                </div>
                <div className="h-2 rounded-sm bg-[#E2E8F0] overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{
                      width: `${Math.max(0, Math.min(100, value))}%`,
                      backgroundColor: level.barColor,
                    }}
                  />
                </div>
                <p className="text-xs text-[#475569]">{hint}</p>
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
            className="control-radius flex flex-col items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white disabled:bg-[#94A3B8] disabled:cursor-not-allowed cursor-pointer"
          >
            {pendingAction === "add_bus" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Bus className="w-4 h-4" />
            )}
            <span>Add bus</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled || !powerOn}
            title={!powerOn ? `Disabled: ${name} has no power` : "Plant trees"}
            onClick={() => onAction(id, "plant_trees")}
            className="control-radius flex flex-col items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed cursor-pointer"
          >
            {pendingAction === "plant_trees" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trees className="w-4 h-4" />
            )}
            <span>Plant trees</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onAction(id, "toggle_power")}
            className="control-radius flex flex-col items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed cursor-pointer"
          >
            {pendingAction === "toggle_power" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Power className="w-4 h-4" />
            )}
            <span>{powerOn ? "Power off" : "Power on"}</span>
          </button>
        </div>

        {/* Recent district events */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#334155]">Recent {name} activity</h3>
          {districtEvents.length === 0 ? (
            <p className="text-xs text-[#475569]">No recent events for {name}.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] max-h-32 overflow-y-auto">
              {districtEvents.map((ev) => (
                <li
                  key={ev._key || `${ev.id}-${ev.timestamp}`}
                  className="text-xs text-[#0F172A] flex items-center justify-between gap-2 py-1.5"
                >
                  <span className="truncate">{ev.message}</span>
                  <time className="tabular-nums text-xs text-[#475569] shrink-0">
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
