import { useMemo, useState } from "react";
import { useDialog } from "../hooks/useMotion";
import { ACTIONS, getActionLabel } from "../utils/levels";

export function CommandPalette({ districts, onClose, onSelect, onAction, onViewMode, actionsDisabled }) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const ref = useDialog(onClose);

  const commands = useMemo(() => {
    const list = [{ id: "city", label: "Show the whole city", run: () => onSelect(null) }];
    for (const d of districts) list.push({ id: `go-${d.id}`, label: `Go to ${d.name}`, run: () => onSelect(d.id) });
    for (const d of districts) {
      for (const a of ACTIONS) {
        list.push({
          id: `${a}-${d.id}`,
          label: `${getActionLabel(a, d.powerOn)} in ${d.name}`,
          disabled: actionsDisabled || (a === "plant_trees" && !d.powerOn),
          run: () => onAction(d.id, a),
        });
      }
    }
    for (const [mode, label] of [["model", "the city"], ["traffic", "traffic levels"], ["power", "power levels"], ["pollution", "pollution levels"]]) {
      list.push({ id: `view-${mode}`, label: `Map shows ${label}`, run: () => onViewMode(mode) });
    }
    const words = query.trim().toLowerCase().split(/\s+/);
    return list.filter((c) => words.every((w) => c.label.toLowerCase().includes(w)));
  }, [districts, query, onSelect, onAction, onViewMode, actionsDisabled]);

  const at = Math.min(cursor, Math.max(0, commands.length - 1));
  const run = (c) => {
    if (!c || c.disabled) return;
    c.run();
    onClose();
  };

  return (
    <div className="scrim scrim-top" onClick={onClose}>
      <div className="dialog palette" role="dialog" aria-modal="true" aria-label="Commands" ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <input
          data-autofocus
          type="search"
          value={query}
          placeholder="Go to a district or run an action"
          aria-label="Search commands"
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const next = at + (e.key === "ArrowDown" ? 1 : -1);
              setCursor((next + commands.length) % Math.max(1, commands.length));
            } else if (e.key === "Enter") run(commands[at]);
          }}
        />
        {commands.length === 0 ? (
          <p className="empty">No command matches “{query}”.</p>
        ) : (
          <ul>
            {commands.map((c, i) => (
              <li key={c.id}>
                <button type="button" disabled={c.disabled} data-active={i === at || undefined} ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined} onPointerMove={() => setCursor(i)} onClick={() => run(c)}>
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
