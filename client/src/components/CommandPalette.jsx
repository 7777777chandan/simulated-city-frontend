import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

function CommandPaletteInner({
  onClose,
  districts = [],
  onSelectDistrict,
  onAction,
  onSetViewMode,
  actionsDisabled = false,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const commands = useMemo(() => {
    const list = [
      { id: "view-whole", label: "Camera: Whole city", run: () => onSelectDistrict(null) },
      { id: "view-model", label: "View: Model", run: () => onSetViewMode("model") },
      { id: "view-traffic", label: "View: Traffic shading", run: () => onSetViewMode("traffic") },
      { id: "view-power", label: "View: Power shading", run: () => onSetViewMode("power") },
      { id: "view-pollution", label: "View: Pollution shading", run: () => onSetViewMode("pollution") },
    ];

    for (const d of districts) {
      list.push({
        id: `jump-${d.id}`,
        label: `Focus district: ${d.name}`,
        run: () => onSelectDistrict(d.id),
      });
      list.push({
        id: `bus-${d.id}`,
        label: `Action: Add bus in ${d.name}`,
        disabled: actionsDisabled,
        run: () => onAction(d.id, "add_bus"),
      });
      list.push({
        id: `trees-${d.id}`,
        label: `Action: Plant trees in ${d.name}`,
        disabled: actionsDisabled || !d.powerOn,
        run: () => onAction(d.id, "plant_trees"),
      });
      list.push({
        id: `power-${d.id}`,
        label: `Action: ${d.powerOn ? "Power off" : "Power on"} in ${d.name}`,
        disabled: actionsDisabled,
        run: () => onAction(d.id, "toggle_power"),
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => c.label.toLowerCase().includes(q));
  }, [districts, query, onSelectDistrict, onAction, onSetViewMode, actionsDisabled]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command search"
      className="fixed inset-0 z-30 flex items-start justify-center pt-16 p-4 bg-[#0F172A]/40"
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-md p-4 space-y-3 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
          <Search className="w-4 h-4 text-[#475569] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to district, switch view, or run action..."
            aria-label="Command search input"
            className="flex-1 text-sm text-[#0F172A] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command search"
            className="control-radius p-1 text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {commands.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#475569]">
            No matching districts or actions for "{query}".
          </div>
        ) : (
          <ul className="max-h-64 overflow-y-auto divide-y divide-[#E2E8F0]">
            {commands.map((cmd) => (
              <li key={cmd.id}>
                <button
                  type="button"
                  disabled={cmd.disabled}
                  onClick={() => {
                    cmd.run();
                    onClose();
                  }}
                  className="w-full text-left px-2.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:text-[#94A3B8] disabled:cursor-not-allowed cursor-pointer"
                >
                  {cmd.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function CommandPalette({ open, ...props }) {
  if (!open) return null;
  return <CommandPaletteInner {...props} />;
}
