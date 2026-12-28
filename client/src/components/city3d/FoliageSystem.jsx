import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeStaticGeometries } from "./geometryHelpers";
import { CITY_ISLAND_SEED, getTerrainHeight, isFoliageClear, mulberry32 } from "./noise";
import { PALETTE } from "./palette";
import { DISTRICT_CENTERS } from "./worldConstants";

const LEAF_COLORS = ["#4B7A57", "#6A994E", "#8AB17D", "#588157", "#74A563"];
const FLOWER_COLORS = ["#E07A5F", "#E2B659", "#F7F3EA", "#C084FC"];
const DULL_LEAF = new THREE.Color("#8B8E78");

const MAX_PLANTED_TREES = 24;

function getNearestDistrictId(x, z) {
  let best = "green";
  let bestDist = Infinity;
  for (const [id, [cx, , cz]] of Object.entries(DISTRICT_CENTERS)) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {
      bestDist = d;
      best = id;
    }
  }
  return best;
}

function generateFoliageData() {
  const rng = mulberry32(CITY_ISLAND_SEED + 909);
  const pineTrees = [];
  const roundTrees = [];
  const bushes = [];
  const grassTufts = [];
  const flowers = [];

  for (let i = 0; i < 650; i++) {
    const x = -9.1 + rng() * 18.2;
    const z = -9.1 + rng() * 18.2;
    if (!isFoliageClear(x, z)) continue;

    const y = getTerrainHeight(x, z);
    const districtId = getNearestDistrictId(x, z);
    const r = rng();

    if (r < 0.14 && pineTrees.length < 36) {
      pineTrees.push({
        x,
        y,
        z,
        scale: 0.78 + rng() * 0.45,
        rot: rng() * Math.PI * 2,
        color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
        districtId,
        phase: rng() * Math.PI * 2,
      });
    } else if (r < 0.27 && roundTrees.length < 34) {
      roundTrees.push({
        x,
        y,
        z,
        scale: 0.78 + rng() * 0.42,
        rot: rng() * Math.PI * 2,
        color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
        districtId,
        phase: rng() * Math.PI * 2,
      });
    } else if (r < 0.48 && bushes.length < 56) {
      bushes.push({
        x,
        y,
        z,
        scale: 0.65 + rng() * 0.55,
        rot: rng() * Math.PI * 2,
        color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
        districtId,
        phase: rng() * Math.PI * 2,
      });
    } else if (r < 0.8 && grassTufts.length < 130) {
      grassTufts.push({
        x,
        y,
        z,
        scale: 0.7 + rng() * 0.65,
        rot: rng() * Math.PI * 2,
        color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
        districtId,
        phase: rng() * Math.PI * 2,
      });
    } else if (flowers.length < 72) {
      flowers.push({
        x,
        y,
        z,
        scale: 0.8 + rng() * 0.5,
        rot: rng() * Math.PI * 2,
        color: FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)],
        districtId,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  return { pineTrees, roundTrees, bushes, grassTufts, flowers };
}

export function FoliageSystem({
  districts = [],
  actionCue = null,
  reducedMotion = false,
  detailLevel = "high",
}) {
  const data = useMemo(() => generateFoliageData(), []);

  const trunkInstRef = useRef(null);
  const pineInstRef = useRef(null);
  const roundInstRef = useRef(null);
  const bushInstRef = useRef(null);
  const grassInstRef = useRef(null);
  const flowerInstRef = useRef(null);
  const plantedTrunkRef = useRef(null);
  const plantedCrownRef = useRef(null);

  const plantedListRef = useRef([]);
  const lastCueRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const allTrees = useMemo(() => [...data.pineTrees, ...data.roundTrees], [data]);

  // Distinct low-poly geometries for trees, bushes, grass, flowers
  const { pineGeom, roundGeom, trunkGeom, bushGeom, grassGeom, flowerGeom } = useMemo(() => {
    const c1 = new THREE.ConeGeometry(0.26, 0.48, 6);
    c1.translate(0, 0.45, 0);
    const c2 = new THREE.ConeGeometry(0.18, 0.38, 6);
    c2.translate(0, 0.68, 0);
    const pine = mergeStaticGeometries([c1, c2]);

    const round = new THREE.DodecahedronGeometry(0.24, 0);
    round.translate(0, 0.48, 0);

    const trunk = new THREE.CylinderGeometry(0.038, 0.055, 0.34, 5);
    trunk.translate(0, 0.17, 0);

    const bush = new THREE.DodecahedronGeometry(0.14, 0);
    bush.scale(1.2, 0.85, 1.1);
    bush.translate(0, 0.09, 0);

    const blade1 = new THREE.ConeGeometry(0.04, 0.15, 4);
    blade1.translate(-0.025, 0.075, 0);
    const blade2 = new THREE.ConeGeometry(0.035, 0.13, 4);
    blade2.rotateZ(0.22);
    blade2.translate(0.025, 0.065, 0.015);
    const grass = mergeStaticGeometries([blade1, blade2]);

    const flower = new THREE.OctahedronGeometry(0.055, 0);
    flower.translate(0, 0.09, 0);

    return {
      pineGeom: pine,
      roundGeom: round,
      trunkGeom: trunk,
      bushGeom: bush,
      grassGeom: grass,
      flowerGeom: flower,
    };
  }, []);

  useEffect(() => {
    return () => {
      pineGeom.dispose();
      roundGeom.dispose();
      trunkGeom.dispose();
      bushGeom.dispose();
      grassGeom.dispose();
      flowerGeom.dispose();
    };
  }, [pineGeom, roundGeom, trunkGeom, bushGeom, grassGeom, flowerGeom]);

  // Spawn persistent growing trees when plant_trees succeeds
  useEffect(() => {
    if (!actionCue || actionCue.action !== "plant_trees") return;
    if (lastCueRef.current === actionCue.timestamp) return;
    lastCueRef.current = actionCue.timestamp;

    const center = DISTRICT_CENTERS[actionCue.districtId] || [0, 0, 0];
    const rng = mulberry32(Math.floor(actionCue.timestamp) || 12345);
    const now = performance.now();

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + rng() * 0.5;
      const rad = 2.6 + rng() * 1.4;
      const tx = Math.max(-9.0, Math.min(9.0, center[0] + Math.cos(ang) * rad));
      const tz = Math.max(-9.0, Math.min(9.0, center[2] + Math.sin(ang) * rad));
      const ty = getTerrainHeight(tx, tz);
      const yBase = ty < 0.04 ? 0.08 : ty;
      plantedListRef.current.push({
        x: tx,
        y: yBase,
        z: tz,
        targetScale: 0.9 + rng() * 0.35,
        bornAt: now + i * 90,
        color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
        districtId: actionCue.districtId,
      });
    }
    if (plantedListRef.current.length > MAX_PLANTED_TREES) {
      plantedListRef.current = plantedListRef.current.slice(-MAX_PLANTED_TREES);
    }
  }, [actionCue]);

  // Update static transforms + pollution-responsive leaf colours when districts poll
  useEffect(() => {
    const byId = {};
    for (const d of districts) byId[d.id] = d;

    const getDullFactor = (districtId) => {
      const d = byId[districtId];
      if (!d) return 0;
      if (!d.powerOn) return 0.45;
      return Math.min(0.48, (d.pollution / 100) * 0.52);
    };

    if (trunkInstRef.current) {
      allTrees.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, t.rot, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        trunkInstRef.current.setMatrixAt(i, dummy.matrix);
      });
      trunkInstRef.current.instanceMatrix.needsUpdate = true;
    }

    const colorGroup = (ref, items) => {
      if (!ref.current) return;
      items.forEach((item, i) => {
        tmpColor.set(item.color).lerp(DULL_LEAF, getDullFactor(item.districtId));
        ref.current.setColorAt(i, tmpColor);
      });
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    };

    colorGroup(pineInstRef, data.pineTrees);
    colorGroup(roundInstRef, data.roundTrees);
    colorGroup(bushInstRef, data.bushes);
    colorGroup(grassInstRef, data.grassTufts);

    if (flowerInstRef.current) {
      data.flowers.forEach((f, i) => {
        tmpColor.set(f.color).lerp(DULL_LEAF, getDullFactor(f.districtId) * 0.5);
        flowerInstRef.current.setColorAt(i, tmpColor);
      });
      if (flowerInstRef.current.instanceColor) flowerInstRef.current.instanceColor.needsUpdate = true;
    }
  }, [allTrees, data, districts, dummy, tmpColor]);

  // Animate gentle wind + distance LOD culling + plant_trees sprouting growth
  useFrame(({ camera, clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime;
    const camDist = camera.position.length();
    const showDetailFlora = detailLevel !== "low" && camDist < 24;

    if (grassInstRef.current) grassInstRef.current.visible = showDetailFlora;
    if (flowerInstRef.current) flowerInstRef.current.visible = showDetailFlora;

    const animateGroup = (ref, items, swayAmp) => {
      if (!ref.current || !ref.current.visible) return;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const wind = reducedMotion ? 0 : Math.sin(t * 1.45 + it.x * 0.55 + it.z * 0.55 + it.phase) * swayAmp;
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(wind * 0.5, it.rot, wind);
        dummy.scale.setScalar(it.scale);
        dummy.updateMatrix();
        ref.current.setMatrixAt(i, dummy.matrix);
      }
      ref.current.instanceMatrix.needsUpdate = true;
    };

    animateGroup(pineInstRef, data.pineTrees, 0.045);
    animateGroup(roundInstRef, data.roundTrees, 0.045);
    animateGroup(bushInstRef, data.bushes, 0.055);
    if (showDetailFlora) {
      animateGroup(grassInstRef, data.grassTufts, 0.09);
      animateGroup(flowerInstRef, data.flowers, 0.08);
    }

    // Update newly planted trees growth animation
    const planted = plantedListRef.current;
    if (plantedTrunkRef.current && plantedCrownRef.current) {
      const now = performance.now();
      plantedTrunkRef.current.count = planted.length;
      plantedCrownRef.current.count = planted.length;
      for (let i = 0; i < planted.length; i++) {
        const p = planted[i];
        const age = Math.max(0, (now - p.bornAt) / 1400);
        const grow = reducedMotion ? 1 : Math.min(1, age);
        const eased = 1 - Math.pow(1 - grow, 3);
        const s = Math.max(0.05, eased * p.targetScale);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        plantedTrunkRef.current.setMatrixAt(i, dummy.matrix);
        plantedCrownRef.current.setMatrixAt(i, dummy.matrix);
        tmpColor.set(p.color);
        plantedCrownRef.current.setColorAt(i, tmpColor);
      }
      plantedTrunkRef.current.instanceMatrix.needsUpdate = true;
      plantedCrownRef.current.instanceMatrix.needsUpdate = true;
      if (plantedCrownRef.current.instanceColor) {
        plantedCrownRef.current.instanceColor.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      {/* Instanced Tree Trunks */}
      <instancedMesh
        ref={trunkInstRef}
        args={[trunkGeom, undefined, allTrees.length]}
        castShadow={detailLevel !== "low"}
        frustumCulled
      >
        <meshStandardMaterial color={PALETTE.trunkWood} roughness={0.9} />
      </instancedMesh>

      {/* Instanced Pine Canopies */}
      <instancedMesh
        ref={pineInstRef}
        args={[pineGeom, undefined, data.pineTrees.length]}
        castShadow={detailLevel !== "low"}
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>

      {/* Instanced Broadleaf Canopies */}
      <instancedMesh
        ref={roundInstRef}
        args={[roundGeom, undefined, data.roundTrees.length]}
        castShadow={detailLevel !== "low"}
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>

      {/* Instanced Bushes */}
      <instancedMesh
        ref={bushInstRef}
        args={[bushGeom, undefined, data.bushes.length]}
        castShadow={detailLevel === "high"}
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>

      {/* Instanced Grass Tufts (culled on Low / far zoom) */}
      <instancedMesh
        ref={grassInstRef}
        args={[grassGeom, undefined, data.grassTufts.length]}
        frustumCulled
      >
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>

      {/* Instanced Flowers (culled on Low / far zoom) */}
      <instancedMesh
        ref={flowerInstRef}
        args={[flowerGeom, undefined, data.flowers.length]}
        frustumCulled
      >
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>

      {/* Dynamically grown trees from plant_trees action */}
      <instancedMesh
        ref={plantedTrunkRef}
        args={[trunkGeom, undefined, MAX_PLANTED_TREES]}
        count={0}
        castShadow={detailLevel !== "low"}
        frustumCulled={false}
      >
        <meshStandardMaterial color={PALETTE.trunkWood} roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={plantedCrownRef}
        args={[pineGeom, undefined, MAX_PLANTED_TREES]}
        count={0}
        castShadow={detailLevel !== "low"}
        receiveShadow
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
    </group>
  );
}
