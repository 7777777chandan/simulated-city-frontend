import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTime, getLevelInfo } from "../utils/levels";

const RANGES = [
  { id: "all", label: "All (100)" },
  { id: "60", label: "Last 60s" },
  { id: "30", label: "Last 30s" },
];

const SERIES_META = [
  { key: "happiness", label: "Happiness", color: "#15803D" },
  { key: "avgPollution", label: "Avg pollution", color: "#B91C1C" },
  { key: "avgTraffic", label: "Avg traffic", color: "#B45309" },
  { key: "avgPower", label: "Avg power", color: "#1D4ED8" },
];

export default function HistoryChart({
  history = [],
  replayIndex = null,
  onSelectReplayIndex,
  onBackToLive,
}) {
  const [range, setRange] = useState("all");
  const [visibleSeries, setVisibleSeries] = useState({
    happiness: true,
    avgPollution: true,
    avgTraffic: false,
    avgPower: false,
  });

  const slicedHistory = useMemo(() => {
    if (range === "all") return history;
    const count = Number(range);
    return history.slice(-count);
  }, [history, range]);

  const chartData = useMemo(
    () =>
      slicedHistory.map((point) => ({
        ...point,
        timeLabel: formatTime(point.timestamp),
      })),
    [slicedHistory]
  );

  const isReplaying = replayIndex !== null && Boolean(history[replayIndex]);
  const activeIndex = isReplaying ? replayIndex : Math.max(0, history.length - 1);
  const replayedPoint = isReplaying ? history[replayIndex] : null;

  const toggleSeries = (key) => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Ensure at least one series stays visible
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  return (
    <section aria-label="Happiness and pollution history chart" className="panel p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-semibold text-[#0F172A]">City history</h2>
          {isReplaying && (
            <span className="control-radius px-2 py-0.5 text-xs font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
              Past
            </span>
          )}
          <p className="text-xs text-[#475569]">
            Showing {chartData.length} readings
          </p>
        </div>

        {/* Time range & Series toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="History time range">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={range === r.id}
                onClick={() => setRange(r.id)}
                className={[
                  "control-radius px-2 py-1 text-xs font-semibold border cursor-pointer",
                  range === r.id
                    ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                    : "bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EFF6FF]",
                ].join(" ")}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Chart series toggles">
            {SERIES_META.map((s) => {
              const on = visibleSeries[s.key];
              return (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleSeries(s.key)}
                  className={[
                    "control-radius inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold border cursor-pointer",
                    on
                      ? "bg-[#F8FAFC] text-[#0F172A] border-[#94A3B8]"
                      : "bg-white text-[#64748B] border-[#E2E8F0]",
                  ].join(" ")}
                >
                  <span className="w-2.5 h-0.5" style={{ backgroundColor: s.color }} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* History Replay Slider */}
      {history.length >= 2 && (
        <div className="border border-[#E2E8F0] bg-[#F8FAFC] control-radius p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="history-replay-slider"
              className="text-xs font-semibold text-[#0F172A]"
            >
              {isReplaying
                ? `Past replay: ${formatTime(replayedPoint.timestamp)} (city averages and happiness only)`
                : "History replay: drag slider to inspect past readings"}
            </label>
            {isReplaying && (
              <button
                type="button"
                onClick={onBackToLive}
                className="control-radius px-2.5 py-1 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
              >
                Back to live
              </button>
            )}
          </div>

          <input
            id="history-replay-slider"
            type="range"
            min={0}
            max={history.length - 1}
            value={activeIndex}
            onChange={(e) => onSelectReplayIndex?.(Number(e.target.value))}
            className="w-full accent-[#1D4ED8] cursor-pointer"
          />

          {replayedPoint && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#334155] tabular-nums">
              <span>
                Happiness: <strong className="text-[#0F172A]">{replayedPoint.happiness}</strong>
              </span>
              <span>
                Avg traffic:{" "}
                <strong style={{ color: getLevelInfo(replayedPoint.avgTraffic).textColor }}>
                  {replayedPoint.avgTraffic} ({getLevelInfo(replayedPoint.avgTraffic).label})
                </strong>
              </span>
              <span>
                Avg power:{" "}
                <strong style={{ color: getLevelInfo(replayedPoint.avgPower).textColor }}>
                  {replayedPoint.avgPower} ({getLevelInfo(replayedPoint.avgPower).label})
                </strong>
              </span>
              <span>
                Avg pollution:{" "}
                <strong style={{ color: getLevelInfo(replayedPoint.avgPollution).textColor }}>
                  {replayedPoint.avgPollution} ({getLevelInfo(replayedPoint.avgPollution).label})
                </strong>
              </span>
            </div>
          )}
        </div>
      )}

      <div className="h-52 w-full">
        {chartData.length < 2 ? (
          <div className="h-full flex flex-col items-center justify-center text-xs text-[#475569] gap-1">
            <p className="font-semibold text-[#334155]">No history points yet</p>
            <p>Readings appear automatically every few seconds while the server runs.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fill: "#475569", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#CBD5E1" }}
                minTickGap={32}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "#475569", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#CBD5E1" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#D0D8E2",
                  borderRadius: "6px",
                  fontSize: "12px",
                  color: "#0F172A",
                }}
              />
              {isReplaying && (
                <ReferenceLine
                  x={formatTime(replayedPoint.timestamp)}
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              )}
              {SERIES_META.map((s) =>
                visibleSeries[s.key] ? (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ) : null
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
