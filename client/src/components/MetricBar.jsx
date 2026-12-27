import { Car, CloudFog, Zap } from "lucide-react";
import { getLevelInfo } from "../utils/levels";

const METRIC_META = {
  traffic: {
    label: "Traffic",
    icon: Car,
    tooltip: "Vehicle congestion (0–100). 0–39 Low, 40–69 Medium, 70–100 High. Add bus lowers by 20.",
  },
  power: {
    label: "Power",
    icon: Zap,
    tooltip: "Electrical grid load (0–100). Drops to 0 when power is off; Plant trees requires power.",
  },
  pollution: {
    label: "Pollution",
    icon: CloudFog,
    tooltip: "Air pollution index (0–100). 0–39 Low, 40–69 Medium, 70–100 High. Plant trees lowers by 15.",
  },
};

export function MetricBar({
  metricKey,
  value,
  delta = 0,
  minVal,
  maxVal,
  compact = false,
}) {
  const meta = METRIC_META[metricKey] || METRIC_META.traffic;
  const Icon = meta.icon;
  const level = getLevelInfo(value);
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

  const deltaText =
    delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : "0";
  const arrow = delta > 0 ? "↑" : delta < 0 ? "↓" : "→";

  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"} title={meta.tooltip}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
          <Icon className="w-3.5 h-3.5 shrink-0 text-[#334155]" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>

        <span className="flex items-center gap-2 tabular-nums">
          {delta !== undefined && (
            <span
              className="text-[11px] text-[#475569]"
              title="Change since previous reading"
            >
              {arrow} {deltaText}
            </span>
          )}
          <span className="font-semibold" style={{ color: level.textColor }}>
            {level.label}
          </span>
          <span className="font-semibold text-[#0F172A] w-6 text-right">{clamped}</span>
        </span>
      </div>

      {/* Level bar with threshold marks at 40 and 70 */}
      <div className="relative h-2.5 rounded-sm bg-[#E2E8F0] overflow-hidden">
        <div
          className="h-full rounded-sm transition-all duration-200"
          style={{ width: `${clamped}%`, backgroundColor: level.barColor }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-px bg-[#475569]/60"
          style={{ left: "40%" }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-px bg-[#475569]/60"
          style={{ left: "70%" }}
        />
      </div>

      {minVal !== undefined && maxVal !== undefined && (
        <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
          <span>Session low {minVal}</span>
          <span>Session high {maxVal}</span>
        </div>
      )}
    </div>
  );
}
