import {
  AlertTriangle,
  Bus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  Power,
  Trees,
  X,
  ZapOff,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getDistrictAdvice } from "../utils/advisor";
import { formatDuration, formatTime, getActionExplanation } from "../utils/levels";
import { DistrictSparkline } from "./DistrictSparkline";
import { MetricBar } from "./MetricBar";

export function SelectedDistrictPanel({
  district,
  allDistricts = [],
  telemetry,
  events = [],
  isConnectionLost,
  isReplaying = false,
  pendingAction,
  onAction,
  onSelectDistrict,
  onClose,
  panelWidth = "normal",
  onToggleWidth,
}) {
  const [now, setNow] = useState(() => Date.now());
  const touchStartXRef = useRef(null);

  useEffect(() => {
    if (!district?.activeEvent) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [district?.activeEvent]);

  const cycleDistrict = (dir) => {
    if (!allDistricts.length) return;
    const idx = allDistricts.findIndex((d) => d.id === district?.id);
    const nextIdx =
      idx === -1
        ? 0
        : (idx + dir + allDistricts.length) % allDistricts.length;
    onSelectDistrict(allDistricts[nextIdx].id);
  };

  // On desktop when collapsed
  if (panelWidth === "collapsed") {
    return (
      <aside className="hidden lg:flex panel p-3 flex-col items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onToggleWidth?.("normal")}
          title="Expand district inspector panel"
          aria-label="Expand district inspector panel"
          className="control-radius p-2 bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold text-[#475569] [writing-mode:vertical-rl] rotate-180">
          {district ? district.name : "Inspector"}
        </span>
      </aside>
    );
  }

  // Empty selection state on desktop
  if (!district) {
    return (
      <aside
        aria-label="Selected district inspector"
        className="hidden lg:flex panel p-5 flex-col justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F172A]">District inspector</h2>
            <button
              type="button"
              onClick={() => onToggleWidth?.("collapsed")}
              title="Collapse inspector panel"
              aria-label="Collapse inspector panel"
              className="control-radius p-1 bg-white hover:bg-[#EFF6FF] text-[#475569] border border-[#CBD5E1] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            Click any district on the 3D scale model, the quick selector strip, or an alert to fly the camera in and inspect live values, trend sparklines, and advisor recommendations.
          </p>
        </div>

        <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
          <p className="text-xs font-semibold text-[#334155]">Quick jump</p>
          <div className="grid grid-cols-2 gap-2">
            {allDistricts.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDistrict(d.id)}
                className="control-radius px-3 py-2 text-xs font-semibold text-left bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F172A] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>
      </aside>
    );
  }

  const { id, name, traffic, power, pollution, powerOn, activeEvent } = district;
  const distStats = telemetry?.[id];
  const advice = getDistrictAdvice(district);
  const isBusy = Boolean(pendingAction);
  const actionsDisabled = isBusy || isConnectionLost || isReplaying;
  const isJam = activeEvent?.type === "TRAFFIC_JAM";

  const districtEvents = events
    .filter((ev) => ev.message.toLowerCase().includes(name.toLowerCase()))
    .slice(0, 4);

  const actionItems = [
    { action: "add_bus", label: "Add bus", icon: Bus, disabled: actionsDisabled, primary: true },
    { action: "plant_trees", label: "Plant trees", icon: Trees, disabled: actionsDisabled || !powerOn, primary: false },
    { action: "toggle_power", label: powerOn ? "Power off" : "Power on", icon: Power, disabled: actionsDisabled, primary: false },
  ];

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 48) {
      cycleDistrict(diff < 0 ? 1 : -1);
    }
  };

  return (
    <aside
      aria-label={`${name} district inspector`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={[
        // Mobile: swipeable bottom sheet; Desktop: docked right inspector
        "fixed inset-x-2 bottom-16 z-20 max-h-[68vh] overflow-y-auto shadow-lg lg:static lg:inset-auto lg:z-auto lg:max-h-none lg:shadow-none",
        "panel p-4 space-y-3.5",
      ].join(" ")}
    >
      {/* Mobile swipe handle */}
      <div className="lg:hidden flex justify-center -mt-1 pb-1">
        <span className="w-10 h-1 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-semibold text-[#0F172A]">{name}</h2>
            {!powerOn && (
              <span className="control-radius inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 bg-[#E2E8F0] text-[#1E293B] border border-[#94A3B8]">
                <ZapOff className="w-3 h-3" /> Power off
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#475569]">
            <span className="lg:hidden">Swipe left/right to switch district</span>
            <span className="hidden lg:inline">Press Escape or Whole city to return</span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => cycleDistrict(-1)}
            aria-label="Previous district"
            title="Previous district"
            className="control-radius min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 p-1.5 bg-white hover:bg-[#EFF6FF] text-[#334155] border border-[#CBD5E1] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => cycleDistrict(1)}
            aria-label="Next district"
            title="Next district"
            className="control-radius min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 p-1.5 bg-white hover:bg-[#EFF6FF] text-[#334155] border border-[#CBD5E1] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          {onToggleWidth && (
            <button
              type="button"
              onClick={() => onToggleWidth(panelWidth === "wide" ? "normal" : "wide")}
              aria-label={panelWidth === "wide" ? "Normal panel width" : "Widen panel"}
              title={panelWidth === "wide" ? "Normal panel width" : "Widen panel"}
              className="hidden lg:inline-flex control-radius p-1.5 bg-white hover:bg-[#EFF6FF] text-[#334155] border border-[#CBD5E1] cursor-pointer"
            >
              {panelWidth === "wide" ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close district panel"
            className="control-radius min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 p-1.5 bg-white hover:bg-[#EFF6FF] text-[#334155] border border-[#CBD5E1] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Active Event */}
      {activeEvent && (
        <div
          className="control-radius p-2.5 flex items-center justify-between gap-2 border text-xs font-semibold"
          style={
            isJam
              ? { backgroundColor: "#FFFBEB", borderColor: "#FDE68A", color: "#92400E" }
              : { backgroundColor: "#FEF2F2", borderColor: "#FECACA", color: "#991B1B" }
          }
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {isJam ? "Traffic jam" : "Power outage"}
          </span>
          <span className="tabular-nums">{formatDuration(activeEvent.startedAt, now)}</span>
        </div>
      )}

      {/* 3 Metric Bars with 40/70 marks, deltas, and session min/max */}
      <div className="space-y-3">
        <MetricBar
          metricKey="traffic"
          value={traffic}
          delta={distStats?.deltas?.traffic}
          minVal={distStats?.min?.traffic}
          maxVal={distStats?.max?.traffic}
          compact
        />
        <MetricBar
          metricKey="power"
          value={power}
          delta={distStats?.deltas?.power}
          minVal={distStats?.min?.power}
          maxVal={distStats?.max?.power}
          compact
        />
        <MetricBar
          metricKey="pollution"
          value={pollution}
          delta={distStats?.deltas?.pollution}
          minVal={distStats?.min?.pollution}
          maxVal={distStats?.max?.pollution}
          compact
        />
      </div>

      {/* Real collected sparkline */}
      <DistrictSparkline series={distStats?.series} />

      {/* Advisor recommendation (never acts automatically) */}
      {advice && (
        <div className="control-radius bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#0F172A]">Advisor suggestion</span>
            <span
              className="font-semibold"
              style={{
                color:
                  advice.priority === "urgent"
                    ? "#991B1B"
                    : advice.priority === "recommended"
                    ? "#92400E"
                    : "#166534",
              }}
            >
              {advice.label}
            </span>
          </div>
          <p className="text-xs text-[#334155] leading-snug">{advice.reason}</p>
        </div>
      )}

      {/* Actions with exact server/index.js explanations */}
      <div className="space-y-2 border-t border-[#E2E8F0] pt-2.5">
        {isReplaying && (
          <p className="text-xs font-semibold text-[#92400E]">
            Actions disabled while viewing Past history.
          </p>
        )}
        {actionItems.map(({ action, label, icon: Icon, disabled, primary }) => (
          <div key={action} className="space-y-0.5">
            <button
              type="button"
              disabled={disabled}
              title={getActionExplanation(action, powerOn)}
              onClick={() => onAction(id, action)}
              className={[
                "control-radius min-h-[44px] lg:min-h-[36px] w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer",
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
            <p className="text-[11px] text-[#475569] leading-snug">
              {getActionExplanation(action, powerOn)}
            </p>
          </div>
        ))}
      </div>

      {/* Recent District Log */}
      <div className="space-y-1 border-t border-[#E2E8F0] pt-2">
        <h3 className="text-xs font-semibold text-[#334155]">Recent {name} activity</h3>
        {districtEvents.length === 0 ? (
          <p className="text-xs text-[#475569]">No recent events for {name}.</p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0] max-h-24 overflow-y-auto">
            {districtEvents.map((ev) => (
              <li
                key={ev._key || `${ev.id}-${ev.timestamp}`}
                className="text-xs text-[#0F172A] flex items-center justify-between gap-2 py-1"
              >
                <span className="truncate">{ev.message}</span>
                <time className="tabular-nums text-[11px] text-[#475569] shrink-0">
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
