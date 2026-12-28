import { Camera, Maximize, Minimize, Minus, Plus, RotateCcw, Video, VideoOff } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getEventInfo, getLevelInfo } from "../utils/levels";
import { EventIcon, EventTimer } from "./EventTimer";
import { FlatMap } from "./FlatMap";
import { SectionErrorBoundary } from "./SectionErrorBoundary";

const CityCanvas = lazy(() => import("../city/CityCanvas"));

const VIEWS = [
  ["model", "City"],
  ["traffic", "Traffic"],
  ["power", "Power"],
  ["pollution", "Pollution"],
];
const DETAILS = [
  ["auto", "Auto detail"],
  ["high", "High detail"],
  ["medium", "Medium detail"],
  ["low", "Low detail"],
];

function hasWebGL() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

export function Stage({
  districts,
  happiness,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  actionCue,
  stale,
  viewMode,
  onViewMode,
  isEvening,
  detailMode,
  onDetailMode,
  isTour,
  onToggleTour,
  resetSignal,
  onReset,
  insets,
  children,
}) {
  const [supported] = useState(hasWebGL);
  const [autoDetail, setAutoDetail] = useState(() => (window.matchMedia("(pointer: coarse)").matches ? "medium" : "high"));
  const [isFull, setIsFull] = useState(false);
  const labels = useRef({});
  const stageRef = useRef(null);
  const captureRef = useRef(null);
  const zoomRef = useRef(null);
  const slow = useRef(0);
  const detail = detailMode === "auto" ? autoDetail : detailMode;
  const getLabelEl = useCallback((id) => labels.current[id], []);

  useEffect(() => {
    const on = () => setIsFull(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  // Step the detail down only after two slow samples in a row.
  const onFrameRate = useCallback(
    (fps) => {
      if (detailMode !== "auto") return;
      slow.current = fps < 30 ? slow.current + 1 : 0;
      if (slow.current < 2) return;
      slow.current = 0;
      setAutoDetail((d) => (d === "high" ? "medium" : "low"));
    },
    [detailMode]
  );

  const savePhoto = () => {
    const url = captureRef.current?.();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `citypulse-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.png`;
    a.click();
  };

  const flat = <FlatMap districts={districts} selectedId={selectedId} viewMode={viewMode} onSelect={onSelect} />;
  const none = useMemo(() => ({ top: 0, right: 0, bottom: 0, left: 0 }), []);

  return (
    <section ref={stageRef} className="stage" data-tour={isTour || undefined} data-full={isFull || undefined} data-stale={stale || undefined} aria-label="City map">
      <div className="stage-canvas">
        {supported ? (
          <SectionErrorBoundary fallback={flat}>
            <Suspense fallback={null}>
              <CityCanvas
                districts={districts}
                happiness={happiness}
                selectedId={selectedId}
                onSelect={onSelect}
                onHover={onHover}
                getLabelEl={getLabelEl}
                captureRef={captureRef}
                zoomRef={zoomRef}
                actionCue={actionCue}
                resetSignal={resetSignal}
                viewMode={viewMode}
                isEvening={isEvening}
                isTour={isTour}
                detail={detail}
                wheelZoom={isFull || isTour}
                insets={isTour || isFull ? none : insets}
                onFrameRate={onFrameRate}
              />
            </Suspense>
          </SectionErrorBoundary>
        ) : (
          flat
        )}
      </div>

      {supported && (
        <div className="labels" aria-hidden="true">
          {districts.map((d) => {
            const metric = viewMode !== "model" ? viewMode : null;
            const level = metric && getLevelInfo(d[metric]);
            const event = d.activeEvent && getEventInfo(d.activeEvent.type);
            return (
              <div key={d.id} ref={(el) => void (labels.current[d.id] = el)} className="label" data-off={!d.powerOn || undefined} data-lifted={hoveredId === d.id || selectedId === d.id || undefined}>
                {event && (
                  <span className="label-event" data-event={event.level}>
                    <EventIcon type={d.activeEvent.type} size={13} /> <EventTimer startedAt={d.activeEvent.startedAt} />
                  </span>
                )}
                <span className="plate plate-static">
                  {d.name}
                  {metric && (
                    <b data-level={level.key}>
                      {d[metric]}
                    </b>
                  )}
                </span>
                <span className="label-post" />
              </div>
            );
          })}
        </div>
      )}

      {children}

      <div className="stage-controls">
        <div className="segmented" role="group" aria-label="Colour the map by">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={viewMode === id} onClick={() => onViewMode(id)}>
              {label}
            </button>
          ))}
        </div>
        {viewMode !== "model" && (
          <p className="legend">
            <span data-level="low">Low, 0–39</span>
            <span data-level="medium">Medium, 40–69</span>
            <span data-level="high">High, 70–100</span>
          </p>
        )}
      </div>

      {supported && (
        <div className="stage-tools" role="toolbar" aria-label="Camera">
          <button type="button" className="tool" onClick={() => zoomRef.current?.(0.78)} title="Zoom in" aria-label="Zoom in">
            <Plus size={18} />
          </button>
          <button type="button" className="tool" onClick={() => zoomRef.current?.(1.28)} title="Zoom out" aria-label="Zoom out">
            <Minus size={18} />
          </button>
          <button type="button" className="tool" onClick={onReset} title="Reset the camera (R)" aria-label="Reset the camera">
            <RotateCcw size={17} />
          </button>
          <button type="button" className="tool" aria-pressed={isTour} onClick={onToggleTour} title={isTour ? "End the tour" : "Tour the city"} aria-label={isTour ? "End the tour" : "Tour the city"}>
            {isTour ? <VideoOff size={17} /> : <Video size={17} />}
          </button>
          <button type="button" className="tool" onClick={savePhoto} title="Save a photo" aria-label="Save a photo">
            <Camera size={17} />
          </button>
          <button
            type="button"
            className="tool"
            onClick={() => (isFull ? document.exitFullscreen() : stageRef.current?.requestFullscreen?.().catch(() => {}))}
            title={isFull ? "Leave full screen" : "Full screen"}
            aria-label={isFull ? "Leave full screen" : "Full screen"}
          >
            {isFull ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
          <select className="tool-select" value={detailMode} onChange={(e) => onDetailMode(e.target.value)} aria-label="Graphics detail">
            {DETAILS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      )}
    </section>
  );
}
