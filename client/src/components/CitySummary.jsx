import { useState } from "react";
import { formatTime, getHappinessInfo, getLevelInfo } from "../utils/levels";

export function CitySummary({
  summary,
  districts = [],
  replayedPoint = null,
  onBackToLive,
}) {
  const [showBreakdown, setShowBreakdown] = useState(true);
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

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, happiness));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const metrics = [
    { label: "Avg traffic", value: avgTraffic, level: getLevelInfo(avgTraffic) },
    { label: "Avg power", value: avgPower, level: getLevelInfo(avgPower) },
    { label: "Avg pollution", value: avgPollution, level: getLevelInfo(avgPollution) },
  ];

  return (
    <section aria-label="City summary" className="panel p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">City happiness</h2>
            {isReplaying && (
              <span className="control-radius px-2 py-0.5 text-xs font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                Past
              </span>
            )}
          </div>
          <p className="text-xs font-semibold mt-0.5" style={{ color: happinessInfo.textColor }}>
            {happinessInfo.label} ({happiness}/100)
            {isReplaying ? ` at ${formatTime(replayedPoint.timestamp)}` : ""}
          </p>
        </div>

        {isReplaying ? (
          <button
            type="button"
            onClick={onBackToLive}
            className="control-radius text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white px-2.5 py-1.5 cursor-pointer"
          >
            Back to live
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            className="control-radius text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] active:bg-[#DBEAFE] border border-[#CBD5E1] px-2.5 py-1.5 transition-colors cursor-pointer"
          >
            {showBreakdown ? "Hide breakdown" : "Show breakdown"}
          </button>
        )}
      </div>

      {/* Ring + breakdown */}
      <div className="flex items-center gap-5">
        <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={happinessInfo.color}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: "stroke-dashoffset 400ms ease, stroke 300ms ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold text-[#0F172A] tabular-nums">
              {happiness}
            </span>
            <span className="text-xs text-[#475569]">of 100</span>
          </div>
        </div>

        {isReplaying ? (
          <p className="flex-1 text-xs text-[#475569] border-l border-[#E2E8F0] pl-4 leading-relaxed">
            Replaying historical summary from the history endpoint (averages and happiness only).
          </p>
        ) : (
          showBreakdown && (
            <dl className="flex-1 space-y-1.5 text-xs border-l border-[#E2E8F0] pl-4">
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
          )
        )}
      </div>

      {/* 3 Averages */}
      <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] pt-3.5">
        {metrics.map(({ label, value, level }) => (
          <div key={label} className="px-2 first:pl-0 last:pr-0 space-y-0.5">
            <div className="text-xs text-[#475569]">{label}</div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-semibold text-[#0F172A] tabular-nums">{value}</span>
              <span className="text-xs font-semibold" style={{ color: level.textColor }}>
                {level.label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
