import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Normalises and merges an array of BufferGeometries so static props draw in one call.
 */
export function mergeStaticGeometries(geometries) {
  const prepared = geometries.map((g) => {
    const nonIndexed = g.index ? g.toNonIndexed() : g.clone();
    nonIndexed.deleteAttribute("uv");
    return nonIndexed;
  });
  const merged = mergeGeometries(prepared, false);
  prepared.forEach((g) => g.dispose());
  return merged;
}

/**
 * Creates a bevelled box geometry (stylised low-poly architectural block).
 */
export function createBevelBox(width, height, depth, bevel = 0.04) {
  const w = Math.max(0.02, width - bevel * 2);
  const d = Math.max(0.02, depth - bevel * 2);
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, height - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geom.rotateX(-Math.PI / 2);
  geom.center();
  return geom;
}

/**
 * Creates a pitched triangular gable roof geometry oriented along X (length) or Z.
 */
export function createGableRoof(width, height, depth, overhang = 0.08) {
  const hw = width / 2 + overhang;
  const hd = depth / 2 + overhang;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: hd * 2,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  geom.translate(0, 0, -hd);
  return geom;
}

/**
 * Helper to create a positioned BoxGeometry for static merging.
 */
export function makeBox(w, h, d, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

export function makeCylinder(rt, rb, h, segs, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, segs);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

/**
 * Creates a lathed 3D profile from [radius, y] control points.
 */
export function createLathe(points, segments = 14) {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(vecs, segments);
}

/**
 * Creates a sagging catenary cable/wire TubeGeometry between two 3D points.
 */
export function createCatenaryTube(start, end, sag = 0.2, radius = 0.014, tubularSegments = 14, radialSegments = 5) {
  const pts = [];
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y -= 4 * sag * t * (1 - t);
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

/**
 * Creates a parabolic arch TubeGeometry between two 3D points with peak rise.
 */
export function createArchTube(start, end, rise = 0.55, radius = 0.045, tubularSegments = 16, radialSegments = 6) {
  const pts = [];
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y += 4 * rise * t * (1 - t);
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

