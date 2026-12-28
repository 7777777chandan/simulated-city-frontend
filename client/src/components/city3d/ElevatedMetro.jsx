import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createArchTube, createBevelBox, makeBox, mergeStaticGeometries } from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

const PIER_XS = [-7.0, -4.8, -2.6, -1.25, 1.25, 2.6, 4.8, 7.0];

export function ElevatedMetro({
  powerOn = true,
  isEvening = false,
  reducedMotion = false,
  detailLevel = "high",
}) {
  const trainRef = useRef(null);
  const pierInstRef = useRef(null);
  const trainPosRef = useRef(-5.5);

  const { viaductGeom, railGeom, stationCanopyGeom, carGeom, pierGeom } = useMemo(() => {
    // Concrete viaduct girder along z = -2.52, y = 0.98
    const viaduct = [makeBox(16.8, 0.14, 0.56, 0, 0.98, -2.52)];
    // Raised station platforms on both sides at x = 0
    viaduct.push(makeBox(2.5, 0.1, 0.34, 0, 1.07, -2.84));
    viaduct.push(makeBox(0.32, 0.96, 0.32, -1.05, 0.52, -2.84)); // stairwell tower

    // Dual steel rails
    const rails = [
      makeBox(16.8, 0.03, 0.04, 0, 1.065, -2.62),
      makeBox(16.8, 0.03, 0.04, 0, 1.065, -2.42),
    ];

    // Station arched ribs + canopy trim
    const canopyParts = [makeBox(2.4, 0.05, 0.85, 0, 1.56, -2.62)];
    if (detailLevel !== "low") {
      for (const rx of [-1.05, -0.35, 0.35, 1.05]) {
        canopyParts.push(createArchTube([rx, 1.08, -2.98], [rx, 1.08, -2.25], 0.48, 0.025, 10, 5));
      }
    }

    // Single T-pier geometry for instancing
    const pier = mergeStaticGeometries([
      makeBox(0.24, 0.92, 0.24, 0, 0.46, 0),
      makeBox(0.28, 0.12, 0.68, 0, 0.88, 0),
    ]);

    return {
      viaductGeom: mergeStaticGeometries(viaduct),
      railGeom: mergeStaticGeometries(rails),
      stationCanopyGeom: mergeStaticGeometries(canopyParts),
      carGeom: createBevelBox(0.68, 0.24, 0.28, 0.03),
      pierGeom: pier,
    };
  }, [detailLevel]);

  // Populate instanced viaduct piers
  useEffect(() => {
    const mesh = pierInstRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    PIER_XS.forEach((px, i) => {
      dummy.position.set(px, 0.06, -2.52);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    if (!trainRef.current) return;
    if (reducedMotion || !powerOn) return;

    // Ping-pong along [-7.2, 7.2] with brief station dwell near x = 0
    const cycle = (clock.elapsedTime * 0.11) % 2;
    const rawPhase = cycle <= 1 ? cycle : 2 - cycle;
    const distCenter = Math.abs(rawPhase - 0.5);
    let smoothPhase = rawPhase;
    if (distCenter < 0.08) {
      smoothPhase = 0.5;
    } else if (rawPhase < 0.5) {
      smoothPhase = (rawPhase / 0.42) * 0.5;
    } else {
      smoothPhase = 0.5 + ((rawPhase - 0.58) / 0.42) * 0.5;
    }
    const xPos = -7.2 + smoothPhase * 14.4;
    trainPosRef.current = xPos;
    trainRef.current.position.x = xPos;
  });

  return (
    <group>
      {/* Viaduct & Station platform */}
      <mesh geometry={viaductGeom} material={SHARED_MATS.bridgeStone} castShadow receiveShadow />
      <mesh geometry={railGeom} material={SHARED_MATS.metalDark} />
      <mesh geometry={stationCanopyGeom} material={SHARED_MATS.slateBlue} castShadow />

      {/* Instanced T-piers */}
      <instancedMesh
        ref={pierInstRef}
        args={[pierGeom, SHARED_MATS.bridgeStone, PIER_XS.length]}
        castShadow
        receiveShadow
      />

      {/* Station platform light strip */}
      <mesh position={[0, 1.51, -2.62]}>
        <boxGeometry args={[2.1, 0.03, 0.08]} />
        <meshStandardMaterial
          color={powerOn ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
          emissive={powerOn ? "#FBBF24" : "#000000"}
          emissiveIntensity={powerOn ? (isEvening ? 0.9 : 0.35) : 0}
        />
      </mesh>

      {/* Moving 3-Car Articulated Metro Train */}
      <group ref={trainRef} position={[-5.5, 1.19, -2.52]}>
        {[-0.74, 0, 0.74].map((cx, idx) => (
          <group key={idx} position={[cx, 0, 0]}>
            <mesh
              geometry={carGeom}
              material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb}
              castShadow
            />
            {/* Coral accent stripe */}
            <mesh position={[0, -0.02, 0]} material={powerOn ? SHARED_MATS.coral : SHARED_MATS.metalGrey}>
              <boxGeometry args={[0.69, 0.05, 0.285]} />
            </mesh>
            {/* Lit passenger windows */}
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[0.52, 0.07, 0.286]} />
              <meshStandardMaterial
                color={powerOn ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
                emissive={powerOn ? "#FBBF24" : "#000000"}
                emissiveIntensity={powerOn ? (isEvening ? 0.95 : 0.35) : 0}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
