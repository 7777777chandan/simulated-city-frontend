import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  createArchTube,
  createCatenaryTube,
  createLathe,
  makeBox,
  makeCylinder,
  mergeStaticGeometries,
} from "./geometryHelpers";
import {
  CITY_ISLAND_SEED,
  domainWarpFbm,
  fbm2D,
  getFlatMask,
  getRiverHalfWidth,
  getTerrainHeight,
  mulberry32,
  smoothstep,
} from "./noise";
import { PALETTE, SHARED_MATS } from "./palette";
import {
  buildHarbourRiverWaterGeometry,
  createWaterShaderMaterial,
  sampleGerstnerSurface,
  WEIR_X,
} from "./waterSystem";
import { zRiver } from "./worldConstants";

const ISLAND_HALF = 9.5;

function buildIslandTerrainGeometry(segs = 84) {
  const size = ISLAND_HALF * 2;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(PALETTE.grass);
  const cPark = new THREE.Color(PALETTE.grassPark);
  const cMoss = new THREE.Color(PALETTE.grassMoss);
  const cBank = new THREE.Color(PALETTE.bankSoil);
  const cSoilTop = new THREE.Color(PALETTE.soilTop);
  const cBed = new THREE.Color(PALETTE.riverBed);
  const tmp = new THREE.Color();
  const patchCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const warp = domainWarpFbm(x, z, CITY_ISLAND_SEED + 55);
    const soilNoise = fbm2D(x * 0.55, z * 0.55, CITY_ISLAND_SEED + 203, 2);
    const dist = Math.abs(z - zRiver(x));
    const halfW = getRiverHalfWidth(x);
    const bankOuter = halfW + 0.65 + 0.18 * (warp - 0.5);

    const isParkZone = x > 0.5 && z > 2.0;
    patchCol.lerpColors(isParkZone ? cPark : cGrass, cMoss, smoothstep(0.35, 0.72, warp));
    // Subtle soil warming on outer raised berms
    const bermAmount = smoothstep(0.11, 0.34, y) * 0.35;
    patchCol.lerp(cBank, bermAmount * soilNoise);

    if (dist <= halfW * 0.92) {
      tmp.lerpColors(cBed, cSoilTop, soilNoise * 0.28);
    } else if (dist < bankOuter) {
      const t = smoothstep(halfW * 0.92, bankOuter, dist);
      tmp.lerpColors(cBank, patchCol, t);
    } else {
      tmp.copy(patchCol);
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
 * Builds the 4 vertical 3-layer geological cutaway edges (topsoil -> subsoil -> bedrock)
 * tracing the exact terrain profile down to y = -0.78.
 */
function buildSoilSkirtGeometry(segs = 84) {
  const step = (ISLAND_HALF * 2) / segs;
  const bottomY = -0.78;

  const positions = [];
  const colors = [];
  const cTop = new THREE.Color(PALETTE.soilTop);
  const cMid = new THREE.Color(PALETTE.soilDeep);
  const cRock = new THREE.Color(PALETTE.bedrock);

  const pushQuad = (x1, y1Top, z1, x2, y2Top, z2, y1Bot, y2Bot, colTop, colBot) => {
    positions.push(
      x1, y1Top, z1, x1, y1Bot, z1, x2, y2Top, z2,
      x2, y2Top, z2, x1, y1Bot, z1, x2, y2Bot, z2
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

  const layerSplit1 = (x, z) => -0.18 + (fbm2D(x * 0.45, z * 0.45, CITY_ISLAND_SEED + 301, 2) - 0.5) * 0.09;
  const layerSplit2 = (x, z) => -0.46 + (fbm2D(x * 0.35, z * 0.35, CITY_ISLAND_SEED + 409, 2) - 0.5) * 0.11;

  for (let i = 0; i < segs; i++) {
    const a = -ISLAND_HALF + i * step;
    const b = a + step;

    // North edge (z = -ISLAND_HALF)
    const yn1 = getTerrainHeight(b, -ISLAND_HALF);
    const yn2 = getTerrainHeight(a, -ISLAND_HALF);
    const n1m = Math.min(yn1 - 0.04, layerSplit1(b, -ISLAND_HALF));
    const n2m = Math.min(yn2 - 0.04, layerSplit1(a, -ISLAND_HALF));
    const n1r = layerSplit2(b, -ISLAND_HALF);
    const n2r = layerSplit2(a, -ISLAND_HALF);
    pushQuad(b, yn1, -ISLAND_HALF, a, yn2, -ISLAND_HALF, n1m, n2m, cTop, cTop);
    pushQuad(b, n1m, -ISLAND_HALF, a, n2m, -ISLAND_HALF, n1r, n2r, cMid, cMid);
    pushQuad(b, n1r, -ISLAND_HALF, a, n2r, -ISLAND_HALF, bottomY, bottomY, cRock, cRock);

    // South edge (z = +ISLAND_HALF)
    const ys1 = getTerrainHeight(a, ISLAND_HALF);
    const ys2 = getTerrainHeight(b, ISLAND_HALF);
    const s1m = Math.min(ys1 - 0.04, layerSplit1(a, ISLAND_HALF));
    const s2m = Math.min(ys2 - 0.04, layerSplit1(b, ISLAND_HALF));
    const s1r = layerSplit2(a, ISLAND_HALF);
    const s2r = layerSplit2(b, ISLAND_HALF);
    pushQuad(a, ys1, ISLAND_HALF, b, ys2, ISLAND_HALF, s1m, s2m, cTop, cTop);
    pushQuad(a, s1m, ISLAND_HALF, b, s2m, ISLAND_HALF, s1r, s2r, cMid, cMid);
    pushQuad(a, s1r, ISLAND_HALF, b, s2r, ISLAND_HALF, bottomY, bottomY, cRock, cRock);

    // West edge (x = -ISLAND_HALF)
    const yw1 = getTerrainHeight(-ISLAND_HALF, a);
    const yw2 = getTerrainHeight(-ISLAND_HALF, b);
    const w1m = Math.min(yw1 - 0.04, layerSplit1(-ISLAND_HALF, a));
    const w2m = Math.min(yw2 - 0.04, layerSplit1(-ISLAND_HALF, b));
    const w1r = layerSplit2(-ISLAND_HALF, a);
    const w2r = layerSplit2(-ISLAND_HALF, b);
    pushQuad(-ISLAND_HALF, yw1, a, -ISLAND_HALF, yw2, b, w1m, w2m, cTop, cTop);
    pushQuad(-ISLAND_HALF, w1m, a, -ISLAND_HALF, w2m, b, w1r, w2r, cMid, cMid);
    pushQuad(-ISLAND_HALF, w1r, a, -ISLAND_HALF, w2r, b, bottomY, bottomY, cRock, cRock);

    // East edge (x = +ISLAND_HALF)
    const ye1 = getTerrainHeight(ISLAND_HALF, b);
    const ye2 = getTerrainHeight(ISLAND_HALF, a);
    const e1m = Math.min(ye1 - 0.04, layerSplit1(ISLAND_HALF, b));
    const e2m = Math.min(ye2 - 0.04, layerSplit1(ISLAND_HALF, a));
    const e1r = layerSplit2(ISLAND_HALF, b);
    const e2r = layerSplit2(ISLAND_HALF, a);
    pushQuad(ISLAND_HALF, ye1, b, ISLAND_HALF, ye2, a, e1m, e2m, cTop, cTop);
    pushQuad(ISLAND_HALF, e1m, b, ISLAND_HALF, e2m, a, e1r, e2r, cMid, cMid);
    pushQuad(ISLAND_HALF, e1r, b, ISLAND_HALF, e2r, a, bottomY, bottomY, cRock, cRock);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Deterministic faceted rock outcrops placed along outer island margins and natural riverbanks,
 * strictly avoiding roads, bridges, and flat building plots, merged into 1 draw call.
 */
function buildRockEdgesGeometry() {
  const rng = mulberry32(CITY_ISLAND_SEED + 777);
  const rocks = [];

  const addRock = (x, z, scaleX, scaleY, scaleZ) => {
    if (getFlatMask(x, z) > 0.35) return;
    const baseY = getTerrainHeight(x, z);
    const g = new THREE.DodecahedronGeometry(0.24, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const jitter = 0.85 + 0.3 * hashRock(vx, vy, vz, i);
      pos.setXYZ(i, vx * scaleX * jitter, vy * scaleY * jitter, vz * scaleZ * jitter);
    }
    g.rotateY(rng() * Math.PI * 2);
    g.translate(x, baseY + scaleY * 0.08, z);
    g.computeVertexNormals();
    rocks.push(g);
  };

  // Perimeter edge rocks (4 outer margins)
  for (let i = 0; i < 26; i++) {
    const t = -8.9 + (i / 25) * 17.8;
    if (rng() > 0.32) addRock(t, -9.18 + (rng() - 0.5) * 0.28, 0.9 + rng() * 0.8, 0.55 + rng() * 0.45, 0.8 + rng() * 0.6);
    if (rng() > 0.32) addRock(t, 9.18 + (rng() - 0.5) * 0.28, 0.9 + rng() * 0.8, 0.55 + rng() * 0.45, 0.8 + rng() * 0.6);
    if (rng() > 0.32) addRock(-9.18 + (rng() - 0.5) * 0.28, t, 0.8 + rng() * 0.6, 0.55 + rng() * 0.45, 0.9 + rng() * 0.8);
    if (rng() > 0.32) addRock(9.18 + (rng() - 0.5) * 0.28, t, 0.8 + rng() * 0.6, 0.55 + rng() * 0.45, 0.9 + rng() * 0.8);
  }

  // Natural riverbank boulders away from the 3 bridges (x = -7.8, 0, 7.8)
  for (let x = -8.8; x <= 8.8; x += 0.95) {
    if (Math.abs(x + 7.8) < 1.25 || Math.abs(x) < 1.25 || Math.abs(x - 7.8) < 1.25) continue;
    const rz = zRiver(x);
    const hw = getRiverHalfWidth(x);
    if (rng() > 0.42) {
      const side = rng() > 0.5 ? 1 : -1;
      addRock(x + (rng() - 0.5) * 0.4, rz + side * (hw + 0.16 + rng() * 0.22), 0.75 + rng() * 0.55, 0.45 + rng() * 0.35, 0.7 + rng() * 0.5);
    }
  }

  return mergeStaticGeometries(rocks);
}

function hashRock(x, y, z, i) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + i * 1.37) * 43758.5453;
  return s - Math.floor(s);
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

function ArchedBridge({ x = 0, detailLevel = "high" }) {
  const cz = zRiver(x);
  const { archGeom, trimGeom } = useMemo(() => {
    const segs = detailLevel === "low" ? 10 : 18;
    const parts = [
      createArchTube([-0.6, 0.18, -1.45], [-0.6, 0.18, 1.45], 0.68, 0.055, segs, 6),
      createArchTube([0.6, 0.18, -1.45], [0.6, 0.18, 1.45], 0.68, 0.055, segs, 6),
    ];
    // Vertical spandrel hangers from arch to deck
    for (const sz of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const t = (sz + 1.45) / 2.9;
      const archY = 0.18 + 4 * 0.68 * t * (1 - t);
      const h = Math.max(0.05, archY - 0.18);
      parts.push(makeBox(0.04, h, 0.04, -0.6, 0.18 + h / 2, sz));
      parts.push(makeBox(0.04, h, 0.04, 0.6, 0.18 + h / 2, sz));
    }
    const trims = [
      makeBox(1.42, 0.14, 0.32, 0, 0.02, -1.42),
      makeBox(1.42, 0.14, 0.32, 0, 0.02, 1.42),
      makeBox(0.08, 0.14, 3.02, -0.62, 0.28, 0),
      makeBox(0.08, 0.14, 3.02, 0.62, 0.28, 0),
    ];
    return {
      archGeom: mergeStaticGeometries(parts),
      trimGeom: mergeStaticGeometries(trims),
    };
  }, [detailLevel]);

  return (
    <group position={[x, 0, cz]}>
      <mesh position={[0, 0.16, 0]} material={SHARED_MATS.bridgeStone} castShadow receiveShadow>
        <boxGeometry args={[1.34, 0.12, 3.08]} />
      </mesh>
      <mesh position={[0, 0.225, 0]} material={SHARED_MATS.asphalt} receiveShadow>
        <boxGeometry args={[0.98, 0.02, 3.09]} />
      </mesh>
      <mesh geometry={trimGeom} material={SHARED_MATS.bridgeStone} castShadow receiveShadow />
      <mesh geometry={archGeom} material={SHARED_MATS.coral} castShadow />
    </group>
  );
}

function SuspensionBridge({ x = 7.8, detailLevel = "high" }) {
  const cz = zRiver(x);
  const { towerGeom, cableGeom } = useMemo(() => {
    const segs = detailLevel === "low" ? 10 : 18;
    const towers = [];
    for (const tz of [-0.95, 0.95]) {
      // Twin tapered pylon legs + 2 crossbeams
      towers.push(makeCylinder(0.055, 0.08, 1.38, 8, -0.62, 0.72, tz));
      towers.push(makeCylinder(0.055, 0.08, 1.38, 8, 0.62, 0.72, tz));
      towers.push(makeBox(1.32, 0.07, 0.08, 0, 1.28, tz));
      towers.push(makeBox(1.26, 0.06, 0.06, 0, 0.85, tz));
    }

    const cables = [];
    for (const cx of [-0.62, 0.62]) {
      // Main span + anchor spans
      cables.push(createCatenaryTube([cx, 1.36, -0.95], [cx, 1.36, 0.95], 0.34, 0.026, segs, 6));
      cables.push(createCatenaryTube([cx, 0.24, -1.52], [cx, 1.36, -0.95], 0.06, 0.022, 10, 5));
      cables.push(createCatenaryTube([cx, 1.36, 0.95], [cx, 0.24, 1.52], 0.06, 0.022, 10, 5));
      // Vertical suspender hangers
      if (detailLevel !== "low") {
        for (const sz of [-0.65, -0.32, 0, 0.32, 0.65]) {
          const t = (sz + 0.95) / 1.9;
          const cableY = 1.36 - 4 * 0.34 * t * (1 - t);
          const h = Math.max(0.08, cableY - 0.22);
          cables.push(makeBox(0.018, h, 0.018, cx, 0.22 + h / 2, sz));
        }
      }
    }

    return {
      towerGeom: mergeStaticGeometries(towers),
      cableGeom: mergeStaticGeometries(cables),
    };
  }, [detailLevel]);

  return (
    <group position={[x, 0, cz]}>
      <mesh position={[0, 0.16, 0]} material={SHARED_MATS.bridgeStone} castShadow receiveShadow>
        <boxGeometry args={[1.34, 0.12, 3.08]} />
      </mesh>
      <mesh position={[0, 0.225, 0]} material={SHARED_MATS.asphalt} receiveShadow>
        <boxGeometry args={[0.98, 0.02, 3.09]} />
      </mesh>
      <mesh geometry={towerGeom} material={SHARED_MATS.slateBlue} castShadow />
      <mesh geometry={cableGeom} material={SHARED_MATS.metalDark} castShadow />
    </group>
  );
}

export function WorldTerrain({
  lampBulbsRef,
  powerShare = 0.75,
  detailLevel = "high",
  isEvening = false,
  reducedMotion = false,
  dullness = 0,
  boatStateRef,
}) {
  const mooredBoatRef = useRef(null);
  const waterMeshRef = useRef(null);
  const segs = detailLevel === "low" ? 56 : detailLevel === "medium" ? 72 : 84;
  const terrainGeom = useMemo(() => buildIslandTerrainGeometry(segs), [segs]);
  const skirtGeom = useMemo(() => buildSoilSkirtGeometry(segs), [segs]);
  const rockGeom = useMemo(() => buildRockEdgesGeometry(), []);
  const waterGeom = useMemo(
    () => buildHarbourRiverWaterGeometry(detailLevel === "low" ? 48 : 84, detailLevel === "low" ? 8 : 14),
    [detailLevel]
  );

  const waterMaterial = useMemo(
    () => createWaterShaderMaterial({ isEvening, detailLevel }),
    [isEvening, detailLevel]
  );

  useEffect(() => {
    return () => {
      terrainGeom.dispose();
      skirtGeom.dispose();
      waterGeom.dispose();
    };
  }, [terrainGeom, skirtGeom, waterGeom]);

  useEffect(() => {
    return () => {
      rockGeom?.dispose();
    };
  }, [rockGeom]);

  useEffect(() => () => waterMaterial.dispose(), [waterMaterial]);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime;
    const mat = waterMeshRef.current?.material;
    if (mat?.uniforms) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uDullness.value = dullness;
      if (boatStateRef?.current) {
        mat.uniforms.uBoatPos.value.set(boatStateRef.current.x, boatStateRef.current.z);
        mat.uniforms.uBoatDir.value.set(boatStateRef.current.dx, boatStateRef.current.dz);
      }
    }
    if (mooredBoatRef.current) {
      const mx = -4.0;
      const mz = zRiver(mx) + 0.82;
      const surf = sampleGerstnerSurface(mx, mz, t);
      mooredBoatRef.current.position.set(mx, surf.y + 0.03, mz);
      mooredBoatRef.current.rotation.set(surf.pitch, 0.12, surf.roll);
    }
  });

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
      if (detailLevel !== "low") {
        const cap = createLathe(
          [
            [0.01, 0.07],
            [0.1, 0.04],
            [0.12, 0.0],
          ],
          8
        );
        cap.translate(lx, 0.96, lz);
        poles.push(cap);
      }
    }

    // Recessed storm drains along road gutters
    const drainCoords = [
      [-6.2, -7.32], [-2.2, -7.32], [2.2, -7.32], [6.2, -7.32],
      [-6.2, 7.32], [-2.2, 7.32], [2.2, 7.32], [6.2, 7.32],
      [-6.2, -2.42], [2.2, -2.42], [-6.2, 2.42], [2.2, 2.42],
    ];
    for (const [dx, dz] of drainCoords) {
      poles.push(makeBox(0.32, 0.018, 0.14, dx, 0.088, dz));
    }

    // Cross-river high-voltage transmission pylons & sagging wires (Industrial -> North Grid)
    const pylonCoords = [
      [-1.55, 2.68],
      [-1.55, -2.68],
    ];
    for (const [px, pz] of pylonCoords) {
      poles.push(makeCylinder(0.05, 0.11, 1.95, 4, px, 1.04, pz));
      poles.push(makeBox(0.76, 0.045, 0.05, px, 1.82, pz));
      poles.push(makeBox(0.54, 0.04, 0.045, px, 1.52, pz));
    }
    const wireSegs = detailLevel === "low" ? 8 : 14;
    for (const wx of [-1.88, -1.55, -1.22]) {
      poles.push(createCatenaryTube([wx, 1.82, 2.68], [wx, 1.82, -2.68], 0.32, 0.013, wireSegs, 4));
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
  }, [detailLevel]);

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

      {/* Carved layered island terrain */}
      <mesh geometry={terrainGeom} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>

      {/* Deterministic rock edges along perimeter and riverbanks */}
      {rockGeom && (
        <mesh geometry={rockGeom} material={SHARED_MATS.rockStone} castShadow receiveShadow />
      )}

      {/* Custom Gerstner river & harbour water */}
      <mesh ref={waterMeshRef} geometry={waterGeom} material={waterMaterial} />

      {/* Small river weir (spillway check-dam at x = WEIR_X) */}
      <group position={[WEIR_X, -0.09, zRiver(WEIR_X)]}>
        <mesh position={[0, 0, 0]} material={SHARED_MATS.bridgeStone} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.14, 1.82]} />
        </mesh>
        <mesh position={[-0.12, 0.04, 0]} material={SHARED_MATS.rockStone} castShadow>
          <boxGeometry args={[0.12, 0.12, 1.86]} />
        </mesh>
      </group>

      {/* Harbour timber jetty & moored skiff on the south cove */}
      <group position={[-4.0, 0.03, zRiver(-4.0) + 1.05]}>
        <mesh position={[0, 0.04, 0]} material={SHARED_MATS.trunkWood} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.05, 0.34]} />
        </mesh>
        <mesh position={[-0.5, -0.06, -0.1]} material={SHARED_MATS.trunkWood}>
          <cylinderGeometry args={[0.03, 0.03, 0.25, 6]} />
        </mesh>
        <mesh position={[0.5, -0.06, -0.1]} material={SHARED_MATS.trunkWood}>
          <cylinderGeometry args={[0.03, 0.03, 0.25, 6]} />
        </mesh>
      </group>
      <group ref={mooredBoatRef} position={[-4.0, -0.02, zRiver(-4.0) + 0.82]}>
        <mesh material={SHARED_MATS.mustard} castShadow>
          <boxGeometry args={[0.42, 0.09, 0.18]} />
        </mesh>
        <mesh position={[0.04, 0.07, 0]} material={SHARED_MATS.cream} castShadow>
          <boxGeometry args={[0.18, 0.07, 0.13]} />
        </mesh>
      </group>

      {/* 3 Bridges spanning the winding river: Beam, Arched, Suspension */}
      <Bridge x={-7.8} />
      <ArchedBridge x={0} detailLevel={detailLevel} />
      <SuspensionBridge x={7.8} detailLevel={detailLevel} />

      {/* Roads, markings, pavements, poles, storm drains, pylons & wires */}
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
