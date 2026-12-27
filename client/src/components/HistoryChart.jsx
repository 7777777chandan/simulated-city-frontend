import {
  CartesianGrid,
  Line,
  LineChart,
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
    <section aria-label="Happiness and pollution history chart" className="panel p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            Happiness and pollution over time
          </h2>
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
