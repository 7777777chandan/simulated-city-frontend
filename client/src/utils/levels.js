/**
 * Level colour mapping (daylight palette, dark readable text on white):
 * 0–39: Low (green)
 * 40–69: Medium (amber)
 * 70–100: High (red)
 */
export function getLevelInfo(value) {
  const n = Math.round(Number(value) || 0);
  if (n <= 39) {
    return {
      label: "Low",
      barColor: "#15803D",
      textColor: "#166534",
      bgColor: "#ECFDF5",
      borderColor: "#BBF7D0",
    };
  }
  if (n <= 69) {
    return {
      label: "Medium",
      barColor: "#B45309",
      textColor: "#92400E",
      bgColor: "#FFFBEB",
      borderColor: "#FDE68A",
    };
  }
  return {
    label: "High",
    barColor: "#B91C1C",
    textColor: "#991B1B",
    bgColor: "#FEF2F2",
    borderColor: "#FECACA",
  };
}

/**
 * Happiness is inverted: 70+ is good (green), 40–69 is medium (amber), 0–39 is strained (red).
 */
export function getHappinessInfo(score) {
  const n = Math.round(Number(score) || 0);
  if (n >= 70) {
    return {
      label: "Good",
      color: "#15803D",
      textColor: "#166534",
    };
  }
  if (n >= 40) {
    return {
      label: "Moderate",
      color: "#B45309",
      textColor: "#92400E",
    };
  }
  return {
    label: "Strained",
    color: "#B91C1C",
    textColor: "#991B1B",
  };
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
