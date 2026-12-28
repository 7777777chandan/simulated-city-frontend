import { useTween } from "../hooks/useMotion";
import { formatTime, getHappinessInfo } from "../utils/levels";
import { Meter } from "./Meter";

function Trend({ history }) {
  if (history.length < 2) return <div className="trend" />;
  const values = history.map((h) => h.happiness);
  const lo = Math.max(0, Math.min(...values) - 4);
  const hi = Math.min(100, Math.max(...values) + 4);
  const at = (v, i) => [(i / (values.length - 1)) * 200, 34 - ((v - lo) / (hi - lo)) * 30];
  const line = values.map((v, i) => at(v, i).map((n) => n.toFixed(1)).join(",")).join(" L");
  return (
    <svg className="trend" viewBox="0 0 204 38" role="img" aria-label={`Happiness over the last ${history.length} seconds, from ${values[0]} to ${values.at(-1)}`}>
      <path d={`M${line}`} />
      <circle cx="200" cy={at(values.at(-1), values.length - 1)[1]} r="3.2" />
    </svg>
  );
}

export function Happiness({ summary, history, past, onBackToLive }) {
  const data = past || summary;
  const shown = useTween(data?.happiness ?? 0);
  if (!data) return null;
  const info = getHappinessInfo(shown);
  return (
    <section className="happiness" aria-label="City summary">
      <div className="happiness-score" data-level={info.level}>
        <strong>{shown}</strong>
        <div>
          <h2>Happiness</h2>
          <p className="happiness-level">{info.label}</p>
        </div>
      </div>
      <Trend history={history} />
      <h3 className="sr-only">City averages</h3>
      <div className="happiness-averages">
        <Meter metric="traffic" value={data.avgTraffic} />
        <Meter metric="power" value={data.avgPower} />
        <Meter metric="pollution" value={data.avgPollution} />
      </div>
      <p className="happiness-note">
        {past ? (
          <>
            Reading from {formatTime(past.timestamp)}.{" "}
            <button type="button" className="link" onClick={onBackToLive}>
              Back to live
            </button>
          </>
        ) : (
          "Average of all four districts"
        )}
      </p>
    </section>
  );
}
