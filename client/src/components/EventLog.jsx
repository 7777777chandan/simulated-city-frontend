import { Check, Download, TriangleAlert, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { exportEventsToCsv } from "../utils/advisor";
import { extractDistrictIdFromText, formatTime } from "../utils/levels";

const TYPES = {
  EVENT: { label: "Event", icon: TriangleAlert },
  ACTION: { label: "Action", icon: Wrench },
  RESOLVED: { label: "Resolved", icon: Check },
};

export function EventLog({ events, districts, onFocus }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("ALL");
  const [district, setDistrict] = useState("ALL");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter(
      (e) =>
        (type === "ALL" || e.type === type) &&
        (district === "ALL" || extractDistrictIdFromText(e.message) === district) &&
        (!q || e.message.toLowerCase().includes(q))
    );
  }, [events, query, type, district]);

  return (
    <section className="panel log" aria-label="Event log">
      <header className="panel-head">
        <h2>Event log</h2>
        <button type="button" className="button" disabled={!shown.length} onClick={() => exportEventsToCsv(shown)}>
          <Download size={15} aria-hidden="true" /> Export CSV
        </button>
      </header>
      <div className="log-filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the log" aria-label="Search the log" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
          <option value="ALL">All types</option>
          {Object.entries(TYPES).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label}
            </option>
          ))}
        </select>
        <select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label="District">
          <option value="ALL">All districts</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="empty">{events.length === 0 ? "Nothing has happened yet. Actions and city events will appear here." : "No entries match these filters."}</p>
      ) : (
        <ol className="log-list" tabIndex={0} aria-label="Entries, newest first">
          {shown.map((e) => {
            const t = TYPES[e.type] || TYPES.ACTION;
            const Icon = t.icon;
            const id = extractDistrictIdFromText(e.message);
            return (
              <li key={e._key} data-type={e.type}>
                <span className="log-type">
                  <Icon size={14} aria-hidden="true" /> {t.label}
                </span>
                {id ? (
                  <button type="button" onClick={() => onFocus(id)}>
                    {e.message}
                  </button>
                ) : (
                  <span>{e.message}</span>
                )}
                <time dateTime={new Date(e.timestamp).toISOString()}>{formatTime(e.timestamp)}</time>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
