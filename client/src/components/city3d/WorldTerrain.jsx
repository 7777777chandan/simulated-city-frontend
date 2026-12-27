import { useMemo } from "react";
import * as THREE from "three";
import { makeBox, makeCylinder, mergeStaticGeometries } from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

export const ISLAND_HALF = 9.5;

export const DISTRICT_CENTERS = {
  residential: [-3.9, 0, -4.9],
  commercial: [3.9, 0, -4.9],
  industrial: [-3.9, 0, 4.9],
  green: [3.9, 0, 4.9],
};

// River meanders East-West around z = 0
export function zRiver(x) {
  return Math.sin(x * 0.34) * 0.65;
}

function getTerrainHeight(x, z) {
  const dist = Math.abs(z - zRiver(x));
  if (dist <= 0.72) return -0.34;
  if (dist < 1.28) {
    const t = (dist - 0.72) / (1.28 - 0.72);
    const smooth = t * t * (3 - 2 * t);
    return -0.34 + smooth * (0.06 - -0.34);
  }
  return 0.06;
}

function buildIslandTerrainGeometry() {
  const segs = 56;
  const size = ISLAND_HALF * 2;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(PALETTE.grass);
  const cPark = new THREE.Color(PALETTE.grassPark);
  const cBank = new THREE.Color(PALETTE.bankSoil);
  const cBed = new THREE.Color(PALETTE.riverBed);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const dist = Math.abs(z - zRiver(x));
    if (dist <= 0.78) {
      tmp.copy(cBed);
    } else if (dist < 1.28) {
      const t = (dist - 0.78) / 0.5;
      tmp.lerpColors(cBank, x > 0.5 && z > 2.0 ? cPark : cGrass, t);
    } else {
      tmp.copy(x > 0.5 && z > 2.0 ? cPark : cGrass);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds the 4 vertical soil cutaway edges tracing the exact terrain profile down to y = -0.72.
 */
function buildSoilSkirtGeometry() {
  const segs = 56;
  const step = (ISLAND_HALF * 2) / segs;
  const bottomY = -0.72;
  const midY = -0.24;

  const positions = [];
  const colors = [];
  const cTop = new THREE.Color(PALETTE.soilTop);
  const cDeep = new THREE.Color(PALETTE.soilDeep);

  const pushQuad = (x1, y1Top, z1, x2, y2Top, z2, yBot, colTop, colBot) => {
    positions.push(
      x1, y1Top, z1, x1, yBot, z1, x2, y2Top, z2,
      x2, y2Top, z2, x1, yBot, z1, x2, yBot, z2
    );
    colors.push(
      colTop.r, colTop.g, colTop.b,
      colBot.r, colBot.g, colBot.b,
      colTop.r, colTop.g, colTop.b,
      colTop.r, colTop.g, colTop.b,
      colBot.r, colBot.g, colBot.b,
      colBot.r, colBot.g, colBot.b
    );
  };

  for (let i = 0; i < segs; i++) {
    const a = -ISLAND_HALF + i * step;
    const b = a + step;

    // North edge (z = -ISLAND_HALF) facing -Z
    const yn1 = getTerrainHeight(b, -ISLAND_HALF);
    const yn2 = getTerrainHeight(a, -ISLAND_HALF);
    pushQuad(b, yn1, -ISLAND_HALF, a, yn2, -ISLAND_HALF, midY, cTop, cTop);
    pushQuad(b, midY, -ISLAND_HALF, a, midY, -ISLAND_HALF, bottomY, cDeep, cDeep);

    // South edge (z = +ISLAND_HALF) facing +Z
    const ys1 = getTerrainHeight(a, ISLAND_HALF);
    const ys2 = getTerrainHeight(b, ISLAND_HALF);
    pushQuad(a, ys1, ISLAND_HALF, b, ys2, ISLAND_HALF, midY, cTop, cTop);
    pushQuad(a, midY, ISLAND_HALF, b, midY, ISLAND_HALF, bottomY, cDeep, cDeep);

    // West edge (x = -ISLAND_HALF) facing -X
    const yw1 = getTerrainHeight(-ISLAND_HALF, a);
    const yw2 = getTerrainHeight(-ISLAND_HALF, b);
    pushQuad(-ISLAND_HALF, yw1, a, -ISLAND_HALF, yw2, b, midY, cTop, cTop);
    pushQuad(-ISLAND_HALF, midY, a, -ISLAND_HALF, midY, b, bottomY, cDeep, cDeep);

    // East edge (x = +ISLAND_HALF) facing +X
    const ye1 = getTerrainHeight(ISLAND_HALF, b);
    const ye2 = getTerrainHeight(ISLAND_HALF, a);
    pushQuad(ISLAND_HALF, ye1, b, ISLAND_HALF, ye2, a, midY, cTop, cTop);
    pushQuad(ISLAND_HALF, midY, b, ISLAND_HALF, midY, a, bottomY, cDeep, cDeep);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

function buildRiverWaterGeometry() {
  const segs = 48;
  const step = (ISLAND_HALF * 2 - 0.04) / segs;
  const halfW = 0.96;
  const positions = [];
  const y = -0.06;

  for (let i = 0; i < segs; i++) {
    const x1 = -ISLAND_HALF + 0.02 + i * step;
    const x2 = x1 + step;
    const z1 = zRiver(x1);
    const z2 = zRiver(x2);

    positions.push(
      x1, y, z1 - halfW,
      x1, y, z1 + halfW,
      x2, y, z2 - halfW,

      x2, y, z2 - halfW,
      x1, y, z1 + halfW,
      x2, y, z2 + halfW
    );
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.computeVertexNormals();
  return geom;
}

function Bridge({ x }) {
  const cz = zRiver(x);
  return (
    <group position={[x, 0, cz]}>
      {/* Bridge deck */}
      <mesh position={[0, 0.16, 0]} material={SHARED_MATS.bridgeStone} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.12, 3.05]} />
      </mesh>
      {/* Asphalt road strip over bridge */}
      <mesh position={[0, 0.225, 0]} material={SHARED_MATS.asphalt} receiveShadow>
        <boxGeometry args={[0.96, 0.02, 3.06]} />
      </mesh>
      {/* Stone piers */}
      <mesh position={[-0.45, -0.05, -0.75]} material={SHARED_MATS.bridgeStone} castShadow>
        <boxGeometry args={[0.25, 0.45, 0.35]} />
      </mesh>
      <mesh position={[0.45, -0.05, -0.75]} material={SHARED_MATS.bridgeStone} castShadow>
        <boxGeometry args={[0.25, 0.45, 0.35]} />
      </mesh>
      <mesh position={[-0.45, -0.05, 0.75]} material={SHARED_MATS.bridgeStone} castShadow>
        <boxGeometry args={[0.25, 0.45, 0.35]} />
      </mesh>
      <mesh position={[0.45, -0.05, 0.75]} material={SHARED_MATS.bridgeStone} castShadow>
        <boxGeometry args={[0.25, 0.45, 0.35]} />
      </mesh>
      {/* Side railings */}
      <mesh position={[-0.58, 0.3, 0]} material={SHARED_MATS.bridgeRail} castShadow>
        <boxGeometry args={[0.08, 0.16, 3.0]} />
      </mesh>
      <mesh position={[0.58, 0.3, 0]} material={SHARED_MATS.bridgeRail} castShadow>
        <boxGeometry args={[0.08, 0.16, 3.0]} />
      </mesh>
    </group>
  );
}

export function WorldTerrain({ waterMaterialRef, lampBulbsRef, powerShare = 0.75 }) {
  const terrainGeom = useMemo(() => buildIslandTerrainGeometry(), []);
  const skirtGeom = useMemo(() => buildSoilSkirtGeometry(), []);
  const waterGeom = useMemo(() => buildRiverWaterGeometry(), []);

  // Merged road asphalt, lane markings, pavements, and poles for low draw calls
  const { roadGeom, markingGeom, pavementGeom, poleGeom, trafficHeads } = useMemo(() => {
    const roadBoxes = [
      // North & South outer loop roads
      makeBox(16.6, 0.03, 1.0, 0, 0.075, -7.8),
      makeBox(16.6, 0.03, 1.0, 0, 0.075, 7.8),
      // North & South bank boulevards (either side of river)
      makeBox(16.6, 0.03, 0.9, 0, 0.075, -2.05),
      makeBox(16.6, 0.03, 0.9, 0, 0.075, 2.05),
      // West, Center, East roads (north & south of bridges)
      makeBox(1.0, 0.03, 6.2, -7.8, 0.075, -5.0),
      makeBox(1.0, 0.03, 6.2, -7.8, 0.075, 5.0),
      makeBox(1.0, 0.03, 6.2, 0, 0.075, -5.0),
      makeBox(1.0, 0.03, 6.2, 0, 0.075, 5.0),
      makeBox(1.0, 0.03, 6.2, 7.8, 0.075, -5.0),
      makeBox(1.0, 0.03, 6.2, 7.8, 0.075, 5.0),
    ];

    const markings = [];
    // Dashed center lines along horizontal avenues
    for (let x = -7.0; x <= 7.0; x += 0.9) {
      if (Math.abs(x) < 0.7) continue;
      markings.push(makeBox(0.42, 0.01, 0.07, x, 0.095, -7.8));
      markings.push(makeBox(0.42, 0.01, 0.07, x, 0.095, 7.8));
      markings.push(makeBox(0.42, 0.01, 0.07, x, 0.095, -2.05));
      markings.push(makeBox(0.42, 0.01, 0.07, x, 0.095, 2.05));
    }
    // Dashed center lines along vertical avenues
    for (const z of [-6.6, -5.6, -4.6, -3.6, 3.6, 4.6, 5.6, 6.6]) {
      markings.push(makeBox(0.07, 0.01, 0.42, -7.8, 0.095, z));
      markings.push(makeBox(0.07, 0.01, 0.42, 0, 0.095, z));
      markings.push(makeBox(0.07, 0.01, 0.42, 7.8, 0.095, z));
    }
    // Zebra crosswalk stripes at key junctions
    const crossings = [
      [-0.85, -7.8, false],
      [0.85, -7.8, false],
      [-0.85, 7.8, false],
      [0.85, 7.8, false],
      [-0.85, -2.05, false],
      [0.85, -2.05, false],
      [-0.85, 2.05, false],
      [0.85, 2.05, false],
      [0, -2.8, true],
      [0, 2.8, true],
      [-7.8, -2.8, true],
      [7.8, -2.8, true],
    ];
    for (const [cx, cz, horizontal] of crossings) {
      for (let i = -2; i <= 2; i++) {
        if (horizontal) {
          markings.push(makeBox(0.1, 0.01, 0.36, cx + i * 0.18, 0.095, cz));
        } else {
          markings.push(makeBox(0.36, 0.01, 0.1, cx, 0.095, cz + i * 0.18));
        }
      }
    }

    // Raised pavements framing the 4 district blocks
    const pavements = [
      makeBox(6.8, 0.04, 4.75, -3.9, 0.08, -4.9),
      makeBox(6.8, 0.04, 4.75, 3.9, 0.08, -4.9),
      makeBox(6.8, 0.04, 4.75, -3.9, 0.08, 4.9),
      makeBox(6.8, 0.04, 4.75, 3.9, 0.08, 4.9),
    ];

    // Street lamp poles & traffic light poles
    const poles = [];
    const lampPositions = [
      [-7.1, -2.65], [-3.9, -2.65], [-0.7, -2.65],
      [0.7, -2.65], [3.9, -2.65], [7.1, -2.65],
      [-7.1, 2.65], [-3.9, 2.65], [-0.7, 2.65],
      [0.7, 2.65], [3.9, 2.65], [7.1, 2.65],
      [-7.1, -7.1], [-0.7, -7.1], [0.7, -7.1], [7.1, -7.1],
      [-7.1, 7.1], [-0.7, 7.1], [0.7, 7.1], [7.1, 7.1],
    ];
    for (const [lx, lz] of lampPositions) {
      poles.push(makeCylinder(0.035, 0.045, 0.85, 6, lx, 0.52, lz));
    }

    const trafficJunctions = [
      [-0.65, -2.62],
      [0.65, -2.62],
      [-0.65, 2.62],
      [0.65, 2.62],
      [-7.15, -7.15],
      [7.15, 7.15],
    ];
    for (const [tx, tz] of trafficJunctions) {
      poles.push(makeCylinder(0.04, 0.045, 0.95, 6, tx, 0.56, tz));
      poles.push(makeBox(0.16, 0.36, 0.14, tx, 1.05, tz));
    }

    return {
      roadGeom: mergeStaticGeometries(roadBoxes),
      markingGeom: mergeStaticGeometries(markings),
      pavementGeom: mergeStaticGeometries(pavements),
      poleGeom: mergeStaticGeometries(poles),
      trafficHeads: trafficJunctions,
      lampPositions,
    };
  }, []);

  return (
    <group>
      {/* Display tray base */}
      <mesh position={[0, -0.84, 0]} material={SHARED_MATS.trayRim} receiveShadow>
        <boxGeometry args={[19.7, 0.24, 19.7]} />
      </mesh>

      {/* Cutaway soil edges */}
      <mesh geometry={skirtGeom} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} />
      </mesh>

      {/* Carved island terrain */}
      <mesh geometry={terrainGeom} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>

      {/* Winding teal river */}
      <mesh geometry={waterGeom} receiveShadow>
        <meshStandardMaterial
          ref={waterMaterialRef}
          color={PALETTE.water}
          roughness={0.28}
          metalness={0.12}
        />
      </mesh>

      {/* 3 Bridges spanning the winding river */}
      <Bridge x={-7.8} />
      <Bridge x={0} />
      <Bridge x={7.8} />

      {/* Roads, markings, pavements, poles */}
      <mesh geometry={roadGeom} material={SHARED_MATS.asphalt} receiveShadow />
      <mesh geometry={markingGeom} material={SHARED_MATS.laneWhite} />
      <mesh geometry={pavementGeom} material={SHARED_MATS.pavement} receiveShadow />
      <mesh geometry={poleGeom} material={SHARED_MATS.metalDark} castShadow />

      {/* Traffic light signal dots */}
      {trafficHeads.map(([tx, tz], i) => (
        <group key={i} position={[tx, 1.05, tz]}>
          <mesh position={[0, 0.09, 0.075]} material={i % 2 === 0 ? SHARED_MATS.trafficRed : SHARED_MATS.trafficGreen}>
            <sphereGeometry args={[0.045, 6, 6]} />
          </mesh>
          <mesh position={[0, -0.09, 0.075]} material={i % 2 === 0 ? SHARED_MATS.trafficGreen : SHARED_MATS.trafficAmber}>
            <sphereGeometry args={[0.045, 6, 6]} />
          </mesh>
        </group>
      ))}

      {/* Street lamp bulbs (lit count scales with city power in later phase, warm default) */}
      <group ref={lampBulbsRef}>
        {[
          [-7.1, -2.65], [-3.9, -2.65], [-0.7, -2.65],
          [0.7, -2.65], [3.9, -2.65], [7.1, -2.65],
          [-7.1, 2.65], [-3.9, 2.65], [-0.7, 2.65],
          [0.7, 2.65], [3.9, 2.65], [7.1, 2.65],
          [-7.1, -7.1], [-0.7, -7.1], [0.7, -7.1], [7.1, -7.1],
          [-7.1, 7.1], [-0.7, 7.1], [0.7, 7.1], [7.1, 7.1],
        ].map(([lx, lz], i) => {
          const lit = (i + 1) / 20 <= powerShare;
          return (
            <mesh key={i} position={[lx, 0.96, lz]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial
                color={lit ? "#FDE68A" : "#94A3B8"}
                emissive={lit ? "#F59E0B" : "#000000"}
                emissiveIntensity={lit ? 0.65 : 0}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
