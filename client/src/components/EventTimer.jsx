import { TriangleAlert, ZapOff } from "lucide-react";
import { useNow } from "../hooks/useMotion";
import { formatDuration } from "../utils/levels";

export function EventTimer({ startedAt }) {
  const now = useNow(true);
  return <span className="timer">{formatDuration(startedAt, now)}</span>;
}

export function EventIcon({ type, size = 16 }) {
  const Icon = type === "POWER_OUTAGE" ? ZapOff : TriangleAlert;
  return <Icon size={size} aria-hidden="true" />;
}
