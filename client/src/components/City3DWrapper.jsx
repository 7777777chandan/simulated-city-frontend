import { Component, Suspense, lazy, useEffect, useState } from "react";
import { CityMap } from "./CityMap";

const LazyCity3DCanvas = lazy(() => import("./City3DCanvas"));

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
}) {
  const [webglReady] = useState(() => checkWebGLSupport());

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
            Drag to rotate, scroll or pinch to zoom, click a district to inspect
          </p>
        </div>

        <div className="flex items-center gap-3">
          {selectedDistrictId && (
            <button
              type="button"
              onClick={() => onSelectDistrict(null)}
              className="control-radius px-3 py-1.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-[#1E3A8A] text-white cursor-pointer"
            >
              Whole city
            </button>
          )}
        </div>
      </div>

      <div className="control-radius relative h-[380px] sm:h-[480px] lg:h-[520px] bg-[#E2E8F0] border border-[#CBD5E1] overflow-hidden">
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
              actionCue={actionCue}
            />
          </Suspense>
        </WebGLErrorBoundary>
      </div>
    </section>
  );
}
