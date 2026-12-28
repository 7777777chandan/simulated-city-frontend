/**
 * Level bands from the brief: 0–39 low (green), 40–69 medium (yellow), 70–100 high (red).
 * `key` drives CSS through data-level; `color` is for the 3D scene, which cannot read CSS.
 */
const LEVELS = {
  low: { key: "low", label: "Low", color: "#2fae66" },
  medium: { key: "medium", label: "Medium", color: "#f2c230" },
  high: { key: "high", label: "High", color: "#e5483a" },
};

export function getLevelInfo(value) {
  const n = Math.round(Number(value) || 0);
  if (n <= 39) return LEVELS.low;
  if (n <= 69) return LEVELS.medium;
  return LEVELS.high;
}

/** Happiness runs the other way: a high score is good. `level` is the colour band to use. */
export function getHappinessInfo(score) {
  const n = Math.round(Number(score) || 0);
  if (n >= 70) return { label: "Good", level: "low" };
  if (n >= 40) return { label: "Moderate", level: "medium" };
  return { label: "Strained", level: "high" };
}

export const EVENT_INFO = {
  TRAFFIC_JAM: { label: "Traffic jam", action: "add_bus", fix: "Add a bus to clear it", level: "medium" },
  POWER_OUTAGE: { label: "Power outage", action: "toggle_power", fix: "Turn the power on to clear it", level: "high" },
};

export function getEventInfo(type) {
  return EVENT_INFO[type] || { label: "Event", action: null, fix: "", level: "medium" };
}

export function formatDuration(startedAt, now = Date.now()) {
  const total = Math.max(0, Math.floor((now - startedAt) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Finds which district a log message is about. */
export function extractDistrictIdFromText(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  if (lower.includes("residential")) return "residential";
  if (lower.includes("commercial")) return "commercial";
  if (lower.includes("industrial")) return "industrial";
  if (lower.includes("green")) return "green";
  return null;
}

export function getActionLabel(action, powerOn) {
  if (action === "add_bus") return "Add bus";
  if (action === "plant_trees") return "Plant trees";
  return powerOn ? "Power off" : "Power on";
}

/** What an action does, matching the rules in server/index.js. */
export function getActionExplanation(action, powerOn) {
  switch (action) {
    case "add_bus":
      return "Traffic −20, fading over time. Clears a traffic jam.";
    case "plant_trees":
      return powerOn
        ? "Pollution −15, fading over time."
        : "Needs power. Turn the power on first.";
    case "toggle_power":
      return powerOn
        ? "Cuts power to 0 and costs 10 happiness. Pollution slowly falls."
        : "Restores power and clears a power outage.";
    default:
      return "";
  }
}

export const ACTIONS = ["add_bus", "plant_trees", "toggle_power"];
