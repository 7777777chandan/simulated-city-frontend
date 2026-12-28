import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getLevelInfo } from "../utils/levels";
import { AtmosphereSystem } from "./city3d/AtmosphereSystem";
import { CityLife } from "./city3d/CityLife";
import { CommercialDistrict } from "./city3d/CommercialDistrict";
import { ElevatedMetro } from "./city3d/ElevatedMetro";
import { FoliageSystem } from "./city3d/FoliageSystem";
import { GreenDistrict } from "./city3d/GreenDistrict";
import { IndustrialDistrict } from "./city3d/IndustrialDistrict";
import { PALETTE } from "./city3d/palette";
import { ResidentialDistrict } from "./city3d/ResidentialDistrict";
import { WorldTerrain } from "./city3d/WorldTerrain";
import { DISTRICT_CENTERS } from "./city3d/worldConstants";

THREE.ColorManagement.enabled = true;

const TONE_MAP_MODES = {
  neutral: THREE.NeutralToneMapping,
  agx: THREE.AgXToneMapping,
  aces: THREE.ACESFilmicToneMapping,
};

function resolveToneMappingKey() {
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("toneMapping")?.toLowerCase();
    if (param && TONE_MAP_MODES[param]) return param;
  }
  return "agx";
}

function DevStatsReporter({ enabled, qualityLabel, toneMappingKey, onStats }) {
  const { gl } = useThree();
  const accRef = useRef({ frames: 0, elapsed: 0 });

  useFrame((_, delta) => {
    if (!enabled || !onStats) return;
    const acc = accRef.current;
    acc.frames += 1;
    acc.elapsed += Math.min(delta, 0.25);
    if (acc.elapsed >= 0.5) {
      const fps = Math.round(acc.frames / acc.elapsed);
      onStats({
        fps,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        quality: qualityLabel,
        toneMapping: toneMappingKey,
      });
      acc.frames = 0;
      acc.elapsed = 0;
    }
  });

  return null;
}

const OVERVIEW_CAM = new THREE.Vector3(12.5, 15.0, 17.8);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

const LABEL_WORLD_POS = {
  residential: new THREE.Vector3(-4.2, 2.7, -5.0),
  commercial: new THREE.Vector3(4.1, 3.1, -4.9),
  industrial: new THREE.Vector3(-4.1, 2.3, 4.9),
  green: new THREE.Vector3(4.1, 2.0, 4.9),
};

function CameraRig({
  selectedDistrictId,
  resetSignal,
  controlsRef,
  reducedMotion,
  isPresentation,
}) {
  const { camera } = useThree();
  const desiredPos = useRef(OVERVIEW_CAM.clone());
  const desiredTarget = useRef(OVERVIEW_TARGET.clone());
  const isFlying = useRef(false);

  useEffect(() => {
    if (isPresentation) {
      isFlying.current = false;
      return;
    }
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
  }, [selectedDistrictId, resetSignal, camera, controlsRef, reducedMotion, isPresentation]);

  useFrame(({ clock }, delta) => {
    if (!controlsRef.current) return;

    if (isPresentation && !reducedMotion) {
      const angle = clock.elapsedTime * 0.14;
      const radius = 19.5;
      camera.position.set(
        Math.cos(angle) * radius,
        13.5 + Math.sin(clock.elapsedTime * 0.25) * 1.4,
        Math.sin(angle) * radius
      );
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      return;
    }

    if (!isFlying.current) return;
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
 * Projects 3D district anchor points to 2D canvas positions, clamps inside viewport,
 * and separates overlapping boxes so labels never collide.
 */
function LabelProjector({ getLabelEl }) {
  const { camera, size } = useThree();
  const tmp = useRef(new THREE.Vector3());

  useFrame(() => {
    const boxes = [];
    for (const [id, worldPos] of Object.entries(LABEL_WORLD_POS)) {
      const el = getLabelEl(id);
      if (!el) continue;

      tmp.current.copy(worldPos).project(camera);
      if (tmp.current.z > 1) {
        el.style.opacity = "0";
        continue;
      }

      const boxW = el.parentElement?.clientWidth || size.width;
      const boxH = el.parentElement?.clientHeight || size.height;
      const rawX = (tmp.current.x * 0.5 + 0.5) * boxW;
      const rawY = (-tmp.current.y * 0.5 + 0.5) * boxH;
      const w = el.offsetWidth || 132;
      const h = el.offsetHeight || 36;
      const x = Math.max(w / 2 + 8, Math.min(boxW - w / 2 - 8, rawX));
      const y = Math.max(h / 2 + 8, Math.min(boxH - h / 2 - 8, rawY));

      boxes.push({ id, el, x, y, w, h });
    }

    // Repulsion pass so labels never overlap each other
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlapX = (a.w + b.w) / 2 + 6 - Math.abs(a.x - b.x);
          const overlapY = (a.h + b.h) / 2 + 6 - Math.abs(a.y - b.y);
          if (overlapX > 0 && overlapY > 0) {
            const pushY = overlapY / 2 + 1;
            const maxH = a.el.parentElement?.clientHeight || size.height;
            if (a.y <= b.y) {
              a.y = Math.max(a.h / 2 + 8, a.y - pushY);
              b.y = Math.min(maxH - b.h / 2 - 8, b.y + pushY);
            } else {
              b.y = Math.max(b.h / 2 + 8, b.y - pushY);
              a.y = Math.min(maxH - a.h / 2 - 8, a.y + pushY);
            }
          }
        }
      }
    }

    for (const b of boxes) {
      b.el.style.opacity = "1";
      b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

function PerformanceMonitor({ detailMode, effectiveDetail, onAutoStepDown }) {
  const samplesRef = useRef({
    frames: 0,
    elapsed: 0,
    lowStreak: 0,
    warmedUp: false,
  });

  useFrame((_, delta) => {
    if (detailMode !== "auto" || effectiveDetail === "low") return;
    const s = samplesRef.current;
    s.frames += 1;
    s.elapsed += Math.min(delta, 0.25);

    if (!s.warmedUp) {
      if (s.elapsed >= 2.5) {
        s.warmedUp = true;
        s.frames = 0;
        s.elapsed = 0;
      }
      return;
    }

    if (s.elapsed >= 2.5) {
      const fps = s.frames / s.elapsed;
      const threshold = effectiveDetail === "high" ? 32 : 22;
      if (fps < threshold) {
        s.lowStreak += 1;
        if (s.lowStreak >= 2) {
          s.lowStreak = 0;
          onAutoStepDown?.(effectiveDetail === "high" ? "medium" : "low");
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
              <mesh position={[cx, 0.135, cz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[6.45, 4.45]} />
                <meshBasicMaterial
                  color={level.barColor}
                  transparent
                  opacity={0.34}
                  depthWrite={false}
                  polygonOffset
                  polygonOffsetFactor={-1}
                />
              </mesh>
            )}

            {hazeOpacity > 0 && (
              <mesh position={[cx, 1.4, cz]}>
                <sphereGeometry args={[2.5, 12, 12]} />
                <meshStandardMaterial
                  color="#8B7E74"
                  transparent
                  opacity={hazeOpacity}
                  depthWrite={false}
                  fog={false}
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
  getLabelEl,
  onCanvasReady,
  actionCue,
  resetSignal = 0,
  viewMode = "model",
  isEvening = false,
  isPresentation = false,
  detailMode = "auto",
  effectiveDetail = "high",
  onAutoStepDown,
  showDevStats = false,
  onDevStats,
}) {
  const [toneMappingKey] = useState(resolveToneMappingKey);
  const controlsRef = useRef(null);
  const boatStateRef = useRef({ x: 1.5, z: 0, dx: 1, dz: 0 });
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

  const shadowMapSize = effectiveDetail === "high" ? [2048, 2048] : [1024, 1024];

  return (
    <Canvas
      shadows={effectiveDetail === "low" ? false : "soft"}
      dpr={effectiveDetail === "low" ? [1, 1.15] : effectiveDetail === "medium" ? [1, 1.5] : [1, 2]}
      gl={{
        preserveDrawingBuffer: true,
        antialias: effectiveDetail !== "low",
        powerPreference: "high-performance",
        toneMapping: TONE_MAP_MODES[toneMappingKey],
        toneMappingExposure: isEvening ? 0.92 : 1.04,
      }}
      frameloop={isTabVisible ? "always" : "never"}
      camera={{ position: [12.5, 15.0, 17.8], fov: 36 }}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = TONE_MAP_MODES[toneMappingKey];
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        onCanvasReady?.(gl.domElement);
      }}
      onPointerMissed={() => onSelectDistrict(null)}
    >
      <color attach="background" args={[isEvening ? "#B9C6D8" : PALETTE.tableBg]} />
      <fogExp2 attach="fog" args={[isEvening ? "#B9C6D8" : "#DCE7F3", isEvening ? 0.011 : 0.0085]} />

      {/* Sky dome fill + warm ground bounce */}
      <hemisphereLight
        args={[isEvening ? "#8CA4C4" : "#D6EAFF", "#9E8B74", isEvening ? 0.48 : 0.85]}
      />
      {/* Warm primary sun casting soft shadows */}
      <directionalLight
        position={[14, 20, 12]}
        color={isEvening ? "#E6B89C" : "#FFF2D6"}
        intensity={isEvening ? 0.68 : 1.65}
        castShadow={effectiveDetail !== "low"}
        shadow-mapSize={shadowMapSize}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-near={2}
        shadow-camera-far={50}
        shadow-camera-left={-12.5}
        shadow-camera-right={12.5}
        shadow-camera-top={12.5}
        shadow-camera-bottom={-12.5}
      />
      {/* Subtle cool sky rim fill on shaded faces (no shadow) */}
      <directionalLight
        position={[-12, 10, -10]}
        color={isEvening ? "#7B93B8" : "#CFE4FF"}
        intensity={isEvening ? 0.2 : 0.32}
      />

      <PerformanceMonitor
        detailMode={detailMode}
        effectiveDetail={effectiveDetail}
        onAutoStepDown={onAutoStepDown}
      />
      <DevStatsReporter
        enabled={showDevStats}
        qualityLabel={effectiveDetail}
        toneMappingKey={toneMappingKey}
        onStats={onDevStats}
      />
      <LabelProjector getLabelEl={getLabelEl} />

      <CameraRig
        selectedDistrictId={selectedDistrictId}
        resetSignal={resetSignal}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
        isPresentation={isPresentation}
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

      <WorldTerrain
        powerShare={avgPower}
        detailLevel={effectiveDetail}
        isEvening={isEvening}
        reducedMotion={reducedMotion}
        dullness={
          districts.length > 0
            ? Math.min(
                0.7,
                (districts.reduce((s, d) => s + d.pollution, 0) / (districts.length * 100)) * 0.75
              )
            : 0
        }
        boatStateRef={boatStateRef}
      />
      <ElevatedMetro
        powerOn={com?.powerOn ?? true}
        isEvening={isEvening}
        reducedMotion={reducedMotion}
        detailLevel={effectiveDetail}
      />

      <CityLife
        districtsRef={districtsRef}
        actionCue={actionCue}
        reducedMotion={reducedMotion}
        detailLevel={effectiveDetail}
        boatStateRef={boatStateRef}
      />
      <FoliageSystem
        districts={districts}
        actionCue={actionCue}
        reducedMotion={reducedMotion}
        detailLevel={effectiveDetail}
      />
      <AtmosphereSystem
        isEvening={isEvening}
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
