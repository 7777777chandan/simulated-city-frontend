import { Bus, LoaderCircle, Power, TreePine } from "lucide-react";
import { getActionExplanation, getActionLabel } from "../utils/levels";

const ICONS = { add_bus: Bus, plant_trees: TreePine, toggle_power: Power };

/** `suggested` marks the one action that would help most right now. */
export function ActionButton({ action, district, pending, disabled, suggested, onAction, wide = false }) {
  const Icon = pending === action ? LoaderCircle : ICONS[action];
  const blocked = action === "plant_trees" && !district.powerOn;
  const why = getActionExplanation(action, district.powerOn);
  return (
    <button
      type="button"
      className={`action ${suggested ? "action-suggested" : ""} ${wide ? "action-wide" : ""}`}
      disabled={disabled || Boolean(pending) || blocked}
      aria-busy={pending === action}
      title={why}
      onClick={() => onAction(district.id, action)}
    >
      <Icon size={16} aria-hidden="true" className={pending === action ? "spin" : undefined} />
      <span className="action-text">
        <span>{getActionLabel(action, district.powerOn)}</span>
        {wide && <small>{why}</small>}
      </span>
    </button>
  );
}
