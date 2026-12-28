import { X } from "lucide-react";
import { useDialog } from "../hooks/useMotion";
import { formatTime } from "../utils/levels";

export function AlertDrawer({ history, onClose, onFocus, onClear }) {
  const ref = useDialog(onClose);
  return (
    <div className="scrim scrim-side" onClick={onClose}>
      <div className="dialog drawer" role="dialog" aria-modal="true" aria-label="Alert history" ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <header className="panel-head">
          <h2>Alert history</h2>
          {history.length > 0 && (
            <button type="button" className="button" onClick={onClear}>
              Clear
            </button>
          )}
          <button type="button" className="tool" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        {history.length === 0 ? (
          <p className="empty">No alerts since you opened this page. Traffic jams and power outages will be listed here.</p>
        ) : (
          <ul>
            {history.map((a) => (
              <li key={a.uid} data-event={a.level}>
                <button
                  type="button"
                  onClick={() => {
                    onFocus(a.districtId);
                    onClose();
                  }}
                >
                  <strong>{a.title}</strong>
                  <time>{formatTime(a.timestamp)}</time>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
