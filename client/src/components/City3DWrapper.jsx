import { Component, Suspense, lazy, useEffect, useRef, useState } from "react";
import { getLevelInfo } from "../utils/levels";
import { CityMap } from "./CityMap";

const LazyCity3DCanvas = lazy(() => import("./City3DCanvas"));

const VIEW_MODES = [
  { id: "model", label: "Model" },
  { id: "traffic", label: "Traffic" },
  { id: "power", label: "Power" },
  { id: "pollution", label: "Pollution" },
];

function checkWebGLSupport() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function City3DWrapper({
  districts = [],
  highlightedActions = {},
  selectedDistrictId,
  onSelectDistrict,
  actionCue,
  isReplaying = false,
}) {
  const [webglReady] = useState(() => checkWebGLSupport());
  const [resetSignal, setResetSignal] = useState(0);
  const [viewMode, setViewMode] = useState("model");
  const [isEvening, setIsEvening] = useState(false);
  const [detailMode, setDetailMode] = useState("auto");
  const [autoLowTriggered, setAutoLowTriggered] = useState(false);
  const [hoveredDistrictId, setHoveredDistrictId] = useState(null);
  const labelRefs = useRef({});

  const effectiveDetail =
    detailMode === "low" || (detailMode === "auto" && autoLowTriggered) ? "low" : "high";

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && selectedDistrictId) {
        onSelectDistrict(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedDistrictId, onSelectDistrict]);

  const fallbackMap = (
    <CityMap
      districts={districts}
      highlightedActions={highlightedActions}
      selectedDistrictId={selectedDistrictId}
      onSelectDistrict={onSelectDistrict}
      viewMode={viewMode}
    />
  );

  if (!webglReady) {
    return fallbackMap;
  }

  return (
    <section aria-label="3D city scale model" className="panel p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">City scale model</h2>
          <p className="text-xs text-[#475569]">
            Hover or tap a district for values, drag to rotate, scroll or pinch to zoom
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedDistrictId && (
            <button
              type="button"
              onClick={() => onSelectDistrict(null)}
              className="control-radius px-3 py-1.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white cursor-pointer"
            >
              Whole city
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onSelectDistrict(null);
              setResetSignal((n) => n + 1);
            }}
            className="control-radius px-3 py-1.5 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
          >
            Reset view
          </button>
          <button
            type="button"
            aria-pressed={isEvening}
            onClick={() => setIsEvening((v) => !v)}
            className={[
              "control-radius px-2.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer",
              isEvening
                ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                : "bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]",
            ].join(" ")}
          >
            Evening view
          </button>
          <button
            type="button"
            onClick={() => setDetailMode(effectiveDetail === "high" ? "low" : "high")}
            className="control-radius px-2.5 py-1.5 text-xs font-semibold bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] cursor-pointer"
          >
            Detail: {effectiveDetail === "high" ? "High" : "Low"}
          </button>
        </div>
      </div>

      {/* View mode shading buttons + legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E2E8F0] py-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="District shading view"
        >
          <span className="text-xs font-semibold text-[#334155] mr-1">View:</span>
          {VIEW_MODES.map((m) => {
            const active = viewMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setViewMode(m.id)}
                className={[
                  "control-radius px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer",
                  active
                    ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                    : "bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]",
                ].join(" ")}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div
          className="flex flex-wrap items-center gap-3 text-xs text-[#334155]"
          aria-label="Level shading legend"
        >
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

      <div className="control-radius relative h-[380px] sm:h-[480px] lg:h-[520px] bg-[#E3EAF2] border border-[#CBD5E1] overflow-hidden">
        <WebGLErrorBoundary fallback={fallbackMap}>
          <Suspense
            fallback={
              <div className="h-full w-full flex items-center justify-center text-sm text-[#475569]">
                Loading 3D city model...
              </div>
            }
          >
            <LazyCity3DCanvas
              districts={districts}
              selectedDistrictId={selectedDistrictId}
              onSelectDistrict={onSelectDistrict}
              onHoverDistrict={setHoveredDistrictId}
              labelRefs={labelRefs}
              actionCue={actionCue}
              resetSignal={resetSignal}
              viewMode={viewMode}
              isEvening={isEvening}
              detailMode={detailMode}
              effectiveDetail={effectiveDetail}
              onAutoLow={() => setAutoLowTriggered(true)}
            />
          </Suspense>
        </WebGLErrorBoundary>

        {/* Projected 3D District Labels + Hover/Tap Values (clamped inside canvas, zero extreme z-index) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {districts.map((d) => {
            const metricValue =
              viewMode === "traffic"
                ? d.traffic
                : viewMode === "power"
                ? d.power
                : viewMode === "pollution"
                ? d.pollution
                : Math.max(d.traffic, d.pollution);
            const level = getLevelInfo(metricValue);
            const isJam = d.activeEvent?.type === "TRAFFIC_JAM";
            const isOutage = d.activeEvent?.type === "POWER_OUTAGE";
            const showDetails = hoveredDistrictId === d.id || selectedDistrictId === d.id;

            return (
              <div
                key={d.id}
                ref={(el) => {
                  if (el) labelRefs.current[d.id] = el;
                  else delete labelRefs.current[d.id];
                }}
                style={{ opacity: 0, position: "absolute", top: 0, left: 0 }}
                className="flex flex-col items-center gap-1 select-none"
              >
                <div className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 bg-white/95 border border-[#CBD5E1] rounded text-[10px] sm:text-xs font-semibold text-[#0F172A] shadow-sm whitespace-nowrap">
                  <span
                    className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: level.barColor }}
                  />
                  <span>{d.name}</span>
                  <span className="text-[10px] sm:text-[11px]" style={{ color: level.textColor }}>
                    {level.label}
                  </span>
                  {!d.powerOn && <span className="text-[#475569]">(Off)</span>}
                </div>

                {showDetails && (
                  <div className="px-2.5 py-1.5 bg-white border border-[#94A3B8] rounded shadow-md text-[11px] text-[#0F172A] space-y-0.5 min-w-[140px]">
                    <div className="flex justify-between gap-3">
                      <span className="text-[#475569]">Traffic</span>
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: getLevelInfo(d.traffic).textColor }}
                      >
                        {d.traffic}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#475569]">Power</span>
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: getLevelInfo(d.power).textColor }}
                      >
                        {d.power}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#475569]">Pollution</span>
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: getLevelInfo(d.pollution).textColor }}
                      >
                        {d.pollution}
                      </span>
                    </div>
                    {isReplaying && (
                      <div className="text-[10px] text-[#475569] border-t border-[#E2E8F0] pt-0.5">
                        Live district snapshot
                      </div>
                    )}
                  </div>
                )}

                {isJam && (
                  <span className="px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] rounded whitespace-nowrap">
                    Traffic jam
                  </span>
                )}
                {isOutage && (
                  <span className="px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] rounded whitespace-nowrap">
                    Power outage
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
