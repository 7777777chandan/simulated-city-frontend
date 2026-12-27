import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { createBevelBox, makeBox, mergeStaticGeometries } from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

export function IndustrialDistrict({
  position = [-3.9, 0.1, 4.9],
  power = 80,
  pollution = 75,
  powerOn = true,
  reducedMotion = false,
  isEvening = false,
  onSelect,
}) {
  const craneRef = useRef(null);
  const smokeGroupRef = useRef(null);
  const litShare = powerOn ? Math.max(0.2, power / 100) : 0;

  const { boxGeom, pipeGeom, tankGeom, powerLineGeom } = useMemo(() => {
    const boxes = createBevelBox(1, 1, 1, 0.03);

    // Overhead pipes connecting factory to storage tanks
    const pipes = [
      makeBox(1.8, 0.08, 0.08, -0.3, 0.85, -0.55),
      makeBox(0.08, 0.85, 0.08, -1.15, 0.45, -0.55),
      makeBox(0.08, 0.85, 0.08, 0.55, 0.45, -0.55),
      makeBox(0.08, 0.08, 1.1, 0.55, 0.85, 0.0),
    ];

    // Substation & power line pylons
    const lines = [
      // Pylon 1 & 2
      makeBox(0.1, 0.95, 0.1, 2.35, 0.48, -1.35),
      makeBox(0.45, 0.05, 0.05, 2.35, 0.88, -1.35),
      makeBox(0.1, 0.95, 0.1, 2.35, 0.48, 0.15),
      makeBox(0.45, 0.05, 0.05, 2.35, 0.88, 0.15),
      // Wire spans
      makeBox(0.02, 0.02, 1.5, 2.2, 0.88, -0.6),
      makeBox(0.02, 0.02, 1.5, 2.5, 0.88, -0.6),
    ];

    // Tanks
    const tanks = [
      makeBox(0.04, 0.04, 0.04, 0, 0.02, 0), // dummy minimal anchor
    ];

    return {
      boxGeom: boxes,
      pipeGeom: mergeStaticGeometries(pipes),
      tankGeom: mergeStaticGeometries(tanks),
      powerLineGeom: mergeStaticGeometries(lines),
    };
  }, []);

  useFrame(({ clock }, delta) => {
    if (reducedMotion || !powerOn) return;
    if (craneRef.current) {
      craneRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.45) * 0.55;
    }
    if (smokeGroupRef.current) {
      const pNorm = Math.max(0.15, pollution / 100);
      smokeGroupRef.current.children.forEach((puff, idx) => {
        const cycle = (clock.elapsedTime * 0.45 + idx * 0.33) % 1;
        puff.position.y = 1.9 + cycle * 1.35;
        puff.position.x = cycle * 0.35;
        const s = (0.25 + cycle * 0.55) * pNorm;
        puff.scale.setScalar(s);
        puff.visible = powerOn && pollution > 15;
      });
      void delta;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.("industrial");
      }}
    >
      {/* Concrete yard pad */}
      <mesh position={[0, 0.01, 0]} material={SHARED_MATS.pavementCurb} receiveShadow>
        <boxGeometry args={[6.35, 0.02, 4.35]} />
      </mesh>

      {/* Main Factory with Sawtooth Roof */}
      <group position={[-1.55, 0.02, -0.85]}>
        <mesh
          position={[0, 0.55, 0]}
          scale={[2.25, 1.1, 1.65]}
          geometry={boxGeom}
          material={powerOn ? SHARED_MATS.warmSand : SHARED_MATS.pavementCurb}
          castShadow
          receiveShadow
        />
        {/* 3 Sawtooth roof ridges */}
        {[-0.65, 0, 0.65].map((rx, i) => (
          <mesh key={i} position={[rx, 1.24, 0]} rotation={[0, 0, 0.32]} material={powerOn ? SHARED_MATS.slateBlue : SHARED_MATS.metalGrey} castShadow>
            <boxGeometry args={[0.62, 0.28, 1.68]} />
          </mesh>
        ))}
        {/* Factory windows */}
        {[-0.7, 0, 0.7].map((wx, i) => (
          <mesh key={i} position={[wx, 0.62, 0.84]}>
            <boxGeometry args={[0.38, 0.28, 0.02]} />
            <meshStandardMaterial
              color={powerOn && litShare > 0.2 ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
              emissive={powerOn && litShare > 0.2 ? "#F59E0B" : "#000000"}
              emissiveIntensity={isEvening ? 0.85 : 0.4}
            />
          </mesh>
        ))}

        {/* Striped Chimneys */}
        {[-0.75, -0.2].map((cx, ci) => (
          <group key={ci} position={[cx, 1.15, -0.45]}>
            <mesh position={[0, 0.45, 0]} material={SHARED_MATS.metalGrey} castShadow>
              <cylinderGeometry args={[0.14, 0.19, 0.9, 10]} />
            </mesh>
            <mesh position={[0, 0.75, 0]} material={powerOn ? SHARED_MATS.coral : SHARED_MATS.metalDark}>
              <cylinderGeometry args={[0.148, 0.155, 0.18, 10]} />
            </mesh>
          </group>
        ))}

        {/* Animated chimney smoke puffs */}
        <group ref={smokeGroupRef} position={[-0.2, 0, -0.45]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i}>
              <dodecahedronGeometry args={[0.36, 0]} />
              <meshStandardMaterial color="#64748B" transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Storage Tanks + Pipes */}
      <group position={[0.65, 0.02, -0.95]}>
        {[-0.35, 0.35].map((tx, i) => (
          <group key={i} position={[tx, 0, 0]}>
            <mesh position={[0, 0.48, 0]} material={SHARED_MATS.cream} castShadow>
              <cylinderGeometry args={[0.3, 0.3, 0.96, 12]} />
            </mesh>
            <mesh position={[0, 0.96, 0]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey}>
              <cylinderGeometry args={[0.31, 0.31, 0.08, 12]} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh geometry={pipeGeom} material={SHARED_MATS.metalGrey} castShadow />
      <mesh geometry={tankGeom} material={SHARED_MATS.metalGrey} />

      {/* Warehouse (bottom-left) */}
      <group position={[-1.75, 0.02, 1.15]}>
        <mesh
          position={[0, 0.4, 0]}
          scale={[1.85, 0.8, 1.25]}
          geometry={boxGeom}
          material={powerOn ? SHARED_MATS.pastelBlueWall : SHARED_MATS.pavementCurb}
          castShadow
          receiveShadow
        />
        <mesh position={[0, 0.84, 0]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[1.92, 0.1, 1.32]} />
        </mesh>
        {/* Loading bay doors */}
        {[-0.45, 0.45].map((dx, i) => (
          <mesh key={i} position={[dx, 0.25, 0.64]} material={SHARED_MATS.metalDark}>
            <boxGeometry args={[0.45, 0.48, 0.03]} />
          </mesh>
        ))}
      </group>

      {/* Shipping Containers + Parked Delivery Trucks */}
      <group position={[0.35, 0.02, 1.25]}>
        <mesh position={[-0.45, 0.18, -0.2]} material={powerOn ? SHARED_MATS.coral : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.75, 0.34, 0.34]} />
        </mesh>
        <mesh position={[-0.45, 0.18, 0.22]} material={powerOn ? SHARED_MATS.slateBlue : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.75, 0.34, 0.34]} />
        </mesh>
        <mesh position={[-0.45, 0.52, 0.01]} material={powerOn ? SHARED_MATS.mustard : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.75, 0.34, 0.34]} />
        </mesh>
        {/* Parked truck */}
        <group position={[0.55, 0, 0.2]}>
          <mesh position={[0, 0.2, 0]} material={SHARED_MATS.cream} castShadow>
            <boxGeometry args={[0.62, 0.32, 0.3]} />
          </mesh>
          <mesh position={[0.38, 0.16, 0]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey} castShadow>
            <boxGeometry args={[0.24, 0.24, 0.28]} />
          </mesh>
        </group>
      </group>

      {/* Rotating Crane */}
      <group position={[1.55, 0.02, 1.05]}>
        <mesh position={[0, 0.8, 0]} material={powerOn ? SHARED_MATS.mustard : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.16, 1.6, 0.16]} />
        </mesh>
        <group ref={craneRef} position={[0, 1.55, 0]}>
          <mesh position={[0.45, 0, 0]} material={powerOn ? SHARED_MATS.mustard : SHARED_MATS.metalGrey} castShadow>
            <boxGeometry args={[1.45, 0.12, 0.14]} />
          </mesh>
          <mesh position={[0.95, -0.35, 0]} material={SHARED_MATS.metalDark}>
            <cylinderGeometry args={[0.015, 0.015, 0.65, 6]} />
          </mesh>
        </group>
      </group>

      {/* Substation & Power lines */}
      <group position={[2.1, 0.02, -1.3]}>
        <mesh position={[0, 0.22, 0]} material={SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.65, 0.42, 0.6]} />
        </mesh>
        <mesh position={[0, 0.46, 0]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial
            color={powerOn ? "#F59E0B" : "#64748B"}
            emissive={powerOn ? "#F59E0B" : "#000000"}
            emissiveIntensity={0.8}
          />
        </mesh>
      </group>
      <mesh geometry={powerLineGeom} material={SHARED_MATS.metalDark} castShadow />
    </group>
  );
}
