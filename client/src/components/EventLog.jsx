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

export function EventLog({ events, onFocusDistrict }) {
  return (
    <section
      aria-label="City event log"
      className="panel p-5 flex flex-col gap-3 h-full max-h-[340px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Event log</h2>
          <p className="text-xs text-[#475569]">Newest first, click entry to focus district</p>
        </div>
        <span className="text-xs font-semibold tabular-nums text-[#334155]">
          {events.length} entries
        </span>
      </div>

      {events.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-center text-xs text-[#475569]">
          No events recorded yet.
        </div>
      ) : (
        <ul className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] overflow-y-auto pr-1 flex-1">
          {events.map((ev) => {
            const style = TYPE_STYLES[ev.type] || TYPE_STYLES.ACTION;
            const districtId = extractDistrictIdFromText(ev.message);
            return (
              <li key={ev._key || `${ev.id}-${ev.timestamp}`} className="py-2">
                {districtId ? (
                  <button
                    type="button"
                    onClick={() => onFocusDistrict?.(districtId)}
                    className="w-full text-left space-y-1 hover:bg-[#F8FAFC] active:bg-[#EFF6FF] rounded p-1 -m-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`control-radius text-xs font-semibold px-2 py-0.5 border ${style.className}`}
                      >
                        {style.label}
                      </span>
                      <time className="text-xs tabular-nums text-[#475569]">
                        {formatTime(ev.timestamp)}
                      </time>
                    </div>
                    <p className="text-xs text-[#0F172A] leading-relaxed">{ev.message}</p>
                  </button>
                ) : (
                  <div className="space-y-1 p-1 -m-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`control-radius text-xs font-semibold px-2 py-0.5 border ${style.className}`}
                      >
                        {style.label}
                      </span>
                      <time className="text-xs tabular-nums text-[#475569]">
                        {formatTime(ev.timestamp)}
                      </time>
                    </div>
                    <p className="text-xs text-[#0F172A] leading-relaxed">{ev.message}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
