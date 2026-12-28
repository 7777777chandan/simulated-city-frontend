import { AlertTriangle, Bus, Loader2, Power, Trees, ZapOff } from "lucide-react";
import { useEffect, useState } from "react";
import { getDistrictAdvice } from "../utils/advisor";
import { formatDuration, getActionExplanation } from "../utils/levels";
import { MetricBar } from "./MetricBar";

export function DistrictCard({
  district,
  stats,
  isHighlighted,
  isConnectionLost,
  isReplaying = false,
  pendingAction,
  onAction,
  onSelect,
  compact = false,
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
  const advice = getDistrictAdvice(district);
  const isJam = activeEvent?.type === "TRAFFIC_JAM";

  return (
    <article
      aria-label={`${name} district`}
      className={[
        "panel flex flex-col justify-between gap-3 transition-colors",
        compact ? "p-3.5" : "p-4 sm:p-5",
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
          className="control-radius min-h-[36px] sm:min-h-0 text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] active:bg-[#DBEAFE] px-2.5 py-1 border border-[#CBD5E1] shrink-0 cursor-pointer"
        >
          Details
        </button>
      </div>

      {/* Clickable Active Event */}
      {activeEvent && (
        <button
          type="button"
          onClick={() => onSelect(id)}
          className="control-radius w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold border text-left cursor-pointer"
          style={
            isJam
              ? { backgroundColor: "#FFFBEB", color: "#92400E", borderColor: "#FDE68A" }
              : { backgroundColor: "#FEF2F2", color: "#991B1B", borderColor: "#FECACA" }
          }
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {isJam ? "Traffic jam" : "Power outage"}
          </span>
          <span className="tabular-nums">{formatDuration(activeEvent.startedAt, now)}</span>
        </button>
      )}

      {/* Metrics with 40/70 marks, icons, delta, and session min/max */}
      <div className={compact ? "space-y-2" : "space-y-2.5"}>
        <MetricBar
          metricKey="traffic"
          value={traffic}
          delta={stats?.deltas?.traffic}
          minVal={stats?.min?.traffic}
          maxVal={stats?.max?.traffic}
          compact={compact}
        />
        <MetricBar
          metricKey="power"
          value={power}
          delta={stats?.deltas?.power}
          minVal={stats?.min?.power}
          maxVal={stats?.max?.power}
          compact={compact}
        />
        <MetricBar
          metricKey="pollution"
          value={pollution}
          delta={stats?.deltas?.pollution}
          minVal={stats?.min?.pollution}
          maxVal={stats?.max?.pollution}
          compact={compact}
        />
      </div>

      {/* Advisor 1-line note */}
      {advice?.action && (
        <p className="text-[11px] text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] control-radius px-2.5 py-1.5 leading-snug">
          <strong className="text-[#0F172A]">Tip:</strong> {advice.reason}
        </p>
      )}

      {/* Actions + pre-action server explanation */}
      <div className="space-y-2 pt-1 border-t border-[#E2E8F0]">
        <div
          className="grid grid-cols-3 gap-2 pt-2"
          onMouseLeave={() => setPreviewAction(null)}
        >
          <button
            type="button"
            disabled={actionsDisabled}
            title={getActionExplanation("add_bus", powerOn)}
            onMouseEnter={() => setPreviewAction("add_bus")}
            onFocus={() => setPreviewAction("add_bus")}
            onBlur={() => setPreviewAction(null)}
            onClick={() => onAction(id, "add_bus")}
            className="control-radius min-h-[44px] sm:min-h-[40px] flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white disabled:bg-[#94A3B8] disabled:text-[#F8FAFC] disabled:cursor-not-allowed transition-colors cursor-pointer"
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
            title={getActionExplanation("plant_trees", powerOn)}
            onMouseEnter={() => setPreviewAction("plant_trees")}
            onFocus={() => setPreviewAction("plant_trees")}
            onBlur={() => setPreviewAction(null)}
            onClick={() => onAction(id, "plant_trees")}
            className="control-radius min-h-[44px] sm:min-h-[40px] flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors cursor-pointer"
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
            title={getActionExplanation("toggle_power", powerOn)}
            onMouseEnter={() => setPreviewAction("toggle_power")}
            onFocus={() => setPreviewAction("toggle_power")}
            onBlur={() => setPreviewAction(null)}
            onClick={() => onAction(id, "toggle_power")}
            className="control-radius min-h-[44px] sm:min-h-[40px] flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#1D4ED8] disabled:border-[#CBD5E1] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors cursor-pointer"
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
            ? "Plant trees disabled: district has no power."
            : "Hover or focus an action to see its effect."}
        </p>
      </div>
    </article>
  );
}
