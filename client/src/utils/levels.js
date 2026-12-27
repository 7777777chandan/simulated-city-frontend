/**
 * Level color mapping:
 * 0–39: Low (#34D399)
 * 40–69: Medium (#FBBF24)
 * 70–100: High (#F87171)
 */
export function getLevelInfo(value) {
  const n = Math.round(Number(value) || 0);
  if (n <= 39) {
    return {
      label: "Low",
      color: "#34D399",
      textClass: "text-emerald-400",
      bgClass: "bg-emerald-400",
      badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }
  if (n <= 69) {
    return {
      label: "Medium",
      color: "#FBBF24",
      textClass: "text-amber-400",
      bgClass: "bg-amber-400",
      badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    };
  }
  return {
    label: "High",
    color: "#F87171",
    textClass: "text-rose-400",
    bgClass: "bg-rose-400",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
}

/**
 * Happiness is inverted: high happiness is good (green), low is bad (red).
 */
export function getHappinessInfo(score) {
  const n = Math.round(Number(score) || 0);
  if (n >= 70) {
    return { label: "Thriving", color: "#34D399", textClass: "text-emerald-400" };
  }
  if (n >= 40) {
    return { label: "Steady", color: "#FBBF24", textClass: "text-amber-400" };
  }
  return { label: "Strained", color: "#F87171", textClass: "text-rose-400" };
}

export function formatDuration(startedAt, now = Date.now()) {
  const diffSec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
