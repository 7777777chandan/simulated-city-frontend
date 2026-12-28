import { Camera, Maximize2, Minimize2, Play, Square } from "lucide-react";
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { getLevelInfo } from "../utils/levels";
import { CityMap } from "./CityMap";

const LazyCity3DCanvas = lazy(() => import("./City3DCanvas"));

const VIEW_MODES = [
  { id: "model", label: "Model" },
  { id: "traffic", label: "Traffic" },
  { id: "power", label: "Power" },
  { id: "pollution", label: "Pollution" },
];

const MINI_QUADRANTS = [
  { id: "residential", short: "Res", x: 10, y: 10 },
  { id: "commercial", short: "Com", x: 52, y: 10 },
  { id: "industrial", short: "Ind", x: 10, y: 50 },
  { id: "green", short: "Grn", x: 52, y: 50 },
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
  viewMode = "model",
  onViewModeChange,
  isEvening = false,
  detailMode = "auto",
  onDetailModeChange,
  isPresentation = false,
  onTogglePresentation,
  resetSignal = 0,
  onResetView,
}) {
  const [webglReady] = useState(() => checkWebGLSupport());
  const [autoFallbackTier, setAutoFallbackTier] = useState(null);
  const [devStats, setDevStats] = useState(null);
  const [hoveredDistrictId, setHoveredDistrictId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const labelRefs = useRef({});
  const canvasDomRef = useRef(null);
  const sectionRef = useRef(null);

  const showDevStats =
    import.meta.env.DEV ||
    (typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("devStats") === "1");

  const effectiveDetail =
    detailMode === "high" || detailMode === "medium" || detailMode === "low"
      ? detailMode
      : autoFallbackTier || "high";

  const qualityLabel =
    effectiveDetail === "high" ? "High" : effectiveDetail === "medium" ? "Medium" : "Low";

  const handleCycleQuality = useCallback(() => {
    setAutoFallbackTier(null);
    const next =
      effectiveDetail === "high" ? "medium" : effectiveDetail === "medium" ? "low" : "high";
    onDetailModeChange?.(next);
  }, [effectiveDetail, onDetailModeChange]);

  const getLabelEl = useCallback((id) => labelRefs.current[id], []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleSavePhoto = useCallback(() => {
    const canvas = canvasDomRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `citypulse-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore screenshot restriction errors
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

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
    <section
      ref={sectionRef}
      aria-label="3D city scale model"
      className={[
        "panel p-3 sm:p-4 flex flex-col gap-2.5",
        isFullscreen ? "bg-[#EEF2F6] p-4 h-screen" : "",
      ].join(" ")}
    >
      {/* Top toolbar (hidden in presentation mode except Exit button) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-semibold text-[#0F172A]">
            City scale model
          </h2>
          {!isPresentation && (
            <p className="hidden sm:block text-xs text-[#475569]">
              Hover or tap a district for values, drag to rotate, scroll or pinch to zoom
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {selectedDistrictId && !isPresentation && (
            <button
              type="button"
              onClick={() => onSelectDistrict(null)}
              title="Zoom back to whole city (Esc)"
              className="control-radius min-h-[36px] sm:min-h-0 px-2.5 py-1.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white cursor-pointer"
            >
              Whole city
            </button>
          )}

          {!isPresentation && (
            <>
              <button
                type="button"
                onClick={onResetView}
                title="Reset camera angle (R)"
                className="control-radius min-h-[36px] sm:min-h-0 px-2.5 py-1.5 text-xs font-semibold bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
              >
                Reset view
              </button>

              <button
                type="button"
                onClick={handleCycleQuality}
                title="Cycle 3D quality mode (High, Medium, Low)"
                className="control-radius min-h-[36px] sm:min-h-0 px-2.5 py-1.5 text-xs font-semibold bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] cursor-pointer"
              >
                Quality: {qualityLabel}
              </button>

              <button
                type="button"
                onClick={handleSavePhoto}
                title="Download PNG screenshot of 3D city"
                aria-label="Save 3D screenshot"
                className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Photo</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                title="Toggle full-screen 3D city view"
                aria-label={isFullscreen ? "Exit full screen" : "Full screen city view"}
                className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            aria-pressed={isPresentation}
            onClick={onTogglePresentation}
            title="Slowly tour the city and hide side controls"
            className={[
              "control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border cursor-pointer",
              isPresentation
                ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                : "bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]",
            ].join(" ")}
          >
            {isPresentation ? (
              <Square className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{isPresentation ? "Exit tour" : "Tour"}</span>
          </button>
        </div>
      </div>

      {/* View mode shading buttons + legend */}
      {!isPresentation && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E2E8F0] py-1.5">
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
                  onClick={() => onViewModeChange?.(m.id)}
                  title={`Shade districts by ${m.label.toLowerCase()}`}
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
      )}

      {/* 3D Canvas Container */}
      <div
        className={[
          "control-radius relative bg-[#E3EAF2] border border-[#CBD5E1] overflow-hidden",
          isFullscreen
            ? "flex-1"
            : isPresentation
            ? "h-[520px] sm:h-[620px]"
            : "h-[340px] sm:h-[430px] lg:h-[470px]",
        ].join(" ")}
      >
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
              getLabelEl={getLabelEl}
              onCanvasReady={(dom) => {
                canvasDomRef.current = dom;
              }}
              actionCue={actionCue}
              resetSignal={resetSignal}
              viewMode={viewMode}
              isEvening={isEvening}
              isPresentation={isPresentation}
              detailMode={detailMode}
              effectiveDetail={effectiveDetail}
              onAutoStepDown={(nextTier) => setAutoFallbackTier(nextTier)}
              showDevStats={showDevStats}
              onDevStats={setDevStats}
            />
          </Suspense>
        </WebGLErrorBoundary>

        {/* Developer-only FPS and draw call readout */}
        {showDevStats && devStats && (
          <div
            data-testid="dev-stats-readout"
            className="pointer-events-none absolute top-2.5 left-2.5 z-20 px-2 py-1 rounded bg-[#0F172A]/85 text-white text-[11px] font-medium tabular-nums"
          >
            DEV: {devStats.fps} fps · {devStats.calls} calls ·{" "}
            {(devStats.triangles / 1000).toFixed(1)}k tris · {devStats.toneMapping} ·{" "}
            {devStats.quality}
          </div>
        )}

        {/* Non-overlapping Projected District Labels */}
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
            const showDetails =
              !isPresentation && (hoveredDistrictId === d.id || selectedDistrictId === d.id);

            return (
              <div
                key={d.id}
                ref={(el) => {
                  if (el) labelRefs.current[d.id] = el;
                  else delete labelRefs.current[d.id];
                }}
                style={{ opacity: 0, position: "absolute", top: 0, left: 0 }}
                className="w-max flex flex-col items-center gap-1 select-none"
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

        {/* Mini-map showing which district is in view */}
        {!isPresentation && (
          <div
            aria-label="City mini map"
            className="hidden sm:block absolute bottom-2.5 left-2.5 z-10 bg-white/95 border border-[#CBD5E1] control-radius p-1.5 shadow-sm"
          >
            <svg viewBox="0 0 96 90" className="w-20 h-[74px] block">
              <line x1="4" y1="45" x2="92" y2="45" stroke="#2A9D8F" strokeWidth="4" />
              {MINI_QUADRANTS.map((q) => {
                const isSelected = selectedDistrictId === q.id;
                const d = districts.find((x) => x.id === q.id);
                const level = d ? getLevelInfo(Math.max(d.traffic, d.pollution)) : null;
                return (
                  <g
                    key={q.id}
                    onClick={() => onSelectDistrict(q.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={q.x}
                      y={q.y}
                      width="34"
                      height="30"
                      rx="3"
                      fill={isSelected ? "#DBEAFE" : "#F8FAFC"}
                      stroke={isSelected ? "#1D4ED8" : level?.barColor || "#94A3B8"}
                      strokeWidth={isSelected ? "2" : "1.2"}
                    />
                    <text
                      x={q.x + 17}
                      y={q.y + 18}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="600"
                      fill={isSelected ? "#1E3A8A" : "#0F172A"}
                    >
                      {q.short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}
