import { getLevelInfo } from "../utils/levels";

const DISTRICT_POSITIONS = {
  residential: { cx: 210, cy: 130 },
  commercial: { cx: 510, cy: 130 },
  industrial: { cx: 210, cy: 300 },
  green: { cx: 510, cy: 300 },
};

function ScaleModelPlatform({ cx, cy, accent, powerOn, isHighlighted, isSelected }) {
  const w = 136;
  const h = 70;
  const points = `${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`;
  const sideLeft = `${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + 14} ${cx - w},${cy + 14}`;
  const sideRight = `${cx + w},${cy} ${cx},${cy + h} ${cx},${cy + h + 14} ${cx + w},${cy + 14}`;

  return (
    <g>
      <polygon
        points={sideLeft}
        fill={powerOn ? "#CBD5E1" : "#94A3B8"}
        stroke="#64748B"
        strokeWidth="1"
      />
      <polygon
        points={sideRight}
        fill={powerOn ? "#E2E8F0" : "#CBD5E1"}
        stroke="#64748B"
        strokeWidth="1"
      />
      <polygon
        points={points}
        fill={powerOn ? "#FFFFFF" : "#CBD5E1"}
        stroke={isHighlighted || isSelected ? "#1D4ED8" : accent}
        strokeWidth={isHighlighted || isSelected ? 2.5 : 1.5}
      />
    </g>
  );
}

function DistrictModel({ id, cx, cy, power, powerOn }) {
  const litRatio = powerOn ? Math.max(0.25, power / 100) : 0;
  const windowFill = id === "commercial" ? "#1D4ED8" : "#B45309";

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
            <polygon points="0,12 18,4 36,12 18,20" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
            <polygon points="0,12 18,20 18,34 0,26" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
            <polygon points="18,20 36,12 36,26 18,34" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
            <polygon points="-2,12 18,-2 38,12 18,20" fill="#94A3B8" stroke="#475569" strokeWidth="0.8" />
            <rect
              x="6"
              y="18"
              width="5"
              height="6"
              rx="1"
              fill={powerOn ? windowFill : "#94A3B8"}
              fillOpacity={powerOn ? litRatio : 0.6}
            />
            <rect
              x="23"
              y="17"
              width="5"
              height="6"
              rx="1"
              fill={powerOn && power > 35 ? windowFill : "#94A3B8"}
              fillOpacity={powerOn ? litRatio : 0.6}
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
            <polygon points={`0,8 ${t.w / 2},0 ${t.w},8 ${t.w / 2},16`} fill="#CBD5E1" stroke="#64748B" strokeWidth="0.8" />
            <polygon points={`0,8 ${t.w / 2},16 ${t.w / 2},${t.h} 0,${t.h - 8}`} fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
            <polygon points={`${t.w / 2},16 ${t.w},8 ${t.w},${t.h - 8} ${t.w / 2},${t.h}`} fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
            {[0, 1, 2, 3].map((row) => (
              <rect
                key={row}
                x={t.w / 2 + 3}
                y={16 + row * 7}
                width="6"
                height="4"
                rx="0.5"
                fill={powerOn && row * 20 < power ? windowFill : "#94A3B8"}
                fillOpacity={powerOn ? litRatio : 0.5}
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
        <polygon points="0,24 38,8 76,24 38,40" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.8" />
        <polygon points="0,24 38,40 38,58 0,42" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
        <polygon points="38,40 76,24 76,42 38,58" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
        <rect x="16" y="-8" width="9" height="28" rx="1" fill="#94A3B8" stroke="#475569" strokeWidth="0.8" />
        <rect x="34" y="-14" width="9" height="34" rx="1" fill="#94A3B8" stroke="#475569" strokeWidth="0.8" />
        <rect x="46" y="34" width="10" height="6" rx="1" fill={powerOn ? "#B45309" : "#94A3B8"} fillOpacity={powerOn ? litRatio : 0.5} />
        <rect x="60" y="29" width="8" height="6" rx="1" fill={powerOn ? "#B45309" : "#94A3B8"} fillOpacity={powerOn ? litRatio : 0.5} />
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
      <ellipse
        cx={cx + 22}
        cy={cy + 8}
        rx="24"
        ry="12"
        fill="#BAE6FD"
        stroke="#0284C7"
        strokeWidth="1"
      />
      {trees.map((t, i) => (
        <g key={i} transform={`translate(${t.x}, ${t.y})`}>
          <rect x="-2" y="4" width="4" height="10" fill="#78350F" />
          <circle cx="0" cy="0" r="11" fill={powerOn ? "#15803D" : "#64748B"} />
          <circle cx="-3" cy="-3" r="6" fill={powerOn ? "#22C55E" : "#94A3B8"} fillOpacity="0.55" />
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
  viewMode = "model",
}) {
  const avgTraffic =
    districts.length > 0
      ? Math.round(districts.reduce((s, d) => s + d.traffic, 0) / districts.length)
      : 30;
  const anyJam = districts.some((d) => d.activeEvent?.type === "TRAFFIC_JAM");
  const carCount = anyJam ? 5 : Math.max(1, Math.min(4, Math.ceil(avgTraffic / 25)));

  // Static vehicle positions along the scale-model road loop
  const carSpots = [
    { x: 310, y: 130 },
    { x: 510, y: 215 },
    { x: 410, y: 300 },
    { x: 210, y: 215 },
    { x: 360, y: 130 },
  ].slice(0, carCount);

  return (
    <section aria-label="City scale model map" className="panel p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">City scale model</h2>
          <p className="text-xs text-[#475569]">Select any district block to inspect details</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#334155]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#15803D]" /> Low (0–39)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#B45309]" /> Medium (40–69)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#B91C1C]" /> High (70–100)
          </span>
        </div>
      </div>

      <div className="control-radius bg-[#E2E8F0] border border-[#CBD5E1] overflow-hidden">
        <svg
          viewBox="0 0 720 420"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Daylight architectural scale model of Residential, Commercial, Industrial, and Green Zone districts"
        >
          {/* Matte table roads connecting the 4 blocks */}
          <g stroke="#94A3B8" strokeWidth="14" strokeLinecap="round" fill="none">
            <line x1="210" y1="130" x2="510" y2="130" />
            <line x1="210" y1="300" x2="510" y2="300" />
            <line x1="210" y1="130" x2="210" y2="300" />
            <line x1="510" y1="130" x2="510" y2="300" />
          </g>
          <g stroke="#F8FAFC" strokeWidth="1.5" strokeDasharray="6 6" fill="none">
            <line x1="210" y1="130" x2="510" y2="130" />
            <line x1="210" y1="300" x2="510" y2="300" />
            <line x1="210" y1="130" x2="210" y2="300" />
            <line x1="510" y1="130" x2="510" y2="300" />
          </g>

          {/* Traffic vehicles on roads */}
          {carSpots.map((spot, idx) => (
            <rect
              key={idx}
              x={spot.x - 5}
              y={spot.y - 3}
              width="10"
              height="6"
              rx="1.5"
              fill={anyJam ? "#B45309" : "#1D4ED8"}
              stroke="#FFFFFF"
              strokeWidth="0.8"
            />
          ))}

          {/* 4 Districts */}
          {districts.map((d) => {
            const pos = DISTRICT_POSITIONS[d.id];
            if (!pos) return null;

            const viewMetric =
              viewMode === "traffic"
                ? d.traffic
                : viewMode === "power"
                ? d.power
                : viewMode === "pollution"
                ? d.pollution
                : d.traffic;
            const trafficLevel = getLevelInfo(viewMetric);
            const pollutionLevel = getLevelInfo(d.pollution);
            const isJam = d.activeEvent?.type === "TRAFFIC_JAM";
            const actionType = highlightedActions[d.id];
            const isHighlighted = Boolean(actionType);
            const isSelected = selectedDistrictId === d.id;
            const hazeOpacity = d.pollution > 39 ? Math.min(0.24, ((d.pollution - 30) / 100) * 0.3) : 0;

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
              >
                <ScaleModelPlatform
                  cx={pos.cx}
                  cy={pos.cy}
                  accent={trafficLevel.barColor}
                  powerOn={d.powerOn}
                  isHighlighted={isHighlighted}
                  isSelected={isSelected}
                />

                <DistrictModel
                  id={d.id}
                  cx={pos.cx}
                  cy={pos.cy}
                  power={d.power}
                  powerOn={d.powerOn}
                />

                {/* Pollution haze tint */}
                {hazeOpacity > 0 && (
                  <ellipse
                    cx={pos.cx}
                    cy={pos.cy - 6}
                    rx="84"
                    ry="40"
                    fill={pollutionLevel.barColor}
                    fillOpacity={hazeOpacity}
                    pointerEvents="none"
                  />
                )}

                {/* District label */}
                <g transform={`translate(${pos.cx}, ${pos.cy + 60})`}>
                  <rect
                    x="-62"
                    y="-11"
                    width="124"
                    height="22"
                    rx="4"
                    fill="#FFFFFF"
                    stroke={isSelected ? "#1D4ED8" : "#94A3B8"}
                    strokeWidth={isSelected ? 1.5 : 1}
                  />
                  <text textAnchor="middle" y="4" fill="#0F172A" fontSize="11" fontWeight="600">
                    {d.name}
                  </text>
                </g>

                {/* Power off tag */}
                {!d.powerOn && (
                  <g transform={`translate(${pos.cx + 62}, ${pos.cy - 44})`}>
                    <rect x="-34" y="-10" width="68" height="20" rx="4" fill="#E2E8F0" stroke="#64748B" />
                    <text textAnchor="middle" y="4" fill="#0F172A" fontSize="10" fontWeight="600">
                      Power off
                    </text>
                  </g>
                )}

                {/* Active event marker */}
                {d.activeEvent && (
                  <g transform={`translate(${pos.cx - 64}, ${pos.cy - 44})`}>
                    <rect
                      x="-26"
                      y="-10"
                      width="52"
                      height="20"
                      rx="4"
                      fill={isJam ? "#FFFBEB" : "#FEF2F2"}
                      stroke={isJam ? "#B45309" : "#B91C1C"}
                    />
                    <text
                      textAnchor="middle"
                      y="4"
                      fill={isJam ? "#92400E" : "#991B1B"}
                      fontSize="10"
                      fontWeight="600"
                    >
                      {isJam ? "Jam" : "Outage"}
                    </text>
                  </g>
                )}

                {/* 1.5s Action feedback */}
                {isHighlighted && (
                  <g transform={`translate(${pos.cx}, ${pos.cy - 54})`}>
                    <rect x="-46" y="-11" width="92" height="22" rx="4" fill="#1D4ED8" />
                    <text textAnchor="middle" y="4" fill="#FFFFFF" fontSize="10" fontWeight="600">
                      {actionType === "add_bus"
                        ? "Bus added"
                        : actionType === "plant_trees"
                        ? "Trees planted"
                        : "Power updated"}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
