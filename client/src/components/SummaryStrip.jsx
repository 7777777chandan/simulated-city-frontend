import { Car, CloudFog, Zap } from "lucide-react";
import { useState } from "react";
import { formatTime, getHappinessInfo, getLevelInfo } from "../utils/levels";

export function SummaryStrip({
  summary,
  districts = [],
  selectedDistrictId,
  onSelectDistrict,
  replayedPoint = null,
  onBackToLive,
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const activeSummary = replayedPoint || summary;
  if (!activeSummary) return null;

  const isReplaying = Boolean(replayedPoint);
  const { avgTraffic, avgPower, avgPollution, happiness } = activeSummary;
  const happinessInfo = getHappinessInfo(happiness);

  const powerOffCount = districts.filter((d) => !d.powerOn).length;
  const activeEventsCount = districts.filter((d) => Boolean(d.activeEvent)).length;
  const avgLoadPenalty = Math.round((avgTraffic + avgPollution) / 2);
  const powerPenalty = powerOffCount * 10;
  const eventPenalty = activeEventsCount * 5;

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, happiness));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const avgMetrics = [
    { label: "Avg traffic", value: avgTraffic, icon: Car, level: getLevelInfo(avgTraffic) },
    { label: "Avg power", value: avgPower, icon: Zap, level: getLevelInfo(avgPower) },
    { label: "Avg pollution", value: avgPollution, icon: CloudFog, level: getLevelInfo(avgPollution) },
  ];

  return (
    <section aria-label="City summary and district selector" className="panel p-3.5 sm:px-5 sm:py-3.5 space-y-3">
      <div className="flex flex-col lg:flex-row lg:flex-wrap xl:flex-nowrap lg:items-center justify-between gap-4">
        {/* Happiness Ring + Score + Breakdown toggle */}
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
              <circle cx="36" cy="36" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="6" />
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="none"
                stroke={happinessInfo.color}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: "stroke-dashoffset 220ms ease, stroke 200ms ease" }}
              />
            </svg>
            <span className="absolute text-base font-semibold text-[#0F172A] tabular-nums">
              {happiness}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#0F172A]">City happiness</h2>
              {isReplaying && (
                <span className="control-radius px-1.5 py-0.5 text-[11px] font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                  Past
                </span>
              )}
            </div>
            <p className="text-xs font-semibold" style={{ color: happinessInfo.textColor }}>
              {happinessInfo.label} ({happiness}/100)
              {isReplaying ? ` at ${formatTime(replayedPoint.timestamp)}` : ""}
            </p>
            {isReplaying ? (
              <button
                type="button"
                onClick={onBackToLive}
                className="control-radius text-xs font-semibold bg-[#1D4ED8] text-white px-2 py-0.5 cursor-pointer"
              >
                Back to live
              </button>
            ) : (
              <button
                type="button"
                aria-expanded={showBreakdown}
                onClick={() => setShowBreakdown((v) => !v)}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                {showBreakdown ? "Hide breakdown" : "Show breakdown"}
              </button>
            )}
          </div>
        </div>

        {/* 3 City Averages with consistent icons and 40/70 level marks */}
        <div className="grid grid-cols-3 gap-3 sm:gap-5 flex-1 min-w-[290px] max-w-xl">
          {avgMetrics.map(({ label, value, icon: Icon, level }) => (
            <div key={label} className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[#475569]">
                <Icon className="w-3.5 h-3.5 shrink-0 text-[#334155]" aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
              </div>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-base font-semibold text-[#0F172A]">{value}</span>
                <span className="text-xs font-semibold" style={{ color: level.textColor }}>
                  {level.label}
                </span>
              </div>
              <div className="relative h-1.5 rounded-sm bg-[#E2E8F0] overflow-hidden">
                <div
                  className="h-full"
                  style={{ width: `${Math.min(100, value)}%`, backgroundColor: level.barColor }}
                />
                <span aria-hidden="true" className="absolute top-0 bottom-0 w-px bg-[#475569]/60" style={{ left: "40%" }} />
                <span aria-hidden="true" className="absolute top-0 bottom-0 w-px bg-[#475569]/60" style={{ left: "70%" }} />
              </div>
            </div>
          ))}
        </div>

        {/* District Selector Strip */}
        <div
          aria-label="District quick selector"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5"
        >
          {districts.map((d) => {
            const worst = Math.max(d.traffic, d.pollution);
            const level = getLevelInfo(worst);
            const isSelected = selectedDistrictId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectDistrict(isSelected ? null : d.id)}
                title={`Focus ${d.name} (${level.label}${d.activeEvent ? `, ${d.activeEvent.type}` : ""})`}
                className={[
                  "control-radius min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                  isSelected
                    ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                    : "bg-white text-[#0F172A] border-[#CBD5E1] hover:bg-[#EFF6FF]",
                ].join(" ")}
              >
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: isSelected ? "#FFFFFF" : level.barColor }}
                />
                <span>{d.name}</span>
                <span
                  className="text-[11px]"
                  style={{ color: isSelected ? "#DBEAFE" : level.textColor }}
                >
                  {level.label}
                </span>
                {d.activeEvent && (
                  <span
                    className="text-[10px] px-1 rounded"
                    style={{
                      backgroundColor: isSelected ? "#1E3A8A" : "#FFFBEB",
                      color: isSelected ? "#FFFFFF" : "#92400E",
                    }}
                  >
                    {d.activeEvent.type === "TRAFFIC_JAM" ? "Jam" : "Outage"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Happiness Breakdown */}
      {showBreakdown && !isReplaying && (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[#E2E8F0] text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-[#475569]">Base score</dt>
            <dd className="font-semibold text-[#0F172A] tabular-nums">100</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#475569]">Traffic and pollution</dt>
            <dd className="font-semibold text-[#92400E] tabular-nums">-{avgLoadPenalty}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#475569]">Power off ({powerOffCount}×10)</dt>
            <dd
              className="font-semibold tabular-nums"
              style={{ color: powerPenalty > 0 ? "#991B1B" : "#475569" }}
            >
              -{powerPenalty}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#475569]">Active events ({activeEventsCount}×5)</dt>
            <dd
              className="font-semibold tabular-nums"
              style={{ color: eventPenalty > 0 ? "#991B1B" : "#475569" }}
            >
              -{eventPenalty}
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}
