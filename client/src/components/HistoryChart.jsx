import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatTime } from "../utils/levels";

const SERIES = [
  { key: "happiness", label: "Happiness", color: "var(--series-1)" },
  { key: "avgTraffic", label: "Traffic", color: "var(--series-2)" },
  { key: "avgPollution", label: "Pollution", color: "var(--series-3)" },
  { key: "avgPower", label: "Power", color: "var(--series-4)" },
];

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <time>{formatTime(label)}</time>
      {payload.map((p) => (
        <div key={p.dataKey}>
          <i style={{ background: p.stroke }} />
          <span>{p.name}</span>
          <b>{p.value}</b>
        </div>
      ))}
    </div>
  );
}

export default function HistoryChart({ history, replayIndex, onReplay }) {
  const [on, setOn] = useState({ happiness: true, avgPollution: true, avgTraffic: false, avgPower: false });
  const [range, setRange] = useState(100);
  const data = useMemo(() => history.slice(-range), [history, range]);
  const past = replayIndex !== null ? history[replayIndex] : null;

  return (
    <section className="panel chart" aria-label="City history">
      <header className="panel-head">
        <h2>City history</h2>
        <select value={range} onChange={(e) => setRange(Number(e.target.value))} aria-label="Time range">
          <option value={100}>Last 100 seconds</option>
          <option value={60}>Last 60 seconds</option>
          <option value={30}>Last 30 seconds</option>
        </select>
      </header>
      <div className="series" role="group" aria-label="Lines shown">
        {SERIES.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={on[s.key]}
            onClick={() => setOn((prev) => (Object.values({ ...prev, [s.key]: !prev[s.key] }).some(Boolean) ? { ...prev, [s.key]: !prev[s.key] } : prev))}
          >
            <i style={{ background: s.color }} /> {s.label}
            <b>{(past || history.at(-1))?.[s.key] ?? ""}</b>
          </button>
        ))}
      </div>
      <div className="chart-plot">
        {data.length < 2 ? (
          <p className="empty">Collecting the first readings.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="timestamp" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={formatTime} tick={{ fill: "var(--ink-2)", fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={70} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: "var(--ink-2)", fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTip />} cursor={{ stroke: "var(--ink-2)", strokeWidth: 1 }} isAnimationActive={false} />
              {past && <ReferenceLine x={past.timestamp} stroke="var(--ink)" strokeWidth={1.5} />}
              {SERIES.filter((s) => on[s.key]).map((s) => (
                <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "var(--panel)", strokeWidth: 2 }} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      {history.length > 1 && (
        <div className="replay">
          <label htmlFor="replay">{past ? `Viewing ${formatTime(past.timestamp)}. Actions are paused.` : "Drag to look back"}</label>
          <input
            id="replay"
            type="range"
            min={0}
            max={history.length - 1}
            value={replayIndex ?? history.length - 1}
            aria-valuetext={past ? formatTime(past.timestamp) : "Live"}
            onChange={(e) => {
              const i = Number(e.target.value);
              onReplay(i >= history.length - 1 ? null : i);
            }}
          />
          <button type="button" className="button" disabled={!past} onClick={() => onReplay(null)}>
            Back to live
          </button>
        </div>
      )}
    </section>
  );
}
