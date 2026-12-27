import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getLevelInfo } from "../utils/levels";
import { DistrictPlaceholders } from "./city3d/DistrictPlaceholders";
import { PALETTE } from "./city3d/palette";
import { ResidentialDistrict } from "./city3d/ResidentialDistrict";
import { DISTRICT_CENTERS, WorldTerrain } from "./city3d/WorldTerrain";

const OVERVIEW_CAM = new THREE.Vector3(14.5, 13.5, 15.5);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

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

function DistrictStatusMarkers({ districts = [] }) {
  return (
    <group>
      {districts.map((d) => {
        const coords = DISTRICT_CENTERS[d.id];
        if (!coords) return null;
        const [cx, , cz] = coords;
        const worst = Math.max(d.traffic, d.pollution);
        const level = getLevelInfo(worst);
        const isJam = d.activeEvent?.type === "TRAFFIC_JAM";
        const isOutage = d.activeEvent?.type === "POWER_OUTAGE";

        return (
          <Html
            key={d.id}
            position={[cx, 2.55, cz]}
            center
            distanceFactor={19}
            style={{ pointerEvents: "none" }}
          >
            <div className="flex flex-col items-center gap-1 select-none">
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-white/95 border border-[#CBD5E1] rounded text-xs font-semibold text-[#0F172A] shadow-sm whitespace-nowrap">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: level.barColor }}
                />
                <span>{d.name}</span>
                <span className="text-[11px]" style={{ color: level.textColor }}>
                  {level.label}
                </span>
                {!d.powerOn && <span className="text-[#475569]">(Off)</span>}
              </div>

              {isJam && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] rounded whitespace-nowrap">
                  Traffic jam
                </span>
              )}
              {isOutage && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] rounded whitespace-nowrap">
                  Power outage
                </span>
              )}
            </div>
          </Html>
        );
      })}
    </group>
  );
}

export default function City3DCanvas({
  districts = [],
  selectedDistrictId,
  onSelectDistrict,
  resetSignal = 0,
}) {
  const controlsRef = useRef(null);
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

  const residential = districts.find((d) => d.id === "residential");
  const avgPower =
    districts.length > 0
      ? districts.reduce((s, d) => s + (d.powerOn ? d.power : 0), 0) / (districts.length * 100)
      : 0.6;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={isTabVisible ? "always" : "never"}
      camera={{ position: [14.5, 13.5, 15.5], fov: 36 }}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onPointerMissed={() => onSelectDistrict(null)}
    >
      <color attach="background" args={[PALETTE.tableBg]} />

      {/* Warm daylight sun + sky fill light */}
      <hemisphereLight args={["#D9E9F7", "#8B7D6B", 0.85]} />
      <directionalLight
        position={[14, 20, 12]}
        color="#FFF8EC"
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-camera-near={2}
        shadow-camera-far={50}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />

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
        maxDistance={30}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2.25}
      />

      <WorldTerrain powerShare={avgPower} />

      <ResidentialDistrict
        power={residential?.power ?? 55}
        powerOn={residential?.powerOn ?? true}
        onSelect={onSelectDistrict}
      />

      <DistrictPlaceholders districts={districts} onSelect={onSelectDistrict} />

      <DistrictStatusMarkers districts={districts} />
    </Canvas>
  );
}
