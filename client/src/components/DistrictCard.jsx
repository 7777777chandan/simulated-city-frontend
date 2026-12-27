import { AlertTriangle, Bus, Loader2, Power, Trees, ZapOff } from "lucide-react";
import { useEffect, useState } from "react";
import { formatDuration, getActionExplanation, getLevelInfo } from "../utils/levels";

export function DistrictCard({
  district,
  isHighlighted,
  isConnectionLost,
  isReplaying = false,
  pendingAction,
  onAction,
  onSelect,
}) {
  const [now, setNow] = useState(() => Date.now());
  const [previewAction, setPreviewAction] = useState(null);

  useEffect(() => {
    if (!district.activeEvent) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [district.activeEvent]);

  const { id, name, traffic, power, pollution, powerOn, activeEvent } = district;
  const isBusy = Boolean(pendingAction);
  const actionsDisabled = isBusy || isConnectionLost || isReplaying;

  const metrics = [
    { key: "traffic", label: "Traffic", value: traffic },
    { key: "power", label: "Power", value: power },
    { key: "pollution", label: "Pollution", value: pollution },
  ];

  const isJam = activeEvent?.type === "TRAFFIC_JAM";

  return (
    <article
      aria-label={`${name} district`}
      className={[
        "panel p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors",
        !powerOn ? "bg-[#E2E8F0] border-[#94A3B8]" : "",
        isHighlighted ? "border-2 border-[#1D4ED8]" : "",
      ].join(" ")}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onSelect(id)}
              className="text-base font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer"
            >
              {name}
            </button>
            {!powerOn && (
              <span className="control-radius inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 bg-[#CBD5E1] text-[#1E293B] border border-[#94A3B8]">
                <ZapOff className="w-3 h-3" />
                Power off
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(id)}
          className="control-radius text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] active:bg-[#DBEAFE] px-2 py-1 border border-[#CBD5E1] shrink-0 cursor-pointer"
        >
          Details
        </button>
      </div>

      {/* Clickable Active Event Notice (flies 3D camera to this district) */}
      {activeEvent && (
        <button
          type="button"
          onClick={() => onSelect(id)}
          className="control-radius w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold border text-left cursor-pointer hover:opacity-90 transition-opacity"
          style={
            isJam
              ? {
                  backgroundColor: "#FFFBEB",
                  color: "#92400E",
                  borderColor: "#FDE68A",
                }
              : {
                  backgroundColor: "#FEF2F2",
                  color: "#991B1B",
                  borderColor: "#FECACA",
                }
          }
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {isJam ? "Traffic jam" : "Power outage"}
          </span>
          <span className="tabular-nums">{formatDuration(activeEvent.startedAt, now)}</span>
        </button>
      )}

      {/* Metrics */}
      <div className="space-y-3">
        {metrics.map(({ key, label, value }) => {
          const level = getLevelInfo(value);
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#334155]">{label}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  <span className="font-semibold" style={{ color: level.textColor }}>
                    {level.label}
                  </span>
                  <span className="font-semibold text-[#0F172A] w-7 text-right">{value}</span>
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

      {/* Actions + pre-action server explanation */}
      <div className="space-y-2 pt-1 border-t border-[#E2E8F0]">
        <div
          className="grid grid-cols-3 gap-2 pt-2"
          onMouseLeave={() => setPreviewAction(null)}
        >
          <button
            type="button"
            disabled={actionsDisabled}
            onMouseEnter={() => setPreviewAction("add_bus")}
            onFocus={() => setPreviewAction("add_bus")}
            onBlur={() => setPreviewAction(null)}
            onClick={() => onAction(id, "add_bus")}
            className="control-radius flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white disabled:bg-[#94A3B8] disabled:text-[#F8FAFC] disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {pendingAction === "add_bus" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Bus className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Add bus</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled || !powerOn}
            onMouseEnter={() => setPreviewAction("plant_trees")}
            onFocus={() => setPreviewAction("plant_trees")}
            onBlur={() => setPreviewAction(null)}
            onClick={() => onAction(id, "plant_trees")}
            className="control-radius flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {pendingAction === "plant_trees" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Trees className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Plant trees</span>
          </button>

          <button
            type="button"
            disabled={actionsDisabled}
            onMouseEnter={() => setPreviewAction("toggle_power")}
            onFocus={() => setPreviewAction("toggle_power")}
            onBlur={() => setPreviewAction(null)}
            onClick={() => onAction(id, "toggle_power")}
            className="control-radius flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {pendingAction === "toggle_power" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Power className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{powerOn ? "Power off" : "Power on"}</span>
          </button>
        </div>

        <p className="text-xs text-[#334155] min-h-[2rem] leading-snug">
          {isReplaying
            ? "Actions disabled while viewing Past history."
            : previewAction
            ? getActionExplanation(previewAction, powerOn)
            : !powerOn
            ? "Plant trees disabled: district has no power. Hover or focus an action to preview its effect."
            : "Hover or focus an action to see what it does before clicking."}
        </p>
      </div>
    </article>
  );
}
