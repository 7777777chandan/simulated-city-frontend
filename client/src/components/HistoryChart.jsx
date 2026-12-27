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

export function HistoryChart({
  history = [],
  replayIndex = null,
  onSelectReplayIndex,
  onBackToLive,
}) {
  const chartData = history.map((point) => ({
    ...point,
    timeLabel: formatTime(point.timestamp),
  }));

  const isReplaying = replayIndex !== null && history[replayIndex];
  const activeIndex = isReplaying ? replayIndex : Math.max(0, history.length - 1);
  const replayedPoint = isReplaying ? history[replayIndex] : null;

  return (
    <section aria-label="Happiness and pollution history chart" className="panel p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Happiness and pollution over time
          </h2>
          {isReplaying && (
            <span className="control-radius px-2 py-0.5 text-xs font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
              Past
            </span>
          )}
          <p className="text-xs text-[#475569]">
            Last {chartData.length} readings
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#166534]">
            <span className="w-3 h-0.5 bg-[#15803D]" />
            Happiness
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#991B1B]">
            <span className="w-3 h-0.5 bg-[#B91C1C]" />
            Avg pollution
          </span>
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
            onChange={(e) => {
              const next = Number(e.target.value);
              if (next >= history.length - 1 && !isReplaying) {
                onSelectReplayIndex?.(next);
              } else {
                onSelectReplayIndex?.(next);
              }
            }}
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
          <div className="h-full flex items-center justify-center text-xs text-[#475569]">
            Collecting history readings...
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
                  x={chartData[replayIndex]?.timeLabel}
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              )}
              <Line
                type="monotone"
                dataKey="happiness"
                name="Happiness"
                stroke="#15803D"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="avgPollution"
                name="Avg pollution"
                stroke="#B91C1C"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
