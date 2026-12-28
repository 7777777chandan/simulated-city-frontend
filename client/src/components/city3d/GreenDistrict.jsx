import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { createLathe, makeBox, mergeStaticGeometries } from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

export function GreenDistrict({
  position = [3.9, 0.1, 4.9],
  pollution = 10,
  powerOn = true,
  reducedMotion = false,
  onSelect,
}) {
  const turbine1Ref = useRef(null);
  const turbine2Ref = useRef(null);
  const treesGroupRef = useRef(null);
  const fountainRef = useRef(null);

  // Dull factor when pollution rises or power is off
  const dullness = !powerOn ? 0.65 : Math.min(0.55, (pollution / 100) * 0.6);
  const leafColor = useMemo(() => {
    const fresh = new THREE.Color(PALETTE.leafMid);
    const dull = new THREE.Color("#8B8E78");
    return fresh.lerp(dull, dullness).getStyle();
  }, [dullness]);

  const waterColor = useMemo(() => {
    const fresh = new THREE.Color(PALETTE.waterHighlight);
    const dull = new THREE.Color("#6B7E7A");
    return fresh.lerp(dull, dullness).getStyle();
  }, [dullness]);

  const { pathGeom, benchGeom, clarifierGeom, turbineTowerGeom } = useMemo(() => {
    const paths = [
      makeBox(5.6, 0.025, 0.34, 0, 0.02, 0),
      makeBox(0.34, 0.025, 3.8, 0, 0.02, 0),
    ];
    const benches = [];
    const benchPositions = [
      [-1.1, 0.32],
      [1.1, 0.32],
      [0.35, -1.1],
      [-0.35, 1.1],
    ];
    for (const [bx, bz] of benchPositions) {
      benches.push(makeBox(0.36, 0.08, 0.14, bx, 0.08, bz));
    }

    const clarifier = createLathe(
      [
        [0.44, 0],
        [0.44, 0.18],
        [0.38, 0.18],
        [0.38, 0.06],
        [0.01, 0.06],
      ],
      16
    );

    const turbineTower = createLathe(
      [
        [0.08, 0],
        [0.055, 0.9],
        [0.04, 1.68],
        [0.01, 1.72],
      ],
      10
    );

    return {
      pathGeom: mergeStaticGeometries(paths),
      benchGeom: mergeStaticGeometries(benches),
      clarifierGeom: clarifier,
      turbineTowerGeom: turbineTower,
    };
  }, []);

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;
    if (powerOn) {
      if (turbine1Ref.current) turbine1Ref.current.rotation.z -= delta * 2.2;
      if (turbine2Ref.current) turbine2Ref.current.rotation.z -= delta * 1.9;
      if (fountainRef.current) {
        const s = 0.85 + Math.sin(clock.elapsedTime * 4) * 0.15;
        fountainRef.current.scale.set(1, s, 1);
      }
    }
    if (treesGroupRef.current) {
      const sway = Math.sin(clock.elapsedTime * 1.2) * 0.035;
      treesGroupRef.current.rotation.z = sway;
    }
  });

  const trees = [
    { x: -2.55, z: 0.1, type: "pine", scale: 1.0 },
    { x: -1.2, z: -1.45, type: "round", scale: 0.9 },
    { x: -2.3, z: 0.95, type: "round", scale: 1.1 },
    { x: -1.4, z: 1.35, type: "pine", scale: 0.95 },
    { x: 1.2, z: -1.3, type: "pine", scale: 1.05 },
    { x: 2.3, z: -0.9, type: "round", scale: 0.9 },
    { x: 2.2, z: 1.3, type: "pine", scale: 1.1 },
  ];

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.("green");
      }}
    >
      {/* Lush lawn pad */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[6.35, 0.02, 4.35]} />
        <meshStandardMaterial color={powerOn ? "#B7D1A4" : "#B8C0C4"} roughness={0.92} />
      </mesh>

      {/* Gravel Park Paths & Benches */}
      <mesh geometry={pathGeom} material={SHARED_MATS.warmSand} receiveShadow />
      <mesh geometry={benchGeom} material={SHARED_MATS.trunkWood} castShadow />

      {/* Water Treatment Plant (North-West Green Zone near riverfront) */}
      <group position={[-2.15, 0.02, -1.28]}>
        <mesh position={[0, 0.02, 0]} material={SHARED_MATS.pavementCurb} receiveShadow>
          <boxGeometry args={[1.65, 0.04, 1.15]} />
        </mesh>
        {/* 2 Lathed Circular Clarifier Basins */}
        {[-0.42, 0.42].map((cx, i) => (
          <group key={i} position={[cx, 0.04, -0.1]}>
            <mesh geometry={clarifierGeom} material={SHARED_MATS.bridgeStone} castShadow receiveShadow />
            <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.37, 14]} />
              <meshStandardMaterial color={waterColor} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={SHARED_MATS.metalGrey}>
              <boxGeometry args={[0.78, 0.03, 0.07]} />
            </mesh>
          </group>
        ))}
        {/* Pump house */}
        <mesh position={[0, 0.18, 0.4]} material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb} castShadow>
          <boxGeometry args={[0.68, 0.28, 0.26]} />
        </mesh>
      </group>

      {/* Pond + Fountain */}
      <group position={[1.15, 0.03, 0.9]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1.05, 18]} />
          <meshStandardMaterial color={waterColor} roughness={0.28} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.06, 0]} material={SHARED_MATS.bridgeStone} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 0.12, 12]} />
        </mesh>
        <mesh ref={fountainRef} position={[0, 0.25, 0]}>
          <coneGeometry args={[0.14, 0.35, 8]} />
          <meshStandardMaterial color="#BAE6FD" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* Gazebo */}
      <group position={[-1.2, 0.02, -0.55]}>
        <mesh position={[0, 0.05, 0]} material={SHARED_MATS.bridgeStone} receiveShadow>
          <cylinderGeometry args={[0.52, 0.56, 0.1, 8]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const ang = (i * Math.PI) / 2 + Math.PI / 4;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.38, 0.32, Math.sin(ang) * 0.38]}
              material={SHARED_MATS.cream}
              castShadow
            >
              <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.68, 0]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey} castShadow>
          <coneGeometry args={[0.62, 0.36, 8]} />
        </mesh>
      </group>

      {/* Flower Beds */}
      {[
        [-0.55, 0.65, SHARED_MATS.coral],
        [0.55, -0.65, SHARED_MATS.mustard],
        [-2.0, 0.45, SHARED_MATS.coral],
      ].map(([fx, fz, mat], i) => (
        <mesh key={i} position={[fx, 0.06, fz]} material={powerOn ? mat : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.55, 0.08, 0.25]} />
        </mesh>
      ))}

      {/* Mixed Tree Types (Swaying gently) */}
      <group ref={treesGroupRef}>
        {trees.map((t, i) => (
          <group key={i} position={[t.x, 0.02, t.z]} scale={t.scale}>
            <mesh position={[0, 0.18, 0]} material={SHARED_MATS.trunkWood} castShadow>
              <cylinderGeometry args={[0.05, 0.07, 0.36, 6]} />
            </mesh>
            {t.type === "pine" ? (
              <group>
                <mesh position={[0, 0.5, 0]} castShadow>
                  <coneGeometry args={[0.32, 0.55, 7]} />
                  <meshStandardMaterial color={leafColor} roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.78, 0]} castShadow>
                  <coneGeometry args={[0.22, 0.45, 7]} />
                  <meshStandardMaterial color={leafColor} roughness={0.85} />
                </mesh>
              </group>
            ) : (
              <mesh position={[0, 0.52, 0]} castShadow>
                <dodecahedronGeometry args={[0.28, 0]} />
                <meshStandardMaterial color={leafColor} roughness={0.85} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* 2 Lathed Wind Turbines (stop when powerOn is false) */}
      {[
        { pos: [2.35, 0.02, -1.45], ref: turbine1Ref },
        { pos: [2.55, 0.02, 0.15], ref: turbine2Ref },
      ].map((tb, idx) => (
        <group key={idx} position={tb.pos}>
          <mesh geometry={turbineTowerGeom} material={SHARED_MATS.cream} castShadow />
          <mesh position={[0, 1.66, 0.02]} material={SHARED_MATS.cream} castShadow>
            <boxGeometry args={[0.1, 0.1, 0.18]} />
          </mesh>
          <group ref={tb.ref} position={[0, 1.66, 0.11]}>
            {[0, 1, 2].map((b) => (
              <mesh key={b} rotation={[0, 0, (b * 2 * Math.PI) / 3]} material={SHARED_MATS.cream} castShadow>
                <boxGeometry args={[0.07, 0.58, 0.02]} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

