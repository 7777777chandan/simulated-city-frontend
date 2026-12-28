import { X } from "lucide-react";
import { useEffect } from "react";

const SHORTCUTS = [
  { keys: "1 – 4", desc: "Select Residential, Commercial, Industrial, or Green Zone" },
  { keys: "B", desc: "Add bus in the currently selected district" },
  { keys: "T", desc: "Plant trees in the currently selected district" },
  { keys: "P", desc: "Toggle power on/off in the currently selected district" },
  { keys: "Ctrl + K", desc: "Open command search" },
  { keys: "R", desc: "Reset 3D camera to whole city" },
  { keys: "Esc", desc: "Return to whole city and close panels" },
];

export function HelpGuideModal({ open, onClose }) {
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
      aria-label="CityPulse guide and keyboard shortcuts"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0F172A]/40"
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-lg p-5 space-y-4 shadow-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">CityPulse quick guide</h2>
            <p className="text-xs text-[#475569]">Monitor and manage the simulated city</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help guide"
            className="control-radius p-1.5 border border-[#CBD5E1] text-[#334155] hover:bg-[#EFF6FF] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-2 text-xs text-[#334155] list-decimal pl-4">
          <li>
            <strong className="text-[#0F172A]">Watch the city grid:</strong> Green (0–39), amber (40–69), and red (70–100) show traffic, power, and pollution levels.
          </li>
          <li>
            <strong className="text-[#0F172A]">Inspect a district:</strong> Click any 3D district, selector chip, or alert to fly the camera in and see Advisor tips.
          </li>
          <li>
            <strong className="text-[#0F172A]">Respond to events:</strong> Use <strong>Add bus</strong> to clear traffic jams, <strong>Plant trees</strong> (requires power) to cut pollution, and <strong>Power on</strong> to clear power outages.
          </li>
        </ol>

        <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
          <h3 className="text-xs font-semibold text-[#0F172A]">Keyboard shortcuts</h3>
          <dl className="divide-y divide-[#E2E8F0] text-xs">
            {SHORTCUTS.map((s) => (
              <div key={s.keys} className="py-1.5 flex items-center justify-between gap-3">
                <dt className="font-semibold text-[#1D4ED8] shrink-0">{s.keys}</dt>
                <dd className="text-[#334155] text-right">{s.desc}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="control-radius px-4 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
