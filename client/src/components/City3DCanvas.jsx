import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const DISTRICT_COORDS = {
  residential: [-3.2, 0, -3.2],
  commercial: [3.2, 0, -3.2],
  industrial: [-3.2, 0, 3.2],
  green: [3.2, 0, 3.2],
};

const OVERVIEW_CAM = new THREE.Vector3(13, 11.5, 13);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

// Road loop waypoints around and between the 4 districts
const ROAD_LOOP = [
  new THREE.Vector3(-5.2, 0.14, -5.2),
  new THREE.Vector3(0, 0.14, -5.2),
  new THREE.Vector3(5.2, 0.14, -5.2),
  new THREE.Vector3(5.2, 0.14, 0),
  new THREE.Vector3(5.2, 0.14, 5.2),
  new THREE.Vector3(0, 0.14, 5.2),
  new THREE.Vector3(-5.2, 0.14, 5.2),
  new THREE.Vector3(-5.2, 0.14, 0),
];

function getLoopPosition(t, target) {
  const total = ROAD_LOOP.length;
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * total;
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = ROAD_LOOP[idx % total];
  const b = ROAD_LOOP[(idx + 1) % total];
  target.lerpVectors(a, b, frac);
  return Math.atan2(b.x - a.x, b.z - a.z);
}

function CameraRig({ selectedDistrictId, controlsRef, reducedMotion }) {
  const { camera } = useThree();
  const desiredPos = useRef(OVERVIEW_CAM.clone());
  const desiredTarget = useRef(OVERVIEW_TARGET.clone());
  const isFlying = useRef(false);

  useEffect(() => {
    if (selectedDistrictId && DISTRICT_COORDS[selectedDistrictId]) {
      const [x, , z] = DISTRICT_COORDS[selectedDistrictId];
      desiredTarget.current.set(x, 0.5, z);
      desiredPos.current.set(x + (x >= 0 ? 5.2 : -5.2), 6.2, z + (z >= 0 ? 5.8 : -5.8));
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
  }, [selectedDistrictId, camera, controlsRef, reducedMotion]);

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

function ScaleModelBase() {
  return (
    <group>
      {/* Main architectural plinth */}
      <mesh position={[0, -0.35, 0]} receiveShadow>
        <boxGeometry args={[13.6, 0.7, 13.6]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[12.8, 0.06, 12.8]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.9} />
      </mesh>

      {/* Perimeter and cross roads */}
      <mesh position={[0, 0.06, -5.2]} receiveShadow>
        <boxGeometry args={[11.2, 0.04, 0.85]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06, 5.2]} receiveShadow>
        <boxGeometry args={[11.2, 0.04, 0.85]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
      <mesh position={[-5.2, 0.06, 0]} receiveShadow>
        <boxGeometry args={[0.85, 0.04, 11.2]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
      <mesh position={[5.2, 0.06, 0]} receiveShadow>
        <boxGeometry args={[0.85, 0.04, 11.2]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
      {/* Inner cross avenues */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[10.4, 0.04, 0.65]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[0.65, 0.04, 10.4]} />
        <meshStandardMaterial color="#64748B" roughness={0.9} />
      </mesh>
    </group>
  );
}

function InstancedTraffic({ districtsRef, actionCue, reducedMotion }) {
  const MAX_CARS = 24;
  const carMeshRef = useRef(null);
  const busRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const posVec = useMemo(() => new THREE.Vector3(), []);
  const carOffsets = useMemo(
    () => Array.from({ length: MAX_CARS }, (_, i) => i / MAX_CARS),
    []
  );
  const progressRef = useRef(0);
  const busState = useRef({ active: false, t: 0, startTs: 0 });

  useEffect(() => {
    if (actionCue && actionCue.action === "add_bus") {
      busState.current = { active: true, t: 0, startTs: performance.now() };
    }
  }, [actionCue]);

  useFrame((_, delta) => {
    const districts = districtsRef.current || [];
    const avgTraffic =
      districts.length > 0
        ? districts.reduce((s, d) => s + d.traffic, 0) / districts.length
        : 30;
    const anyJam = districts.some((d) => d.activeEvent?.type === "TRAFFIC_JAM");

    // Bus reduces visible cars briefly while driving through
    const busElapsed = busState.current.active
      ? (performance.now() - busState.current.startTs) / 1000
      : 99;
    if (busElapsed > 3.2) busState.current.active = false;

    const targetCars = Math.max(
      3,
      Math.min(MAX_CARS, Math.round((avgTraffic / 100) * MAX_CARS) - (busState.current.active ? 4 : 0))
    );
    const speed = anyJam ? 0.008 : Math.max(0.025, 0.09 - (avgTraffic / 100) * 0.055);
    if (!reducedMotion) {
      progressRef.current = (progressRef.current + delta * speed) % 1;
    }

    if (carMeshRef.current) {
      for (let i = 0; i < MAX_CARS; i++) {
        if (i >= targetCars) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          carMeshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        // High traffic / jam compresses cars into a tighter queue
        const spacingFactor = anyJam ? 0.55 : 1;
        const t = (carOffsets[i] * spacingFactor + progressRef.current) % 1;
        const rotY = getLoopPosition(t, posVec);
        dummy.position.set(posVec.x, 0.17, posVec.z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        carMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      carMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Blue bus animation when add_bus succeeds
    if (busRef.current) {
      if (busState.current.active && !reducedMotion) {
        busRef.current.visible = true;
        const rotY = getLoopPosition((busElapsed * 0.28) % 1, posVec);
        busRef.current.position.set(posVec.x, 0.22, posVec.z);
        busRef.current.rotation.set(0, rotY, 0);
      } else {
        busRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <instancedMesh ref={carMeshRef} args={[null, null, MAX_CARS]} castShadow>
        <boxGeometry args={[0.24, 0.14, 0.42]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </instancedMesh>

      <mesh ref={busRef} visible={false} castShadow>
        <boxGeometry args={[0.32, 0.24, 0.72]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.4} />
      </mesh>
    </group>
  );
}

function DistrictBuildings({
  district,
  actionCue,
  onSelect,
  reducedMotion,
}) {
  const [cx, , cz] = DISTRICT_COORDS[district.id];
  const machineRef = useRef(null);
  const smokeRef = useRef(null);
  const treeSproutRef = useRef(null);
  const flickerRef = useRef({ active: false, start: 0 });
  const prevOutageRef = useRef(false);
  const sproutStartRef = useRef(0);
  const powerToggleRef = useRef({ active: false, start: 0 });
  const [litRatioOverride, setLitRatioOverride] = useState(null);

  const isJam = district.activeEvent?.type === "TRAFFIC_JAM";
  const isOutage = district.activeEvent?.type === "POWER_OUTAGE";
  const powerOn = district.powerOn;

  // Trigger one short flicker on new POWER_OUTAGE
  useEffect(() => {
    if (isOutage && !prevOutageRef.current && !reducedMotion) {
      flickerRef.current = { active: true, start: performance.now() };
    }
    prevOutageRef.current = isOutage;
  }, [isOutage, reducedMotion]);

  // Trigger action animations only after server confirms success
  useEffect(() => {
    if (!actionCue || actionCue.districtId !== district.id) return;
    if (actionCue.action === "plant_trees") {
      sproutStartRef.current = performance.now();
    } else if (actionCue.action === "toggle_power") {
      powerToggleRef.current = { active: true, start: performance.now() };
      setLitRatioOverride(0);
    }
  }, [actionCue, district.id]);

  useFrame((_, delta) => {
    // Rotate industrial machine only when power is on
    if (machineRef.current && powerOn && !reducedMotion) {
      machineRef.current.rotation.y += delta * 1.8;
    }

    // Industrial smoke rises & scales with pollution
    if (smokeRef.current && district.id === "industrial") {
      const pScale = powerOn ? 0.35 + (district.pollution / 100) * 0.9 : 0.1;
      smokeRef.current.scale.setScalar(pScale);
      if (!reducedMotion && powerOn) {
        smokeRef.current.position.y = 2.4 + Math.sin(performance.now() * 0.002) * 0.25;
      }
    }

    // Plant trees sprout animation
    if (treeSproutRef.current) {
      const elapsed = (performance.now() - sproutStartRef.current) / 1000;
      if (sproutStartRef.current > 0 && elapsed < 2.2) {
        treeSproutRef.current.visible = true;
        const s = Math.min(1, elapsed / 0.7);
        treeSproutRef.current.scale.set(s, s, s);
      } else {
        treeSproutRef.current.visible = false;
      }
    }

    // Building-by-building power toggle stagger
    if (powerToggleRef.current.active) {
      const elapsed = (performance.now() - powerToggleRef.current.start) / 1000;
      if (elapsed >= 1.2) {
        powerToggleRef.current.active = false;
        setLitRatioOverride(null);
      } else {
        setLitRatioOverride(Math.min(1, elapsed / 1.2));
      }
    }
  });

  const litShare = powerOn
    ? (litRatioOverride !== null ? litRatioOverride : 1) * Math.max(0.15, district.power / 100)
    : 0;

  // One short flicker window (first 450ms of outage)
  const isFlickering =
    flickerRef.current.active && performance.now() - flickerRef.current.start < 450;
  const windowLit = isFlickering ? Math.sin(performance.now() * 0.04) > 0 : litShare > 0.2;

  const baseColor = powerOn ? "#FFFFFF" : "#CBD5E1";
  const accentRoof = powerOn ? "#64748B" : "#94A3B8";
  const windowColor = windowLit ? (district.id === "commercial" ? "#1D4ED8" : "#D97706") : "#64748B";
  const hazeOpacity = district.pollution > 35 ? Math.min(0.28, (district.pollution / 100) * 0.26) : 0;

  return (
    <group
      position={[cx, 0.08, cz]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(district.id);
      }}
    >
      {/* District base pad */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[4.2, 0.06, 4.2]} />
        <meshStandardMaterial
          color={district.id === "green" ? (powerOn ? "#DCFCE7" : "#CBD5E1") : "#F8FAFC"}
          roughness={0.9}
        />
      </mesh>

      {/* Residential: low-poly pitched-roof houses + street lamps */}
      {district.id === "residential" && (
        <group>
          {[
            [-1.1, -1.0],
            [1.0, -1.1],
            [-1.0, 1.0],
            [1.1, 1.0],
          ].map(([hx, hz], i) => {
            const lit = powerOn && (i + 1) / 4 <= litShare + 0.2;
            return (
              <group key={i} position={[hx, 0, hz]}>
                <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.0, 0.8, 0.9]} />
                  <meshStandardMaterial color={baseColor} roughness={0.75} />
                </mesh>
                <mesh position={[0, 1.05, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                  <coneGeometry args={[0.78, 0.55, 4]} />
                  <meshStandardMaterial color={accentRoof} roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.45, 0.46]}>
                  <boxGeometry args={[0.28, 0.26, 0.04]} />
                  <meshStandardMaterial
                    color={lit ? windowColor : "#64748B"}
                    emissive={lit ? "#F59E0B" : "#000000"}
                    emissiveIntensity={lit ? 0.55 : 0}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* Commercial: stepped shop towers */}
      {district.id === "commercial" && (
        <group>
          {[
            { x: -1.1, z: -1.0, h: 1.9 },
            { x: 0.9, z: -1.0, h: 2.6 },
            { x: -0.9, z: 1.0, h: 1.5 },
            { x: 1.0, z: 0.9, h: 2.1 },
          ].map((b, i) => {
            const lit = powerOn && (i + 1) / 4 <= litShare + 0.2;
            return (
              <group key={i} position={[b.x, 0, b.z]}>
                <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.0, b.h, 1.0]} />
                  <meshStandardMaterial color={baseColor} roughness={0.65} />
                </mesh>
                <mesh position={[0, b.h * 0.65, 0.51]}>
                  <boxGeometry args={[0.56, b.h * 0.5, 0.04]} />
                  <meshStandardMaterial
                    color={lit ? "#1D4ED8" : "#64748B"}
                    emissive={lit ? "#1D4ED8" : "#000000"}
                    emissiveIntensity={lit ? 0.5 : 0}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* Industrial: factories with chimneys & rotating machine */}
      {district.id === "industrial" && (
        <group>
          <mesh position={[-0.6, 0.65, -0.3]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 1.2, 1.5]} />
            <meshStandardMaterial color={baseColor} roughness={0.8} />
          </mesh>
          <mesh position={[1.0, 0.5, 0.7]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.9, 1.2]} />
            <meshStandardMaterial color={baseColor} roughness={0.8} />
          </mesh>
          {/* Chimneys */}
          <mesh position={[-1.0, 1.55, -0.6]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 1.4, 8]} />
            <meshStandardMaterial color={accentRoof} roughness={0.85} />
          </mesh>
          <mesh position={[-0.3, 1.75, -0.6]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 1.8, 8]} />
            <meshStandardMaterial color={accentRoof} roughness={0.85} />
          </mesh>
          {/* Rotating rooftop turbine (stops when powerOn is false) */}
          <mesh ref={machineRef} position={[1.0, 1.08, 0.7]} castShadow>
            <boxGeometry args={[0.7, 0.14, 0.18]} />
            <meshStandardMaterial color={powerOn ? "#1D4ED8" : "#64748B"} />
          </mesh>
          {/* Pollution smoke puff */}
          <mesh ref={smokeRef} position={[-0.3, 2.5, -0.6]}>
            <dodecahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color="#64748B" transparent opacity={0.55} />
          </mesh>
        </group>
      )}

      {/* Green Zone: low-poly trees & pond */}
      {district.id === "green" && (
        <group>
          <mesh position={[0.7, 0.08, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[1.05, 16]} />
            <meshStandardMaterial color={powerOn ? "#7DD3FC" : "#94A3B8"} roughness={0.3} />
          </mesh>
          {[
            [-1.1, -1.0],
            [0.2, -1.2],
            [1.2, -0.8],
            [-1.2, 0.4],
            [-0.5, 1.2],
          ].map(([tx, tz], i) => (
            <group key={i} position={[tx, 0, tz]}>
              <mesh position={[0, 0.25, 0]} castShadow>
                <cylinderGeometry args={[0.08, 0.1, 0.4, 6]} />
                <meshStandardMaterial color="#78350F" />
              </mesh>
              <mesh position={[0, 0.72, 0]} castShadow>
                <coneGeometry args={[0.42, 0.85, 6]} />
                <meshStandardMaterial color={powerOn ? "#15803D" : "#64748B"} roughness={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Street lamp per district (lit share follows power) */}
      <group position={[1.7, 0, 1.7]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 0.9, 6]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial
            color={powerOn && litShare > 0.25 ? "#F59E0B" : "#64748B"}
            emissive={powerOn && litShare > 0.25 ? "#F59E0B" : "#000000"}
            emissiveIntensity={0.8}
          />
        </mesh>
      </group>

      {/* Plant trees action sprout */}
      <group ref={treeSproutRef} visible={false} position={[0, 0.06, 0]}>
        {[
          [-0.7, 0.2],
          [0.0, -0.5],
          [0.7, 0.4],
        ].map(([sx, sz], i) => (
          <mesh key={i} position={[sx, 0.45, sz]} castShadow>
            <coneGeometry args={[0.26, 0.7, 6]} />
            <meshStandardMaterial color="#15803D" />
          </mesh>
        ))}
      </group>

      {/* Local pollution haze */}
      {hazeOpacity > 0 && (
        <mesh position={[0, 1.1, 0]}>
          <sphereGeometry args={[1.95, 12, 12]} />
          <meshStandardMaterial color="#94A3B8" transparent opacity={hazeOpacity} depthWrite={false} />
        </mesh>
      )}

      {/* Clean HTML district label & event marker */}
      <Html position={[0, 2.25, 0]} center distanceFactor={16} style={{ pointerEvents: "none" }}>
        <div className="flex flex-col items-center gap-1 select-none">
          <span className="px-2 py-0.5 text-xs font-semibold bg-white/95 text-[#0F172A] border border-[#CBD5E1] rounded shadow-sm whitespace-nowrap">
            {district.name}
            {!powerOn ? " (Off)" : ""}
          </span>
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
    </group>
  );
}

export default function City3DCanvas({
  districts = [],
  selectedDistrictId,
  onSelectDistrict,
  actionCue,
}) {
  const controlsRef = useRef(null);
  const districtsRef = useRef(districts);
  districtsRef.current = districts;

  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== "undefined" ? !document.hidden : true
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = (e) => setReducedMotion(e.matches);
      mq.addEventListener("change", onChange);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        mq.removeEventListener("change", onChange);
      };
    }

    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      frameloop={isTabVisible ? "always" : "never"}
      camera={{ position: [13, 11.5, 13], fov: 38 }}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onPointerMissed={() => onSelectDistrict(null)}
    >
      <color attach="background" args={["#E2E8F0"]} />
      <hemisphereLight args={["#FFFFFF", "#CBD5E1", 0.95]} />
      <directionalLight
        position={[12, 18, 10]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={45}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />

      <CameraRig
        selectedDistrictId={selectedDistrictId}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        minDistance={6}
        maxDistance={26}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2.25}
      />

      <ScaleModelBase />

      <InstancedTraffic
        districtsRef={districtsRef}
        actionCue={actionCue}
        reducedMotion={reducedMotion}
      />

      {districts.map((d) => (
        <DistrictBuildings
          key={d.id}
          district={d}
          actionCue={actionCue}
          onSelect={onSelectDistrict}
          reducedMotion={reducedMotion}
        />
      ))}
    </Canvas>
  );
}
