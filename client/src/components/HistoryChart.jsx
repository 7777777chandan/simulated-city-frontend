import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTime } from "../utils/levels";

export function HistoryChart({ history = [] }) {
  const chartData = history.map((point) => ({
    ...point,
    timeLabel: formatTime(point.timestamp),
  }));

  return (
    <section
      aria-label="Happiness and pollution history chart"
      className="glass-panel rounded-2xl p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Happiness &amp; Pollution Trend
          </h2>
          <p className="text-xs text-slate-400">
            Last {chartData.length} simulation readings
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Happiness
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            Avg Pollution
          </span>
        </div>
      </div>

      <div className="h-52 w-full">
        {chartData.length < 2 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            Collecting history points...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="happinessGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34D399" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pollutionGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F87171" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#F87171" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fill: "#94A3B8", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "#94A3B8", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(15, 23, 42, 0.95)",
                  borderColor: "rgba(148, 163, 184, 0.25)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#F8FAFC",
                }}
              />
              <Area
                type="monotone"
                dataKey="happiness"
                name="Happiness"
                stroke="#34D399"
                strokeWidth={2}
                fill="url(#happinessGrad)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="avgPollution"
                name="Avg Pollution"
                stroke="#F87171"
                strokeWidth={2}
                fill="url(#pollutionGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
