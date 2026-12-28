/**
 * Rule-based Advisor derived strictly from server/index.js rules.
 * Never triggers actions automatically; suggests the next helpful step with a plain reason.
 */
export function getDistrictAdvice(district) {
  if (!district) return null;

  const suggest = (action, label, priority, reason) => ({ action, label, priority, reason });
  const { traffic, pollution, powerOn, activeEvent } = district;

  if (!powerOn) {
    return suggest(
      "toggle_power",
      "Power on",
      "urgent",
      activeEvent?.type === "POWER_OUTAGE"
        ? "The outage is costing 15 happiness. Turn the power back on."
        : "Being without power costs 10 happiness and blocks tree planting."
    );
  }
  if (activeEvent?.type === "TRAFFIC_JAM") {
    return suggest("add_bus", "Add bus", "urgent", "A bus clears the jam and cuts traffic by 20.");
  }
  if (traffic >= 70 && traffic >= pollution) {
    return suggest("add_bus", "Add bus", "recommended", `Traffic is high at ${traffic}. A bus cuts it by 20.`);
  }
  if (pollution >= 70) {
    return suggest("plant_trees", "Plant trees", "recommended", `Pollution is high at ${pollution}. Trees cut it by 15.`);
  }
  if (traffic >= 55) {
    return suggest("add_bus", "Add bus", "optional", `Traffic is ${traffic}. A bus would ease it.`);
  }
  if (pollution >= 50) {
    return suggest("plant_trees", "Plant trees", "optional", `Pollution is ${pollution}. Trees would ease it.`);
  }

  return {
    action: null,
    label: "Steady",
    priority: "ok",
    reason: "Nothing needs doing here.",
  };
}

/**
 * Plain-English city status line built strictly from real district telemetry.
 */
export function getCityStatusLine(districts = []) {
  if (!districts || districts.length === 0) {
    return { text: "Waiting for district readings", tone: "neutral" };
  }

  const needingAttention = districts.filter(
    (d) =>
      !d.powerOn ||
      Boolean(d.activeEvent) ||
      d.traffic >= 70 ||
      d.pollution >= 70
  );

  if (needingAttention.length === 0) {
    return { text: "All districts steady", tone: "good" };
  }

  return {
    text: `${needingAttention.length} ${
      needingAttention.length === 1 ? "district needs" : "districts need"
    } attention`,
    tone: needingAttention.some((d) => !d.powerOn || d.activeEvent) ? "high" : "medium",
  };
}

/**
 * Exports filtered event log entries as a downloadable CSV file.
 */
export function exportEventsToCsv(events = []) {
  const header = "id,timestamp,time,type,message\n";
  const rows = events
    .map((ev) => {
      const iso = new Date(ev.timestamp).toISOString();
      const msg = `"${String(ev.message || "").replace(/"/g, '""')}"`;
      return `${ev.id},${ev.timestamp},${iso},${ev.type},${msg}`;
    })
    .join("\n");

  const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `citypulse-events-${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Optional gentle chime via Web Audio API (off by default, zero audio files needed).
 */
let audioCtx = null;
export function playGentleChime(kind = "success") {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    const now = audioCtx.currentTime;
    osc.frequency.setValueAtTime(kind === "alert" ? 440 : 587.33, now);
    if (kind === "success") {
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
    }
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    // Ignore audio restrictions
  }
}
