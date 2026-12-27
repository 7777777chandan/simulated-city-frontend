import { X } from "lucide-react";
import { useEffect } from "react";
import { formatTime } from "../utils/levels";

export function NotificationDrawer({
  open,
  onClose,
  alertsHistory = [],
  onFocusDistrict,
  onClearHistory,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Past alert notifications"
      className="fixed inset-0 z-30 flex justify-end bg-[#0F172A]/35"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white border-l border-[#D0D8E2] h-full p-5 flex flex-col gap-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Alert notifications</h2>
            <p className="text-xs text-[#475569]">Past and active alerts this session</p>
          </div>
          <div className="flex items-center gap-2">
            {alertsHistory.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="control-radius p-1.5 border border-[#CBD5E1] text-[#334155] hover:bg-[#EFF6FF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {alertsHistory.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-[#475569] gap-1">
            <p className="font-semibold text-[#334155]">No alert history yet</p>
            <p>Traffic jams and power outages will appear here as they happen.</p>
          </div>
        ) : (
          <ul className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
            {alertsHistory.map((item) => (
              <li key={item.uid} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="font-semibold"
                    style={{
                      color:
                        item.status === "resolved"
                          ? "#166534"
                          : item.type === "TRAFFIC_JAM"
                          ? "#92400E"
                          : "#991B1B",
                    }}
                  >
                    {item.title}
                  </span>
                  <time className="tabular-nums text-[#475569]">{formatTime(item.timestamp)}</time>
                </div>
                <p className="text-xs text-[#334155]">{item.description}</p>
                {item.districtId && (
                  <button
                    type="button"
                    onClick={() => {
                      onFocusDistrict?.(item.districtId);
                      onClose();
                    }}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Focus {item.districtName}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
