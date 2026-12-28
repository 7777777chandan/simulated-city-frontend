import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cityMaterial } from "./uniforms.js";

/** Merge geometries that may or may not be indexed, keeping only position and normal. */
export function merge(geometries) {
  const parts = geometries.map((g) => {
    const flat = g.index ? g.toNonIndexed() : g.clone();
    for (const name of Object.keys(flat.attributes)) {
      if (name !== "position" && name !== "normal" && name !== "color" && name !== "aLamp") {
        flat.deleteAttribute(name);
      }
    }
    g.dispose();
    return flat;
  });
  const out = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return out;
}

function gable() {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0).lineTo(0.5, 0).lineTo(0, 1).closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
}

function broadleaf() {
  const blob = (r, x, y, z, seed) => {
    const g = new THREE.IcosahedronGeometry(r, r > 0.25 ? 2 : 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const n =
        0.9 +
        0.16 * Math.sin(p.getX(i) * 13 + seed) * Math.cos(p.getY(i) * 11 + seed * 2) +
        0.08 * Math.sin(p.getZ(i) * 19 + seed);
      p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * 0.9, p.getZ(i) * n);
    }
    g.translate(x, y, z);
    g.computeVertexNormals();
    return g;
  };
  return merge([blob(0.3, 0, 0.68, 0, 1), blob(0.21, 0.19, 0.56, 0.08, 4), blob(0.2, -0.16, 0.54, -0.11, 7), blob(0.17, 0.02, 0.52, 0.21, 9)]);
}

function conifer() {
  const tier = (r, h, y) => new THREE.ConeGeometry(r, h, 9).translate(0, y, 0);
  return merge([tier(0.27, 0.42, 0.4), tier(0.21, 0.38, 0.62), tier(0.14, 0.34, 0.84)]);
}

// Every shape is unit-sized and stands on y = 0, so a part's position is where it touches down.
const SHAPES = {
  box: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  cyl: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 20).translate(0, 0.5, 0),
  taper: () => new THREE.CylinderGeometry(0.34, 0.5, 1, 16).translate(0, 0.5, 0),
  cone: () => new THREE.ConeGeometry(0.5, 1, 16).translate(0, 0.5, 0),
  pyramid: () => new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
  dome: () => new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  gable,
  rock: () => new THREE.DodecahedronGeometry(0.5, 0),
  broadleaf,
  conifer,
};

/**
 * Collects thousands of small parts and turns them into a handful of instanced draw calls,
 * one per (shape, material) pair.
 */
export function createKit() {
  const groups = new Map();

  function add(shape, material, { p, s = [1, 1, 1], r = 0, rx = 0, rz = 0, c = "#ffffff", seed = 0, glass = 0 }) {
    const key = `${shape}|${material}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ p, s, r, rx, rz, c, seed, glass });
  }

  function build() {
    const root = new THREE.Group();
    const materials = {
      plain: cityMaterial("plain"),
      ground: cityMaterial("ground", { roughness: 0.94 }),
      metal: cityMaterial("plain", { roughness: 0.38, metalness: 0.55 }),
      facade: cityMaterial("facade"),
      tower: cityMaterial("tower"),
      leaf: cityMaterial("leaf", { roughness: 0.9 }),
      glass: cityMaterial("plain", { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42 }),
    };
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (const [key, items] of groups) {
      const [shape, matName] = key.split("|");
      const geom = SHAPES[shape]();
      if (matName === "facade" || matName === "tower") {
        const inst = new Float32Array(items.length * 2);
        items.forEach((it, i) => inst.set([it.seed, it.glass], i * 2));
        geom.setAttribute("aInst", new THREE.InstancedBufferAttribute(inst, 2));
      }
      const mesh = new THREE.InstancedMesh(geom, materials[matName], items.length);
      items.forEach((it, i) => {
        dummy.position.set(...it.p);
        dummy.rotation.set(it.rx, it.r, it.rz, "YXZ");
        dummy.scale.set(...it.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, color.set(it.c));
      });
      mesh.castShadow = matName !== "ground" && matName !== "glass";
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      root.add(mesh);
    }
    return root;
  }

  return { add, build };
}

export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
    else o.material?.dispose?.();
    if (o.isInstancedMesh) o.dispose();
  });
}
