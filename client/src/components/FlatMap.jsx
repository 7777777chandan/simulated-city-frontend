import { getLevelInfo } from "../utils/levels";

/** Shown when the browser cannot run WebGL: the same four districts, drawn flat. */
export function FlatMap({ districts, selectedId, viewMode, onSelect }) {
  const metric = viewMode === "model" ? "traffic" : viewMode;
  return (
    <div className="flatmap">
      <p>This browser can’t show the 3D city, so here is a flat map.</p>
      <div>
        {districts.map((d) => (
          <button key={d.id} type="button" data-level={getLevelInfo(d[metric]).key} data-off={!d.powerOn || undefined} aria-pressed={selectedId === d.id} onClick={() => onSelect(d.id)}>
            <span className="plate plate-static">{d.name}</span>
            <span>
              {metric[0].toUpperCase() + metric.slice(1)} {d[metric]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
