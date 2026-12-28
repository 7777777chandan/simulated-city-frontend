import { Car, CloudFog, Zap } from "lucide-react";
import { useTween } from "../hooks/useMotion";
import { getLevelInfo } from "../utils/levels";

const METRICS = {
  traffic: { label: "Traffic", icon: Car },
  power: { label: "Power", icon: Zap },
  pollution: { label: "Pollution", icon: CloudFog },
};

/** One reading on a 0–100 scale, with notches where the level changes at 40 and 70. */
export function Meter({ metric, value }) {
  const { label, icon: Icon } = METRICS[metric];
  const shown = useTween(value);
  // The word follows the number on screen, so the two never disagree mid-count.
  const level = getLevelInfo(shown);
  return (
    <div className="meter" data-level={level.key}>
      <Icon className="meter-icon" size={15} aria-hidden="true" />
      <span className="meter-name">{label}</span>
      <span
        className="meter-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}, ${getLevelInfo(value).label}`}
      >
        <span className="meter-fill" style={{ transform: `scaleX(${Math.max(0.012, value / 100)})` }} />
      </span>
      <span className="meter-value">{shown}</span>
      <span className="meter-level">{level.label}</span>
    </div>
  );
}
