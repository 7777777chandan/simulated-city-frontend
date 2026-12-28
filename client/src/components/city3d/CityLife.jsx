import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SHARED_MATS } from "./palette";
import { sampleGerstnerSurface, WEIR_X } from "./waterSystem";
import { DISTRICT_CENTERS, zRiver } from "./worldConstants";

// Main outer road loop waypoints (x = ±7.8, z = ±7.8)
const OUTER_LOOP = [
  new THREE.Vector3(-7.8, 0.14, -7.8),
  new THREE.Vector3(0, 0.14, -7.8),
  new THREE.Vector3(7.8, 0.14, -7.8),
  new THREE.Vector3(7.8, 0.24, 0), // East bridge
  new THREE.Vector3(7.8, 0.14, 7.8),
  new THREE.Vector3(0, 0.14, 7.8),
  new THREE.Vector3(-7.8, 0.14, 7.8),
  new THREE.Vector3(-7.8, 0.24, 0), // West bridge
];

function sampleRoadLoop(t, out) {
  const len = OUTER_LOOP.length;
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * len;
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = OUTER_LOOP[idx % len];
  const b = OUTER_LOOP[(idx + 1) % len];
  out.lerpVectors(a, b, frac);
  return Math.atan2(b.x - a.x, b.z - a.z);
}

const PEDESTRIAN_PATHS = [
  // Residential sidewalk
  { cx: -3.9, cz: -2.62, len: 4.5, axis: "x" },
  { cx: -0.68, cz: -4.9, len: 3.2, axis: "z" },
  // Commercial plaza
  { cx: 3.9, cz: -2.62, len: 4.5, axis: "x" },
  { cx: 0.68, cz: -4.9, len: 3.2, axis: "z" },
  // Green park paths
  { cx: 3.9, cz: 4.9, len: 4.2, axis: "x" },
  { cx: 3.9, cz: 4.9, len: 2.8, axis: "z" },
];

export function CityLife({
  districtsRef,
  actionCue,
  reducedMotion = false,
  detailLevel = "high",
  boatStateRef,
}) {
  const MAX_CARS = 24;
  const MAX_PEDS = 14;
  const MAX_SPRAY = 48;

  const carMeshRef = useRef(null);
  const taxiMeshRef = useRef(null);
  const truckMeshRef = useRef(null);
  const pedMeshRef = useRef(null);
  const busRef = useRef(null);
  const passengerGroupRef = useRef(null);
  const sproutGroupRef = useRef(null);
  const boatRef = useRef(null);
  const sprayInstRef = useRef(null);
  const birdsRef = useRef(null);
  const cloudsRef = useRef(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const posVec = useMemo(() => new THREE.Vector3(), []);
  const progressRef = useRef(0);

  const busAnimRef = useRef({ active: false, start: 0, districtId: null });
  const sproutAnimRef = useRef({ active: false, start: 0, districtId: null });

  const carOffsets = useMemo(
    () => Array.from({ length: MAX_CARS }, (_, i) => i / MAX_CARS),
    []
  );

  useEffect(() => {
    if (!actionCue) return;
    if (actionCue.action === "add_bus") {
      busAnimRef.current = {
        active: true,
        start: performance.now(),
        districtId: actionCue.districtId,
      };
    } else if (actionCue.action === "plant_trees") {
      sproutAnimRef.current = {
        active: true,
        start: performance.now(),
        districtId: actionCue.districtId,
      };
    }
  }, [actionCue]);

  useFrame(({ clock }, delta) => {
    const districts = districtsRef.current || [];
    const avgTraffic =
      districts.length > 0
        ? districts.reduce((s, d) => s + d.traffic, 0) / districts.length
        : 30;
    const anyJam = districts.some((d) => d.activeEvent?.type === "TRAFFIC_JAM");
    const detailScale = detailLevel === "low" ? 0.5 : detailLevel === "medium" ? 0.75 : 1;

    // Periodic traffic light pause around central crossings
    const lightCycle = clock.elapsedTime % 10;
    const redLightPause = lightCycle > 7.5 && lightCycle < 9.0 ? 0.25 : 1;

    const busElapsed = busAnimRef.current.active
      ? (performance.now() - busAnimRef.current.start) / 1000
      : 99;
    if (busElapsed > 4.2) busAnimRef.current.active = false;

    const totalVehicles = Math.max(
      4,
      Math.min(
        MAX_CARS,
        Math.round((avgTraffic / 100) * MAX_CARS * detailScale) -
          (busAnimRef.current.active ? 5 : 0)
      )
    );

    const speed = anyJam
      ? 0.004
      : Math.max(0.018, 0.075 - (avgTraffic / 100) * 0.045) * redLightPause;

    if (!reducedMotion) {
      progressRef.current = (progressRef.current + delta * speed) % 1;
    }

    // Update Cars, Taxis & Trucks via instancing
    const updateVehicleBatch = (mesh, startIdx, stride) => {
      if (!mesh) return;
      let instIdx = 0;
      for (let i = startIdx; i < MAX_CARS; i += stride) {
        if (i >= totalVehicles) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          mesh.setMatrixAt(instIdx++, dummy.matrix);
          continue;
        }
        const queueCompression = anyJam ? 0.45 : avgTraffic > 65 ? 0.72 : 1;
        const t = (carOffsets[i] * queueCompression + progressRef.current) % 1;
        const rotY = sampleRoadLoop(t, posVec);
        dummy.position.set(posVec.x, posVec.y + 0.04, posVec.z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(instIdx++, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateVehicleBatch(carMeshRef.current, 0, 3);
    updateVehicleBatch(taxiMeshRef.current, 1, 3);
    updateVehicleBatch(truckMeshRef.current, 2, 3);

    // Update Pedestrians
    if (pedMeshRef.current) {
      const activePeds = detailLevel === "low" ? 6 : MAX_PEDS;
      for (let i = 0; i < MAX_PEDS; i++) {
        if (i >= activePeds) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          pedMeshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const path = PEDESTRIAN_PATHS[i % PEDESTRIAN_PATHS.length];
        const phase = reducedMotion ? i * 0.4 : clock.elapsedTime * 0.5 + i * 1.1;
        const offset = Math.sin(phase) * (path.len / 2);
        const px = path.axis === "x" ? path.cx + offset : path.cx;
        const pz = path.axis === "z" ? path.cz + offset : path.cz;
        dummy.position.set(px, 0.22, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pedMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      pedMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Add Bus animation (drives in, stops for passengers boarding, moves on)
    if (busRef.current && passengerGroupRef.current) {
      if (busAnimRef.current.active && !reducedMotion) {
        busRef.current.visible = true;
        // Ease progress with a 1.4s stop in the middle
        let u = busElapsed / 4.2;
        if (u > 0.35 && u < 0.65) {
          u = 0.35; // stopped for passengers to board
          passengerGroupRef.current.visible = true;
          const boardProg = (busElapsed - 4.2 * 0.35) / (4.2 * 0.3);
          passengerGroupRef.current.position.set(
            posVec.x,
            0.22,
            posVec.z + (1 - boardProg) * 0.55
          );
        } else {
          if (u >= 0.65) u = 0.35 + (u - 0.65) * 1.85;
          passengerGroupRef.current.visible = false;
        }
        const rotY = sampleRoadLoop(u % 1, posVec);
        busRef.current.position.set(posVec.x, posVec.y + 0.09, posVec.z);
        busRef.current.rotation.set(0, rotY, 0);
      } else {
        busRef.current.visible = false;
        passengerGroupRef.current.visible = false;
      }
    }

    // Plant Trees animation (saplings sprout and leaves burst)
    if (sproutGroupRef.current) {
      const spElapsed = sproutAnimRef.current.active
        ? (performance.now() - sproutAnimRef.current.start) / 1000
        : 99;
      if (sproutAnimRef.current.active && spElapsed < 2.6 && !reducedMotion) {
        sproutGroupRef.current.visible = true;
        const center = DISTRICT_CENTERS[sproutAnimRef.current.districtId] || [0, 0, 0];
        sproutGroupRef.current.position.set(center[0], 0.14, center[2]);
        const growth = Math.min(1.15, spElapsed * 1.25);
        sproutGroupRef.current.scale.set(growth, growth, growth);
      } else {
        sproutAnimRef.current.active = false;
        sproutGroupRef.current.visible = false;
      }
    }

    // Riverboat cruising along winding river, floating on Gerstner waves
    let bx = 1.5;
    let bz = zRiver(1.5);
    let fwdX = 1;
    let fwdZ = Math.cos(1.5 * 0.34) * 0.34 * 0.65;
    const tNow = reducedMotion ? 0 : clock.elapsedTime;
    if (boatRef.current) {
      bx = reducedMotion ? 1.5 : ((clock.elapsedTime * 0.85) % 17) - 8.5;
      bz = zRiver(bx);
      fwdZ = Math.cos(bx * 0.34) * 0.34 * 0.65;
      const surf = sampleGerstnerSurface(bx, bz, tNow);
      boatRef.current.position.set(bx, surf.y + 0.045, bz);
      boatRef.current.rotation.set(surf.pitch, -Math.atan2(fwdZ, fwdX), surf.roll);
      if (boatStateRef) {
        boatStateRef.current = { x: bx, z: bz, dx: fwdX, dz: fwdZ };
      }
    }

    // Pooled spray particles at the weir (0..23) and behind the boat (24..47)
    if (sprayInstRef.current) {
      const showSpray = !reducedMotion && detailLevel !== "low";
      sprayInstRef.current.visible = showSpray;
      if (showSpray) {
        const weirZ = zRiver(WEIR_X);
        const fLen = Math.hypot(fwdX, fwdZ) || 1;
        const nfx = fwdX / fLen;
        const nfz = fwdZ / fLen;
        const rightX = -nfz;
        const rightZ = nfx;

        for (let i = 0; i < MAX_SPRAY; i++) {
          const isWeir = i < 24;
          const idx = isWeir ? i : i - 24;
          const life = (clock.elapsedTime * (isWeir ? 1.65 : 2.1) + idx * 0.13) % 1;
          if (isWeir) {
            const span = ((idx % 12) / 11 - 0.5) * 1.48;
            const px = WEIR_X + 0.12 + life * 0.42;
            const pz = weirZ + span + Math.sin(idx * 2.1 + clock.elapsedTime) * 0.06;
            const py = -0.02 + Math.sin(life * Math.PI) * 0.14;
            dummy.position.set(px, py, pz);
          } else {
            const side = idx % 2 === 0 ? 1 : -1;
            const px = bx - nfx * (0.28 + life * 0.65) + rightX * side * (0.06 + life * 0.18);
            const pz = bz - nfz * (0.28 + life * 0.65) + rightZ * side * (0.06 + life * 0.18);
            const py = -0.03 + Math.sin(life * Math.PI) * 0.09;
            dummy.position.set(px, py, pz);
          }
          const sc = (1 - life * 0.65) * 0.9;
          dummy.scale.setScalar(sc);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          sprayInstRef.current.setMatrixAt(i, dummy.matrix);
        }
        sprayInstRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Circling Birds
    if (birdsRef.current) {
      birdsRef.current.visible = detailLevel === "high";
      if (!reducedMotion && detailLevel === "high") {
        birdsRef.current.rotation.y = clock.elapsedTime * 0.35;
      }
    }

    // Drifting Clouds
    if (cloudsRef.current) {
      cloudsRef.current.visible = detailLevel === "high";
      if (!reducedMotion && detailLevel === "high") {
        cloudsRef.current.children.forEach((c, i) => {
          c.position.x = (((clock.elapsedTime * 0.28 + i * 6.5) % 20) - 10);
        });
      }
    }
  });

  return (
    <group>
      {/* Instanced Vehicles */}
      <instancedMesh ref={carMeshRef} args={[null, null, 8]} castShadow>
        <boxGeometry args={[0.22, 0.12, 0.38]} />
        <meshStandardMaterial color="#457B9D" roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={taxiMeshRef} args={[null, null, 8]} castShadow>
        <boxGeometry args={[0.22, 0.12, 0.38]} />
        <meshStandardMaterial color="#E2B659" roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={truckMeshRef} args={[null, null, 8]} castShadow>
        <boxGeometry args={[0.26, 0.18, 0.52]} />
        <meshStandardMaterial color="#C86D51" roughness={0.65} />
      </instancedMesh>

      {/* Instanced Walking People */}
      <instancedMesh ref={pedMeshRef} args={[null, null, MAX_PEDS]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.2, 6]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </instancedMesh>

      {/* Action Bus + Boarding Passengers */}
      <mesh ref={busRef} visible={false} castShadow>
        <boxGeometry args={[0.3, 0.24, 0.72]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.4} />
      </mesh>
      <group ref={passengerGroupRef} visible={false}>
        <mesh position={[-0.12, 0, 0]} material={SHARED_MATS.coral}>
          <cylinderGeometry args={[0.04, 0.04, 0.18, 6]} />
        </mesh>
        <mesh position={[0.12, 0, 0.08]} material={SHARED_MATS.slateBlue}>
          <cylinderGeometry args={[0.04, 0.04, 0.18, 6]} />
        </mesh>
      </group>

      {/* Plant Trees Sprout Burst */}
      <group ref={sproutGroupRef} visible={false}>
        {[
          [-0.8, 0.4],
          [0.0, -0.5],
          [0.8, 0.3],
          [-0.3, 0.9],
        ].map(([sx, sz], i) => (
          <group key={i} position={[sx, 0, sz]}>
            <mesh position={[0, 0.15, 0]} material={SHARED_MATS.trunkWood}>
              <cylinderGeometry args={[0.04, 0.05, 0.3, 6]} />
            </mesh>
            <mesh position={[0, 0.42, 0]} material={SHARED_MATS.leafMid} castShadow>
              <coneGeometry args={[0.26, 0.55, 6]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Riverboat */}
      <group ref={boatRef} position={[1.5, 0.02, 0]}>
        <mesh material={SHARED_MATS.cream} castShadow>
          <boxGeometry args={[0.52, 0.12, 0.22]} />
        </mesh>
        <mesh position={[-0.06, 0.1, 0]} material={SHARED_MATS.coral} castShadow>
          <boxGeometry args={[0.22, 0.1, 0.16]} />
        </mesh>
      </group>

      {/* Pooled spray droplets at weir & behind boat */}
      <instancedMesh ref={sprayInstRef} args={[null, null, MAX_SPRAY]}>
        <icosahedronGeometry args={[0.032, 0]} />
        <meshStandardMaterial color="#F8FAFC" transparent opacity={0.82} roughness={0.35} />
      </instancedMesh>

      {/* Circling Birds */}
      <group ref={birdsRef} position={[2.5, 4.4, 2.5]}>
        {[0, 1, 2].map((i) => {
          const ang = (i * Math.PI * 2) / 3;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 2.2, i * 0.2, Math.sin(ang) * 2.2]}
              rotation={[0, -ang, 0]}
              material={SHARED_MATS.metalDark}
            >
              <boxGeometry args={[0.18, 0.02, 0.06]} />
            </mesh>
          );
        })}
      </group>

      {/* Drifting Low-Poly Clouds */}
      <group ref={cloudsRef} position={[0, 6.2, -2]}>
        {[
          [-5, 0.4, -2],
          [1, 0.8, 1.5],
          [6, 0.2, -1],
        ].map(([cx, cy, cz], i) => (
          <group key={i} position={[cx, cy, cz]}>
            <mesh position={[0, 0, 0]} material={SHARED_MATS.cream}>
              <dodecahedronGeometry args={[0.55, 0]} />
            </mesh>
            <mesh position={[0.45, -0.08, 0.1]} material={SHARED_MATS.cream}>
              <dodecahedronGeometry args={[0.4, 0]} />
            </mesh>
            <mesh position={[-0.45, -0.1, -0.05]} material={SHARED_MATS.cream}>
              <dodecahedronGeometry args={[0.38, 0]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
