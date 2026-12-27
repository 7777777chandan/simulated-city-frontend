/**
 * Rule-based Advisor derived strictly from server/index.js rules.
 * Never triggers actions automatically; suggests the next helpful step with a plain reason.
 */
export function getDistrictAdvice(district) {
  if (!district) return null;

  if (district.activeEvent?.type === "POWER_OUTAGE" || !district.powerOn) {
    return {
      action: "toggle_power",
      label: "Power on",
      priority: "urgent",
      reason: !district.activeEvent
        ? "Power is off (costing 10 happiness points and blocking Plant trees)."
        : "Power outage active (turning power on clears the outage and restores +15 happiness points).",
    };
  }

  if (district.activeEvent?.type === "TRAFFIC_JAM") {
    return {
      action: "add_bus",
      label: "Add bus",
      priority: "urgent",
      reason: "Traffic jam active (Add bus cuts traffic by 20 and clears the jam).",
    };
  }

  if (district.traffic >= 70 && district.traffic >= district.pollution) {
    return {
      action: "add_bus",
      label: "Add bus",
      priority: "recommended",
      reason: `High traffic (${district.traffic}) lowers happiness; Add bus cuts traffic by 20.`,
    };
  }

  if (district.pollution >= 70) {
    return {
      action: "plant_trees",
      label: "Plant trees",
      priority: "recommended",
      reason: `High pollution (${district.pollution}) lowers happiness; Plant trees cuts pollution by 15.`,
    };
  }

  if (district.traffic >= 55) {
    return {
      action: "add_bus",
      label: "Add bus",
      priority: "optional",
      reason: `Traffic is ${district.traffic}; Add bus helps keep the city moving.`,
    };
  }

  if (district.pollution >= 50) {
    return {
      action: "plant_trees",
      label: "Plant trees",
      priority: "optional",
      reason: `Pollution is ${district.pollution}; Plant trees lowers it by 15.`,
    };
  }

  return {
    action: null,
    label: "Steady",
    priority: "ok",
    reason: "Traffic, power, and pollution are within comfortable levels.",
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
    return { text: "All 4 districts steady", tone: "good" };
  }

  const names = needingAttention.map((d) => d.name).join(", ");
  return {
    text: `${needingAttention.length} ${
      needingAttention.length === 1 ? "district needs" : "districts need"
    } attention (${names})`,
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
