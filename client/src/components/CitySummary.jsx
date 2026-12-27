import { Car, CloudFog, Info, Zap } from "lucide-react";
import { useState } from "react";
import { getHappinessInfo, getLevelInfo } from "../utils/levels";
import { AnimatedNumber } from "./AnimatedNumber";

export function CitySummary({ summary, districts = [] }) {
  const [showBreakdown, setShowBreakdown] = useState(true);
  if (!summary) return null;

  const { avgTraffic, avgPower, avgPollution, happiness } = summary;
  const happinessInfo = getHappinessInfo(happiness);

  const powerOffCount = districts.filter((d) => !d.powerOn).length;
  const activeEventsCount = districts.filter((d) => Boolean(d.activeEvent)).length;
  const avgLoadPenalty = Math.round((avgTraffic + avgPollution) / 2);
  const powerPenalty = powerOffCount * 10;
  const eventPenalty = activeEventsCount * 5;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, happiness));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const metrics = [
    {
      label: "Avg Traffic",
      value: avgTraffic,
      icon: Car,
      level: getLevelInfo(avgTraffic),
    },
    {
      label: "Avg Power",
      value: avgPower,
      icon: Zap,
      level: getLevelInfo(avgPower),
    },
    {
      label: "Avg Pollution",
      value: avgPollution,
      icon: CloudFog,
      level: getLevelInfo(avgPollution),
    },
  ];

  return (
    <section
      aria-label="City summary"
      className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            City Happiness
          </h2>
          <p className={`text-xs font-medium mt-0.5 ${happinessInfo.textClass}`}>
            {happinessInfo.label} condition
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700/70 transition-colors cursor-pointer"
        >
          <Info className="w-3.5 h-3.5 text-cyan-300" />
          {showBreakdown ? "Hide math" : "Score math"}
        </button>
      </div>

      {/* Happiness Ring */}
      <div className="flex flex-col items-center justify-center py-1">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="11"
            />
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke={happinessInfo.color}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{
                transition: "stroke-dashoffset 600ms ease, stroke 400ms ease",
                filter: `drop-shadow(0 0 10px ${happinessInfo.color}55)`,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tracking-tight text-white">
              <AnimatedNumber value={happiness} />
            </span>
            <span className="text-[10px] uppercase tracking-widest text-slate-400">
              / 100
            </span>
          </div>
        </div>
      </div>

      {/* Happiness Breakdown */}
      {showBreakdown && (
        <div className="rounded-xl bg-slate-900/65 border border-slate-800/80 p-3 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-300">
            <span>Base score</span>
            <span className="font-mono-num text-emerald-300">100</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Traffic + Pollution drag</span>
            <span className="font-mono-num text-amber-300">-{avgLoadPenalty}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Power-off penalty ({powerOffCount}×10)</span>
            <span className={`font-mono-num ${powerPenalty > 0 ? "text-rose-300" : "text-slate-500"}`}>
              -{powerPenalty}
            </span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Active events ({activeEventsCount}×5)</span>
            <span className={`font-mono-num ${eventPenalty > 0 ? "text-rose-300" : "text-slate-500"}`}>
              -{eventPenalty}
            </span>
          </div>
        </div>
      )}

      {/* 3 Averages */}
      <div className="grid grid-cols-3 gap-2">
        {metrics.map(({ label, value, icon: Icon, level }) => (
          <div
            key={label}
            className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-2.5 flex flex-col gap-1"
          >
            <div className="flex items-center justify-between gap-1 text-slate-400">
              <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: level.color }} />
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded border"
                style={{
                  color: level.color,
                  borderColor: `${level.color}44`,
                  backgroundColor: `${level.color}18`,
                }}
              >
                {level.label}
              </span>
            </div>
            <div className="text-lg font-bold text-white">
              <AnimatedNumber value={value} />
            </div>
            <div className="text-[11px] text-slate-400 leading-tight">{label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
