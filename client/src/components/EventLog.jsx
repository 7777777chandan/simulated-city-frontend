import { ChevronDown, ChevronUp, Download, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { exportEventsToCsv } from "../utils/advisor";
import { extractDistrictIdFromText, formatTime } from "../utils/levels";

const TYPE_STYLES = {
  ACTION: {
    label: "Action",
    className: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
  },
  EVENT: {
    label: "Event",
    className: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  },
  RESOLVED: {
    label: "Resolved",
    className: "bg-[#ECFDF5] text-[#166534] border-[#BBF7D0]",
  },
};

export function EventLog({
  events = [],
  onFocusDistrict,
  collapsed = false,
  onToggleCollapse,
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [districtFilter, setDistrictFilter] = useState("ALL");

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (typeFilter !== "ALL" && ev.type !== typeFilter) return false;
      if (districtFilter !== "ALL") {
        const id = extractDistrictIdFromText(ev.message);
        if (id !== districtFilter) return false;
      }
      if (q && !ev.message.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [events, query, typeFilter, districtFilter]);

  return (
    <section aria-label="City event log" className="panel p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-[#0F172A]">Event log</h2>
          <span className="text-xs font-semibold tabular-nums text-[#475569]">
            {filteredEvents.length} of {events.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => exportEventsToCsv(filteredEvents)}
            disabled={filteredEvents.length === 0}
            title="Export filtered events as CSV"
            className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#CBD5E1] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              aria-expanded={!collapsed}
              onClick={onToggleCollapse}
              className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] border border-[#CBD5E1] cursor-pointer"
            >
              {collapsed ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Expand</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Search + Type + District Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <label className="sm:col-span-6 relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#475569] absolute left-2.5 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search event log..."
                aria-label="Search event log"
                className="control-radius w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#0F172A] placeholder:text-[#64748B]"
              />
            </label>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter log by event type"
              className="sm:col-span-3 control-radius px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#0F172A] cursor-pointer"
            >
              <option value="ALL">All types</option>
              <option value="ACTION">Action</option>
              <option value="EVENT">Event</option>
              <option value="RESOLVED">Resolved</option>
            </select>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              aria-label="Filter log by district"
              className="sm:col-span-3 control-radius px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#0F172A] cursor-pointer"
            >
              <option value="ALL">All districts</option>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
              <option value="industrial">Industrial</option>
              <option value="green">Green Zone</option>
            </select>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#475569] space-y-1">
              <p className="font-semibold text-[#334155]">
                {events.length === 0 ? "No events recorded yet" : "No matching log entries"}
              </p>
              <p>
                {events.length === 0
                  ? "Trigger a district action or wait for city simulation events."
                  : "Try clearing the search query or changing the filters."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] max-h-60 overflow-y-auto pr-1">
              {filteredEvents.map((ev) => {
                const style = TYPE_STYLES[ev.type] || TYPE_STYLES.ACTION;
                const districtId = extractDistrictIdFromText(ev.message);
                return (
                  <li key={ev._key || `${ev.id}-${ev.timestamp}`} className="py-2">
                    {districtId ? (
                      <button
                        type="button"
                        onClick={() => onFocusDistrict?.(districtId)}
                        className="w-full text-left flex flex-wrap items-center justify-between gap-2 hover:bg-[#F8FAFC] active:bg-[#EFF6FF] rounded p-1 -m-1 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`control-radius text-xs font-semibold px-2 py-0.5 border shrink-0 ${style.className}`}
                          >
                            {style.label}
                          </span>
                          <span className="text-xs text-[#0F172A] truncate">{ev.message}</span>
                        </div>
                        <time className="text-xs tabular-nums text-[#475569] shrink-0">
                          {formatTime(ev.timestamp)}
                        </time>
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-1 -m-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`control-radius text-xs font-semibold px-2 py-0.5 border shrink-0 ${style.className}`}
                          >
                            {style.label}
                          </span>
                          <span className="text-xs text-[#0F172A] truncate">{ev.message}</span>
                        </div>
                        <time className="text-xs tabular-nums text-[#475569] shrink-0">
                          {formatTime(ev.timestamp)}
                        </time>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
