import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Bus, Sparkles, Trees, ZapOff } from "lucide-react";
import { getLevelInfo } from "../utils/levels";

const DISTRICT_POSITIONS = {
  residential: { cx: 210, cy: 135, label: "Residential" },
  commercial: { cx: 510, cy: 135, label: "Commercial" },
  industrial: { cx: 210, cy: 315, label: "Industrial" },
  green: { cx: 510, cy: 315, label: "Green Zone" },
};

function IsometricPlatform({ cx, cy, accent, powerOn, isHighlighted, isJam, isOutage, prefersReducedMotion }) {
  // Isometric diamond around (cx, cy)
  const w = 138;
  const h = 72;
  const points = `${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`;
  const sideLeft = `${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + 14} ${cx - w},${cy + 14}`;
  const sideRight = `${cx + w},${cy} ${cx},${cy + h} ${cx},${cy + h + 14} ${cx + w},${cy + 14}`;

  return (
    <g>
      <polygon
        points={sideLeft}
        fill={powerOn ? "#0F172A" : "#090D16"}
        stroke="rgba(148,163,184,0.18)"
        strokeWidth="1"
      />
      <polygon
        points={sideRight}
        fill={powerOn ? "#162038" : "#0B101B"}
        stroke="rgba(148,163,184,0.18)"
        strokeWidth="1"
      />
      <motion.polygon
        points={points}
        fill={powerOn ? "#131D36" : "#0B101B"}
        stroke={
          isHighlighted
            ? "#22D3EE"
            : isJam
            ? "#FBBF24"
            : isOutage
            ? "#F87171"
            : accent
        }
        strokeWidth={isHighlighted ? 2.5 : 1.5}
        strokeOpacity={powerOn ? 0.85 : 0.35}
        animate={
          isOutage && !prefersReducedMotion
            ? { opacity: [1, 0.35, 0.85, 0.45] }
            : { opacity: 1 }
        }
        transition={{ duration: 0.9, repeat: 0 }}
      />
    </g>
  );
}

function DistrictArt({ id, cx, cy, power, powerOn, prefersReducedMotion }) {
  const litRatio = powerOn ? Math.max(0.2, power / 100) : 0;
  const windowColor = id === "commercial" ? "#38BDF8" : "#FDE047";

  if (id === "residential") {
    const houses = [
      { x: cx - 44, y: cy - 18 },
      { x: cx + 10, y: cy - 22 },
      { x: cx - 14, y: cy + 8 },
    ];
    return (
      <g>
        {houses.map((h, i) => (
          <g key={i} transform={`translate(${h.x}, ${h.y})`}>
            {/* House body */}
            <polygon points="0,12 18,4 36,12 18,20" fill="#334155" />
            <polygon points="0,12 18,20 18,34 0,26" fill="#1E293B" />
            <polygon points="18,20 36,12 36,26 18,34" fill="#27354F" />
            {/* Roof */}
            <polygon points="-2,12 18,-2 38,12 18,20" fill="#475569" />
            {/* Lit windows */}
            <rect
              x="6"
              y="18"
              width="5"
              height="6"
              rx="1"
              fill={powerOn ? windowColor : "#0F172A"}
              fillOpacity={powerOn ? litRatio : 0.5}
            />
            <rect
              x="23"
              y="17"
              width="5"
              height="6"
              rx="1"
              fill={powerOn && power > 35 ? windowColor : "#0F172A"}
              fillOpacity={powerOn ? litRatio : 0.5}
            />
          </g>
        ))}
      </g>
    );
  }

  if (id === "commercial") {
    const towers = [
      { x: cx - 42, y: cy - 34, h: 42, w: 22 },
      { x: cx - 8, y: cy - 46, h: 56, w: 26 },
      { x: cx + 26, y: cy - 28, h: 36, w: 22 },
    ];
    return (
      <g>
        {towers.map((t, i) => (
          <g key={i} transform={`translate(${t.x}, ${t.y})`}>
            <polygon points={`0,8 ${t.w / 2},0 ${t.w},8 ${t.w / 2},16`} fill="#38BDF8" fillOpacity="0.25" />
            <polygon points={`0,8 ${t.w / 2},16 ${t.w / 2},${t.h} 0,${t.h - 8}`} fill="#1E293B" stroke="#334155" strokeWidth="0.6" />
            <polygon points={`${t.w / 2},16 ${t.w},8 ${t.w},${t.h - 8} ${t.w / 2},${t.h}`} fill="#28354E" stroke="#334155" strokeWidth="0.6" />
            {/* Windows grid */}
            {[0, 1, 2, 3].map((row) => (
              <rect
                key={row}
                x={t.w / 2 + 3}
                y={16 + row * 7}
                width="6"
                height="4"
                rx="0.8"
                fill={powerOn && (row * 20 < power) ? windowColor : "#0F172A"}
                fillOpacity={powerOn ? litRatio : 0.4}
              />
            ))}
          </g>
        ))}
      </g>
    );
  }

  if (id === "industrial") {
    return (
      <g transform={`translate(${cx - 46}, ${cy - 26})`}>
        {/* Factory hall */}
        <polygon points="0,24 38,8 76,24 38,40" fill="#334155" />
        <polygon points="0,24 38,40 38,58 0,42" fill="#1E293B" />
        <polygon points="38,40 76,24 76,42 38,58" fill="#273449" />
        {/* Smokestacks */}
        <rect x="16" y="-8" width="9" height="28" rx="2" fill="#475569" />
        <rect x="34" y="-14" width="9" height="34" rx="2" fill="#475569" />
        {/* Subtle smoke */}
        {!prefersReducedMotion && powerOn && (
          <motion.circle
            cx="38"
            cy="-20"
            r="6"
            fill="#94A3B8"
            animate={{ cy: [-20, -34], opacity: [0.45, 0], r: [5, 11] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        {/* Factory lights */}
        <rect x="46" y="34" width="10" height="6" rx="1" fill={powerOn ? "#FBBF24" : "#0F172A"} fillOpacity={powerOn ? litRatio : 0.4} />
        <rect x="60" y="29" width="8" height="6" rx="1" fill={powerOn ? "#FBBF24" : "#0F172A"} fillOpacity={powerOn ? litRatio : 0.4} />
      </g>
    );
  }

  // Green Zone
  const trees = [
    { x: cx - 36, y: cy - 6 },
    { x: cx - 10, y: cy - 22 },
    { x: cx + 26, y: cy - 10 },
    { x: cx + 4, y: cy + 12 },
  ];
  return (
    <g>
      {/* Glowing pond */}
      <ellipse
        cx={cx + 22}
        cy={cy + 8}
        rx="24"
        ry="12"
        fill="#0EA5E9"
        fillOpacity={powerOn ? 0.35 : 0.15}
        stroke="#38BDF8"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {trees.map((t, i) => (
        <g key={i} transform={`translate(${t.x}, ${t.y})`}>
          <rect x="-2" y="4" width="4" height="10" fill="#78350F" />
          <circle cx="0" cy="0" r="11" fill="#10B981" fillOpacity={powerOn ? 0.85 : 0.45} />
          <circle cx="-3" cy="-3" r="6" fill="#34D399" fillOpacity={powerOn ? 0.65 : 0.3} />
        </g>
      ))}
    </g>
  );
}

export function CityMap({
  districts = [],
  highlightedActions = {},
  selectedDistrictId,
  onSelectDistrict,
}) {
  const prefersReducedMotion = useReducedMotion();

  const avgTraffic =
    districts.length > 0
      ? Math.round(districts.reduce((s, d) => s + d.traffic, 0) / districts.length)
      : 30;
  const anyJam = districts.some((d) => d.activeEvent?.type === "TRAFFIC_JAM");

  // Number of moving cars scales with traffic
  const carCount = anyJam ? 5 : Math.max(1, Math.min(4, Math.ceil(avgTraffic / 25)));
  const carDuration = anyJam ? 9 : Math.max(3.5, 8 - avgTraffic / 20);

  return (
    <section
      aria-label="Interactive isometric city map"
      className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Live City Grid
          </h2>
          <p className="text-xs text-slate-400">
            Click any district to inspect details • Lights, cars & haze reflect live telemetry
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Low (0–39)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Med (40–69)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-400" /> High (70+)
          </span>
        </div>
      </div>

      <div className="relative rounded-xl bg-[#060A17]/90 border border-slate-800/80 overflow-hidden">
        <svg
          viewBox="0 0 720 440"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Isometric night map of Residential, Commercial, Industrial, and Green Zone districts"
        >
          <defs>
            <radialGradient id="gridGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#060A17" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="720" height="440" fill="url(#gridGlow)" />

          {/* Connecting night roads */}
          <g stroke="#1E293B" strokeWidth="14" strokeLinecap="round" fill="none">
            <line x1="210" y1="135" x2="510" y2="135" />
            <line x1="210" y1="315" x2="510" y2="315" />
            <line x1="210" y1="135" x2="210" y2="315" />
            <line x1="510" y1="135" x2="510" y2="315" />
          </g>
          <g stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1.5" strokeDasharray="6 6" fill="none">
            <line x1="210" y1="135" x2="510" y2="135" />
            <line x1="210" y1="315" x2="510" y2="315" />
            <line x1="210" y1="135" x2="210" y2="315" />
            <line x1="510" y1="135" x2="510" y2="315" />
          </g>

          {/* Moving traffic cars along the loop */}
          {!prefersReducedMotion &&
            Array.from({ length: carCount }).map((_, idx) => {
              const delay = (idx * carDuration) / carCount;
              return (
                <motion.circle
                  key={idx}
                  r="4"
                  fill={anyJam ? "#FBBF24" : "#38BDF8"}
                  initial={{ cx: 210, cy: 135 }}
                  animate={{
                    cx: [210, 510, 510, 210, 210],
                    cy: [135, 135, 315, 315, 135],
                  }}
                  transition={{
                    duration: carDuration,
                    repeat: Infinity,
                    ease: "linear",
                    delay,
                  }}
                />
              );
            })}

          {/* 4 Districts */}
          {districts.map((d) => {
            const pos = DISTRICT_POSITIONS[d.id];
            if (!pos) return null;

            const trafficLevel = getLevelInfo(d.traffic);
            const pollutionLevel = getLevelInfo(d.pollution);
            const isJam = d.activeEvent?.type === "TRAFFIC_JAM";
            const isOutage = d.activeEvent?.type === "POWER_OUTAGE";
            const actionType = highlightedActions[d.id];
            const isHighlighted = Boolean(actionType);
            const isSelected = selectedDistrictId === d.id;
            const hazeOpacity = Math.min(0.5, 0.04 + (d.pollution / 100) * 0.42);

            return (
              <g
                key={d.id}
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${d.name} district`}
                onClick={() => onSelectDistrict(d.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectDistrict(d.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
                style={{
                  filter: !d.powerOn ? "grayscale(0.85) brightness(0.6)" : "none",
                }}
              >
                <IsometricPlatform
                  cx={pos.cx}
                  cy={pos.cy}
                  accent={isSelected ? "#22D3EE" : trafficLevel.color}
                  powerOn={d.powerOn}
                  isHighlighted={isHighlighted}
                  isJam={isJam}
                  isOutage={isOutage}
                  prefersReducedMotion={prefersReducedMotion}
                />

                <DistrictArt
                  id={d.id}
                  cx={pos.cx}
                  cy={pos.cy}
                  power={d.power}
                  powerOn={d.powerOn}
                  prefersReducedMotion={prefersReducedMotion}
                />

                {/* Pollution haze scaled by pollution */}
                <ellipse
                  cx={pos.cx}
                  cy={pos.cy - 6}
                  rx="85"
                  ry="42"
                  fill={pollutionLevel.color}
                  fillOpacity={hazeOpacity}
                  pointerEvents="none"
                />

                {/* Queued cars & amber beacon for Traffic Jam */}
                {isJam && (
                  <g transform={`translate(${pos.cx - 88}, ${pos.cy + 14})`}>
                    <rect x="0" y="0" width="12" height="6" rx="2" fill="#FBBF24" />
                    <rect x="15" y="0" width="12" height="6" rx="2" fill="#F59E0B" />
                    <rect x="30" y="0" width="12" height="6" rx="2" fill="#FBBF24" />
                    {!prefersReducedMotion && (
                      <motion.circle
                        cx="21"
                        cy="-10"
                        r="6"
                        fill="#FBBF24"
                        animate={{ opacity: [0.35, 1, 0.35] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                      />
                    )}
                  </g>
                )}

                {/* District name & status pill */}
                <g transform={`translate(${pos.cx}, ${pos.cy + 62})`}>
                  <rect
                    x="-62"
                    y="-12"
                    width="124"
                    height="24"
                    rx="12"
                    fill="#0B1124"
                    fillOpacity="0.92"
                    stroke={isSelected ? "#22D3EE" : "rgba(148,163,184,0.28)"}
                  />
                  <text
                    textAnchor="middle"
                    y="4"
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {d.name}
                    {!d.powerOn ? " • Off" : ""}
                  </text>
                </g>

                {/* Active event badge or Power Off badge */}
                {!d.powerOn && (
                  <g transform={`translate(${pos.cx + 58}, ${pos.cy - 44})`}>
                    <rect x="-34" y="-10" width="68" height="20" rx="10" fill="#1E293B" stroke="#64748B" />
                    <text textAnchor="middle" y="4" fill="#CBD5E1" fontSize="10" fontWeight="600">
                      Power off
                    </text>
                  </g>
                )}

                {d.activeEvent && (
                  <g transform={`translate(${pos.cx - 64}, ${pos.cy - 44})`}>
                    <rect
                      x="-12"
                      y="-12"
                      width="24"
                      height="24"
                      rx="12"
                      fill={isJam ? "#FBBF24" : "#F87171"}
                    />
                    <text textAnchor="middle" y="4" fill="#070B1A" fontSize="12" fontWeight="800">
                      !
                    </text>
                  </g>
                )}

                {/* 1.5s Action feedback overlay */}
                {isHighlighted && (
                  <motion.g
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: -10 }}
                    transition={{ duration: 0.35 }}
                    transform={`translate(${pos.cx}, ${pos.cy - 56})`}
                  >
                    <rect x="-44" y="-12" width="88" height="24" rx="12" fill="#0E7490" stroke="#22D3EE" />
                    <text textAnchor="middle" y="4" fill="#ECFEFF" fontSize="10" fontWeight="700">
                      {actionType === "add_bus"
                        ? "🚌 Bus Added"
                        : actionType === "plant_trees"
                        ? "🌳 Trees +15"
                        : "⚡ Grid Updated"}
                    </text>
                  </motion.g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Subtle legend for active cues */}
        <div className="px-3.5 py-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Bus className="w-3.5 h-3.5 text-cyan-400" /> Cars scale with traffic
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Windows scale with power
            </span>
            <span className="inline-flex items-center gap-1">
              <Trees className="w-3.5 h-3.5 text-emerald-400" /> Haze scales with pollution
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5" /> Jam / Outage
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <ZapOff className="w-3.5 h-3.5" /> Power off
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
