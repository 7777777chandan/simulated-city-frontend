import { PlugZap } from "lucide-react";
import { getDistrictAdvice } from "../utils/advisor";
import { ACTIONS, getEventInfo } from "../utils/levels";
import { ActionButton } from "./ActionButton";
import { EventIcon, EventTimer } from "./EventTimer";
import { Meter } from "./Meter";

export function DistrictCard({ district, highlight, isSelected, disabled, pending, onAction, onSelect, onHover }) {
  const { id, name, powerOn, activeEvent } = district;
  const event = activeEvent && getEventInfo(activeEvent.type);
  const advice = getDistrictAdvice(district);
  const suggested = advice.priority === "urgent" || advice.priority === "recommended" ? advice.action : null;

  return (
    <article
      aria-label={`${name} district`}
      className="card"
      data-off={!powerOn || undefined}
      data-event={event?.level}
      data-selected={isSelected || undefined}
      data-highlight={highlight || undefined}
      onPointerEnter={() => onHover?.(id)}
      onPointerLeave={() => onHover?.(null)}
    >
      <header className="card-head">
        <button type="button" className="plate" aria-pressed={isSelected} onClick={() => onSelect(isSelected ? null : id)} title={`Look closer at ${name}`}>
          {name}
        </button>
        {event ? (
          <span className="card-event">
            <EventIcon type={activeEvent.type} size={15} />
            {event.label} <EventTimer startedAt={activeEvent.startedAt} />
          </span>
        ) : (
          !powerOn && (
            <span className="card-off">
              <PlugZap size={15} aria-hidden="true" /> Power is off
            </span>
          )
        )}
      </header>

      <div className="card-meters">
        <Meter metric="traffic" value={district.traffic} />
        <Meter metric="power" value={district.power} />
        <Meter metric="pollution" value={district.pollution} />
      </div>

      <div className="card-actions">
        {ACTIONS.map((a) => (
          <ActionButton key={a} action={a} district={district} pending={pending} disabled={disabled} suggested={suggested === a} onAction={onAction} />
        ))}
      </div>
    </article>
  );
}
