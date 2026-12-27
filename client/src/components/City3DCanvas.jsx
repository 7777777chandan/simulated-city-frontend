import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getLevelInfo } from "../utils/levels";
import { CityLife } from "./city3d/CityLife";
import { CommercialDistrict } from "./city3d/CommercialDistrict";
import { GreenDistrict } from "./city3d/GreenDistrict";
import { IndustrialDistrict } from "./city3d/IndustrialDistrict";
import { PALETTE } from "./city3d/palette";
import { ResidentialDistrict } from "./city3d/ResidentialDistrict";
import { DISTRICT_CENTERS, WorldTerrain } from "./city3d/WorldTerrain";

const OVERVIEW_CAM = new THREE.Vector3(12.5, 15.0, 17.8);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

const LABEL_WORLD_POS = {
  residential: new THREE.Vector3(-4.2, 2.7, -5.0),
  commercial: new THREE.Vector3(4.1, 3.1, -4.9),
  industrial: new THREE.Vector3(-4.1, 2.3, 4.9),
  green: new THREE.Vector3(4.1, 2.0, 4.9),
};

function CameraRig({ selectedDistrictId, resetSignal, controlsRef, reducedMotion }) {
  const { camera } = useThree();
  const desiredPos = useRef(OVERVIEW_CAM.clone());
  const desiredTarget = useRef(OVERVIEW_TARGET.clone());
  const isFlying = useRef(false);

  useEffect(() => {
    if (selectedDistrictId && DISTRICT_CENTERS[selectedDistrictId]) {
      const [x, , z] = DISTRICT_CENTERS[selectedDistrictId];
      desiredTarget.current.set(x, 0.5, z);
      desiredPos.current.set(x + (x >= 0 ? 5.8 : -5.8), 6.2, z + (z >= 0 ? 6.4 : -6.4));
    } else {
      desiredTarget.current.copy(OVERVIEW_TARGET);
      desiredPos.current.copy(OVERVIEW_CAM);
    }

    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      }
      isFlying.current = false;
    } else {
      isFlying.current = true;
    }
  }, [selectedDistrictId, resetSignal, camera, controlsRef, reducedMotion]);

  useFrame((_, delta) => {
    if (!isFlying.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 4.5);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.05 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.05
    ) {
      isFlying.current = false;
    }
  });

  return null;
}

/**
 * Projects 3D district anchor points to 2D canvas positions without ReactDOM portals or extreme z-index.
 */
function LabelProjector({ labelRefs }) {
  const { camera, size } = useThree();
  const tmp = useRef(new THREE.Vector3());

  useFrame(() => {
    if (!labelRefs?.current) return;
    for (const [id, worldPos] of Object.entries(LABEL_WORLD_POS)) {
      const el = labelRefs.current[id];
      if (!el) continue;

      tmp.current.copy(worldPos).project(camera);
      const isBehind = tmp.current.z > 1;
      if (isBehind) {
        el.style.opacity = "0";
        continue;
      }

      const rawX = (tmp.current.x * 0.5 + 0.5) * size.width;
      const rawY = (-tmp.current.y * 0.5 + 0.5) * size.height;
      const halfW = (el.offsetWidth || 130) / 2;
      const halfH = (el.offsetHeight || 40) / 2;
      const x = Math.max(halfW + 8, Math.min(size.width - halfW - 8, rawX));
      const y = Math.max(halfH + 8, Math.min(size.height - halfH - 8, rawY));

      el.style.opacity = "1";
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

/**
 * Monitors frame times after initial warmup and steps down to Low detail if FPS stays below 25.
 */
function PerformanceMonitor({ detailMode, onAutoLow }) {
  const samplesRef = useRef({
    frames: 0,
    elapsed: 0,
    lowStreak: 0,
    warmedUp: false,
    triggered: false,
  });

  useFrame((_, delta) => {
    if (detailMode !== "auto" || samplesRef.current.triggered) return;
    const s = samplesRef.current;
    s.frames += 1;
    s.elapsed += Math.min(delta, 0.25);

    if (!s.warmedUp) {
      if (s.elapsed >= 3.0) {
        s.warmedUp = true;
        s.frames = 0;
        s.elapsed = 0;
      }
      return;
    }

    if (s.elapsed >= 2.5) {
      const fps = s.frames / s.elapsed;
      if (fps < 25) {
        s.lowStreak += 1;
        if (s.lowStreak >= 2) {
          s.triggered = true;
          onAutoLow();
        }
      } else {
        s.lowStreak = 0;
      }
      s.frames = 0;
      s.elapsed = 0;
    }
  });

  return null;
}

function DistrictViewOverlays({ districts = [], viewMode = "model" }) {
  return (
    <group>
      {districts.map((d) => {
        const coords = DISTRICT_CENTERS[d.id];
        if (!coords) return null;
        const [cx, , cz] = coords;

        const metricValue =
          viewMode === "traffic"
            ? d.traffic
            : viewMode === "power"
            ? d.power
            : viewMode === "pollution"
            ? d.pollution
            : d.traffic;
        const level = getLevelInfo(metricValue);

        const hazeOpacity =
          d.pollution > 45 ? Math.min(0.22, ((d.pollution - 40) / 100) * 0.3) : 0;

        return (
          <group key={d.id}>
            {viewMode !== "model" && (
              <mesh position={[cx, 0.125, cz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[6.45, 4.45]} />
                <meshBasicMaterial
                  color={level.barColor}
                  transparent
                  opacity={0.34}
                  depthWrite={false}
                />
              </mesh>
            )}

            {hazeOpacity > 0 && (
              <mesh position={[cx, 1.4, cz]}>
                <sphereGeometry args={[2.5, 12, 12]} />
                <meshStandardMaterial
                  color="#94A3B8"
                  transparent
                  opacity={hazeOpacity}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function City3DCanvas({
  districts = [],
  selectedDistrictId,
  onSelectDistrict,
  onHoverDistrict,
  labelRefs,
  actionCue,
  resetSignal = 0,
  viewMode = "model",
  isEvening = false,
  detailMode = "auto",
  effectiveDetail = "high",
  onAutoLow,
}) {
  const controlsRef = useRef(null);
  const districtsRef = useRef(districts);
  useEffect(() => {
    districtsRef.current = districts;
  }, [districts]);

  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== "undefined" ? !document.hidden : true
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      const onChange = (e) => setReducedMotion(e.matches);
      mq.addEventListener("change", onChange);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        mq.removeEventListener("change", onChange);
      };
    }

    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const byId = {};
  for (const d of districts) byId[d.id] = d;
  const res = byId.residential;
  const com = byId.commercial;
  const ind = byId.industrial;
  const grn = byId.green;

  const avgPower =
    districts.length > 0
      ? districts.reduce((s, d) => s + (d.powerOn ? d.power : 0), 0) / (districts.length * 100)
      : 0.6;

  return (
    <Canvas
      shadows={effectiveDetail === "high" ? "percentage" : false}
      dpr={effectiveDetail === "low" ? [1, 1.25] : [1, 2]}
      frameloop={isTabVisible ? "always" : "never"}
      camera={{ position: [12.5, 15.0, 17.8], fov: 36 }}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onPointerMissed={() => onSelectDistrict(null)}
    >
      <color attach="background" args={[isEvening ? "#B9C6D8" : PALETTE.tableBg]} />

      <hemisphereLight
        args={[isEvening ? "#8CA4C4" : "#D9E9F7", "#8B7D6B", isEvening ? 0.45 : 0.88]}
      />
      <directionalLight
        position={[14, 20, 12]}
        color={isEvening ? "#E2B89B" : "#FFF8EC"}
        intensity={isEvening ? 0.62 : 1.5}
        castShadow={effectiveDetail === "high"}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-camera-near={2}
        shadow-camera-far={50}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />

      <PerformanceMonitor detailMode={detailMode} onAutoLow={onAutoLow} />
      <LabelProjector labelRefs={labelRefs} />

      <CameraRig
        selectedDistrictId={selectedDistrictId}
        resetSignal={resetSignal}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        minDistance={7}
        maxDistance={32}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2.25}
      />

      <WorldTerrain powerShare={avgPower} />

      <CityLife
        districtsRef={districtsRef}
        actionCue={actionCue}
        reducedMotion={reducedMotion}
        detailLevel={effectiveDetail}
      />

      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverDistrict?.("residential");
        }}
        onPointerOut={() => onHoverDistrict?.(null)}
      >
        <ResidentialDistrict
          power={res?.power ?? 55}
          powerOn={res?.powerOn ?? true}
          isEvening={isEvening}
          onSelect={onSelectDistrict}
        />
      </group>

      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverDistrict?.("commercial");
        }}
        onPointerOut={() => onHoverDistrict?.(null)}
      >
        <CommercialDistrict
          power={com?.power ?? 60}
          powerOn={com?.powerOn ?? true}
          isEvening={isEvening}
          onSelect={onSelectDistrict}
        />
      </group>

      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverDistrict?.("industrial");
        }}
        onPointerOut={() => onHoverDistrict?.(null)}
      >
        <IndustrialDistrict
          power={ind?.power ?? 80}
          pollution={ind?.pollution ?? 75}
          powerOn={ind?.powerOn ?? true}
          reducedMotion={reducedMotion}
          isEvening={isEvening}
          onSelect={onSelectDistrict}
        />
      </group>

      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverDistrict?.("green");
        }}
        onPointerOut={() => onHoverDistrict?.(null)}
      >
        <GreenDistrict
          pollution={grn?.pollution ?? 10}
          powerOn={grn?.powerOn ?? true}
          reducedMotion={reducedMotion}
          onSelect={onSelectDistrict}
        />
      </group>

      <DistrictViewOverlays districts={districts} viewMode={viewMode} />
    </Canvas>
  );
}
