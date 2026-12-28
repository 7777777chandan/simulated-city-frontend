import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef } from "react";
import { getDistrictAdvice } from "../utils/advisor";
import { ACTIONS, extractDistrictIdFromText, formatTime } from "../utils/levels";
import { ActionButton } from "./ActionButton";

const ROWS = [
  ["traffic", "Traffic"],
  ["power", "Power"],
  ["pollution", "Pollution"],
];

/** Recent readings on the full 0–100 scale, with the 40 and 70 thresholds drawn in. */
function Spark({ series, metric }) {
  if (!series || series.length < 2) return <svg className="spark" viewBox="0 0 150 44" aria-hidden="true" />;
  const pts = series.map((p, i) => `${((i / (series.length - 1)) * 146 + 1).toFixed(1)},${(42 - p[metric] * 0.4).toFixed(1)}`);
  return (
    <svg className="spark" viewBox="0 0 150 44" aria-hidden="true">
      <line x1="0" x2="150" y1="26" y2="26" />
      <line x1="0" x2="150" y1="14" y2="14" />
      <path d={`M${pts.join(" L")}`} />
      <circle cx={pts.at(-1).split(",")[0]} cy={pts.at(-1).split(",")[1]} r="2.6" />
    </svg>
  );
}

export function Inspector({ district, districts, stats, events, pending, disabled, onAction, onSelect }) {
  const startX = useRef(null);
  const advice = getDistrictAdvice(district);
  const recent = events.filter((e) => extractDistrictIdFromText(e.message) === district.id).slice(0, 4);
  const step = (dir) => {
    const i = districts.findIndex((d) => d.id === district.id);
    onSelect(districts[(i + dir + districts.length) % districts.length].id);
  };

  return (
    <aside
      className="inspector"
      aria-label={`${district.name} details`}
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (startX.current ?? 0);
        if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
      }}
    >
      <header>
        <h2 className="plate plate-static">{district.name}</h2>
        <button type="button" className="tool" onClick={() => step(-1)} aria-label="Previous district">
          <ChevronLeft size={18} />
        </button>
        <button type="button" className="tool" onClick={() => step(1)} aria-label="Next district">
          <ChevronRight size={18} />
        </button>
        <button type="button" className="tool" onClick={() => onSelect(null)} aria-label="Back to the whole city">
          <X size={18} />
        </button>
      </header>

      <table className="readings">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Metric</span>
            </th>
            <th scope="col">Last minute</th>
            <th scope="col">Now</th>
            <th scope="col">Range</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              <td>
                <Spark series={stats?.series} metric={key} />
              </td>
              <td className="num">{district[key]}</td>
              <td className="num soft">
                {stats?.min[key] ?? district[key]}–{stats?.max[key] ?? district[key]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="advice" data-priority={advice.priority}>
        {advice.reason}
      </p>

      <div className="inspector-actions">
        {ACTIONS.map((a) => (
          <ActionButton key={a} wide action={a} district={district} pending={pending} disabled={disabled} suggested={advice.action === a} onAction={onAction} />
        ))}
      </div>

      {recent.length > 0 && (
        <>
          <h3>Recently</h3>
          <ul className="recent">
            {recent.map((e) => (
              <li key={e._key}>
                <span>{e.message}</span>
                <time>{formatTime(e.timestamp)}</time>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
