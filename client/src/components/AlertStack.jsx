import { getActionLabel, getEventInfo } from "../utils/levels";
import { EventIcon, EventTimer } from "./EventTimer";

const SHOWN = 2;

/** Live events, longest running first, each with the one button that clears it. */
export function AlertStack({ districts, pendingActions, disabled, onAction, onFocus, onShowAll }) {
  const active = districts.filter((d) => d.activeEvent).sort((a, b) => a.activeEvent.startedAt - b.activeEvent.startedAt);
  return (
    <div className="alerts" role="status" aria-label="Active events">
      {active.slice(0, SHOWN).map((d) => {
        const { type, startedAt, id } = d.activeEvent;
        const info = getEventInfo(type);
        return (
          <div key={id} className="alert" data-event={info.level}>
            <span className="alert-sign">
              <span>
                <EventIcon type={type} size={18} />
              </span>
            </span>
            <button type="button" className="alert-body" onClick={() => onFocus(d.id)}>
              <strong>
                {info.label} in {d.name}
              </strong>
              <span>
                Active for <EventTimer startedAt={startedAt} />
              </span>
            </button>
            {info.action && (
              <button type="button" className="alert-fix" disabled={disabled || Boolean(pendingActions[d.id])} onClick={() => onAction(d.id, info.action)}>
                {getActionLabel(info.action, d.powerOn)}
              </button>
            )}
          </div>
        );
      })}
      {active.length > SHOWN && (
        <button type="button" className="alerts-more" onClick={onShowAll}>
          {active.length - SHOWN} more active
        </button>
      )}
    </div>
  );
}
