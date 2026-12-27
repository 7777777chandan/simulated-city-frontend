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

/**
 * Identifies a district id from an event log message or alert text.
 */
export function extractDistrictIdFromText(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  if (lower.includes("residential")) return "residential";
  if (lower.includes("commercial")) return "commercial";
  if (lower.includes("industrial")) return "industrial";
  if (lower.includes("green zone") || lower.includes("green")) return "green";
  return null;
}

/**
 * Exact action descriptions derived strictly from server/index.js (lines 146–181).
 */
export function getActionExplanation(action, powerOn) {
  switch (action) {
    case "add_bus":
      return "Add bus: Traffic −20 (wears off over time). Clears an active traffic jam.";
    case "plant_trees":
      return powerOn
        ? "Plant trees: Pollution −15 (wears off over time). Requires power."
        : "Plant trees: Not allowed when power is off (server returns 400).";
    case "toggle_power":
      return powerOn
        ? "Power off: Sets power to 0; pollution drifts toward half its base level."
        : "Power on: Restores power (climbs back over time) and clears an active power outage.";
    default:
      return "";
  }
}
