import { AlertTriangle, Bus, Loader2, Power, Trees, X, ZapOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDuration, formatTime, getActionExplanation, getLevelInfo } from "../utils/levels";

export function DistrictDetailModal({
  district,
  events = [],
  isConnectionLost,
  isReplaying = false,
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
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [district?.activeEvent]);

  if (!district) return null;

  const { id, name, traffic, power, pollution, powerOn, activeEvent } = district;
  const isBusy = Boolean(pendingAction);
  const actionsDisabled = isBusy || isConnectionLost || isReplaying;
  const isJam = activeEvent?.type === "TRAFFIC_JAM";

  const districtEvents = events
    .filter((ev) => ev.message.toLowerCase().includes(name.toLowerCase()))
    .slice(0, 5);

  const metrics = [
    { label: "Traffic", value: traffic },
    { label: "Power", value: power },
    { label: "Pollution", value: pollution },
  ];

  const actionItems = [
    {
      action: "add_bus",
      label: "Add bus",
      icon: Bus,
      disabled: actionsDisabled,
      primary: true,
    },
    {
      action: "plant_trees",
      label: "Plant trees",
      icon: Trees,
      disabled: actionsDisabled || !powerOn,
      primary: false,
    },
    {
      action: "toggle_power",
      label: powerOn ? "Power off" : "Power on",
      icon: Power,
      disabled: actionsDisabled,
      primary: false,
    },
  ];

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label={`${name} district details`}
      className="fixed bottom-3 right-3 left-3 sm:left-auto sm:w-[380px] z-20 panel p-4 sm:p-5 space-y-4 shadow-lg max-h-[80vh] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold text-[#0F172A]">{name}</h2>
            {!powerOn && (
              <span className="control-radius inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 bg-[#E2E8F0] text-[#1E293B] border border-[#94A3B8]">
                <ZapOff className="w-3.5 h-3.5" />
                Power off
              </span>
            )}
          </div>
          <p className="text-xs text-[#475569] mt-0.5">Press Escape or Whole city to return</p>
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
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <div className="text-xs">
              <p className="font-semibold">
                {isJam ? "Active traffic jam" : "Active power outage"}
              </p>
            </div>
          </div>
          <span className="tabular-nums text-xs font-semibold shrink-0">
            {formatDuration(activeEvent.startedAt, now)}
          </span>
        </div>
      )}

      {/* Metrics */}
      <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
        {metrics.map(({ label, value }) => {
          const level = getLevelInfo(value);
          return (
            <div key={label} className="py-2.5 space-y-1">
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
            </div>
          );
        })}
      </div>

      {/* Actions with exact server/index.js explanations shown before acting */}
      <div className="space-y-2.5">
        {isReplaying && (
          <p className="text-xs font-semibold text-[#92400E]">
            Actions disabled while viewing Past history.
          </p>
        )}
        {actionItems.map(({ action, label, icon: Icon, disabled, primary }) => (
          <div key={action} className="space-y-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction(id, action)}
              className={[
                "control-radius w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer",
                primary
                  ? "bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white border-[#1D4ED8] disabled:bg-[#94A3B8] disabled:border-[#94A3B8] disabled:cursor-not-allowed"
                  : "bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed",
              ].join(" ")}
            >
              {pendingAction === action ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Icon className="w-3.5 h-3.5" />
              )}
              <span>{label}</span>
            </button>
            <p className="text-xs text-[#475569] leading-snug">
              {getActionExplanation(action, powerOn)}
            </p>
          </div>
        ))}
      </div>

      {/* Recent district events */}
      <div className="space-y-1.5">
        <h3 className="text-xs font-semibold text-[#334155]">Recent {name} activity</h3>
        {districtEvents.length === 0 ? (
          <p className="text-xs text-[#475569]">No recent events for {name}.</p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] max-h-28 overflow-y-auto">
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
    </aside>
  );
}
