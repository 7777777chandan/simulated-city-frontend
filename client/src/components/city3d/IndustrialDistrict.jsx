import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  createBevelBox,
  createCatenaryTube,
  createLathe,
  makeBox,
  makeCylinder,
  mergeStaticGeometries,
} from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

const CONTAINER_SPECS = [
  { pos: [-0.48, 0.19, -0.22], color: PALETTE.coral },
  { pos: [-0.48, 0.19, 0.18], color: PALETTE.slateBlue },
  { pos: [-0.48, 0.53, -0.02], color: PALETTE.mustard },
  { pos: [0.38, 0.19, -0.22], color: PALETTE.terracotta },
  { pos: [0.38, 0.19, 0.18], color: PALETTE.slateBlue },
  { pos: [0.38, 0.53, 0.18], color: PALETTE.coral },
];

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
  const containerInstRef = useRef(null);
  const litShare = powerOn ? Math.max(0.2, power / 100) : 0;

  const {
    boxGeom,
    pipeGeom,
    coolingTowerGeom,
    tankBodyGeom,
    powerLineGeom,
    containerGeom,
    portQuayGeom,
  } = useMemo(() => {
    const boxes = createBevelBox(1, 1, 1, 0.03);

    // Multi-tier steel pipe racks + tube pipelines connecting factory, cooling tower & storage tanks
    const pipes = [];
    // Support bents
    for (const px of [-0.65, 0.05, 0.75]) {
      pipes.push(makeBox(0.06, 0.92, 0.06, px, 0.46, -0.68));
      pipes.push(makeBox(0.06, 0.92, 0.06, px, 0.46, -0.42));
      pipes.push(makeBox(0.06, 0.05, 0.34, px, 0.88, -0.55));
      pipes.push(makeBox(0.06, 0.05, 0.34, px, 0.62, -0.55));
    }
    // Curved tube pipelines
    const pipePath1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.15, 0.88, -0.62),
      new THREE.Vector3(0.0, 0.9, -0.62),
      new THREE.Vector3(0.95, 0.9, -0.62),
      new THREE.Vector3(0.95, 0.65, -0.95),
    ]);
    const pipePath2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.15, 0.64, -0.48),
      new THREE.Vector3(0.35, 0.64, -0.48),
      new THREE.Vector3(0.35, 0.64, 0.15),
    ]);
    pipes.push(new THREE.TubeGeometry(pipePath1, 16, 0.045, 6, false));
    pipes.push(new THREE.TubeGeometry(pipePath2, 14, 0.038, 6, false));

    // Lathed hyperbolic cooling tower for the power plant
    const coolingTower = createLathe(
      [
        [0.44, 0],
        [0.36, 0.35],
        [0.29, 0.72],
        [0.31, 1.05],
        [0.34, 1.24],
        [0.3, 1.24],
      ],
      16
    );

    // Lathed domed storage tank
    const tankBody = createLathe(
      [
        [0.01, 0],
        [0.3, 0],
        [0.3, 0.88],
        [0.25, 0.99],
        [0.14, 1.06],
        [0.01, 1.08],
      ],
      14
    );

    // Substation pylons & sagging catenary wires feeding north to cross-river pylon (world x=-1.55 -> local x=2.35)
    const lines = [
      makeBox(0.1, 1.15, 0.1, 2.35, 0.58, -1.45),
      makeBox(0.55, 0.05, 0.05, 2.35, 1.08, -1.45),
      makeBox(0.1, 1.05, 0.1, 2.35, 0.52, -0.05),
      makeBox(0.55, 0.05, 0.05, 2.35, 0.98, -0.05),
      // Sagging catenary power wires
      createCatenaryTube([2.15, 1.08, -1.45], [2.15, 0.98, -0.05], 0.14, 0.012, 10, 4),
      createCatenaryTube([2.35, 1.08, -1.45], [2.35, 0.98, -0.05], 0.14, 0.012, 10, 4),
      createCatenaryTube([2.55, 1.08, -1.45], [2.55, 0.98, -0.05], 0.14, 0.012, 10, 4),
      // Wire to substation transformer
      createCatenaryTube([2.15, 0.98, -0.05], [2.0, 0.52, -0.75], 0.08, 0.011, 8, 4),
    ];
    // Ceramic insulator bushings on substation
    for (const bx of [1.95, 2.1, 2.25]) {
      lines.push(makeCylinder(0.025, 0.035, 0.18, 6, bx, 0.52, -1.25));
    }

    // Port quay apron & bollards
    const portQuay = mergeStaticGeometries([
      makeBox(2.2, 0.08, 1.35, 0.35, 0.04, 1.25),
      makeCylinder(0.035, 0.04, 0.12, 6, -0.6, 0.12, 0.68),
      makeCylinder(0.035, 0.04, 0.12, 6, 0.35, 0.12, 0.68),
      makeCylinder(0.035, 0.04, 0.12, 6, 1.3, 0.12, 0.68),
    ]);

    return {
      boxGeom: boxes,
      pipeGeom: mergeStaticGeometries(pipes),
      coolingTowerGeom: coolingTower,
      tankBodyGeom: tankBody,
      powerLineGeom: mergeStaticGeometries(lines),
      containerGeom: createBevelBox(0.72, 0.32, 0.32, 0.015),
      portQuayGeom: portQuay,
    };
  }, []);

  useEffect(() => {
    const mesh = containerInstRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    CONTAINER_SPECS.forEach((c, i) => {
      dummy.position.set(...c.pos);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.set(powerOn ? c.color : "#94A3B8");
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [powerOn]);

  useFrame(({ clock }) => {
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

      {/* Main Power Plant Turbine Hall with Sawtooth Roof & Panel Trim */}
      <group position={[-1.65, 0.02, -0.85]}>
        <mesh
          position={[0, 0.55, 0]}
          scale={[2.15, 1.1, 1.6]}
          geometry={boxGeom}
          material={powerOn ? SHARED_MATS.warmSand : SHARED_MATS.pavementCurb}
          castShadow
          receiveShadow
        />
        {/* 3 Sawtooth roof ridges */}
        {[-0.62, 0, 0.62].map((rx, i) => (
          <mesh key={i} position={[rx, 1.24, 0]} rotation={[0, 0, 0.32]} material={powerOn ? SHARED_MATS.slateBlue : SHARED_MATS.metalGrey} castShadow>
            <boxGeometry args={[0.58, 0.26, 1.62]} />
          </mesh>
        ))}
        {/* Power plant windows */}
        {[-0.65, 0, 0.65].map((wx, i) => (
          <mesh key={i} position={[wx, 0.62, 0.81]}>
            <boxGeometry args={[0.36, 0.28, 0.02]} />
            <meshStandardMaterial
              color={powerOn && litShare > 0.2 ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
              emissive={powerOn && litShare > 0.2 ? "#F59E0B" : "#000000"}
              emissiveIntensity={isEvening ? 0.85 : 0.4}
            />
          </mesh>
        ))}

        {/* Striped Chimneys */}
        {[-0.7, -0.18].map((cx, ci) => (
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
        <group ref={smokeGroupRef} position={[-0.18, 0, -0.45]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i}>
              <dodecahedronGeometry args={[0.36, 0]} />
              <meshStandardMaterial color="#64748B" transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Lathed Hyperbolic Cooling Tower */}
      <mesh
        position={[-0.12, 0.02, -1.25]}
        geometry={coolingTowerGeom}
        material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb}
        castShadow
        receiveShadow
      />

      {/* Lathed Domed Storage Tanks + Tube Pipe Racks */}
      <group position={[0.92, 0.02, -1.05]}>
        {[-0.36, 0.36].map((tx, i) => (
          <mesh
            key={i}
            position={[tx, 0, 0]}
            geometry={tankBodyGeom}
            material={SHARED_MATS.cream}
            castShadow
            receiveShadow
          />
        ))}
      </group>
      <mesh geometry={pipeGeom} material={SHARED_MATS.metalGrey} castShadow />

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
        {[-0.45, 0.45].map((dx, i) => (
          <mesh key={i} position={[dx, 0.25, 0.64]} material={SHARED_MATS.metalDark}>
            <boxGeometry args={[0.45, 0.48, 0.03]} />
          </mesh>
        ))}
      </group>

      {/* Port Quay + Instanced Shipping Containers */}
      <mesh geometry={portQuayGeom} material={SHARED_MATS.bridgeStone} receiveShadow />
      <group position={[0.35, 0.06, 1.25]}>
        <instancedMesh
          ref={containerInstRef}
          args={[containerGeom, undefined, CONTAINER_SPECS.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial roughness={0.78} metalness={0.08} />
        </instancedMesh>
      </group>

      {/* Rotating Port Gantry Crane */}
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

      {/* Substation with Transformers, Bushings & Pylons with Sagging Wires */}
      <group position={[2.1, 0.02, -1.25]}>
        <mesh position={[0, 0.22, 0]} material={SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.68, 0.42, 0.62]} />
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

