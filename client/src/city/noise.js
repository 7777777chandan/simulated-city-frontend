import { zRiver } from "./world.js";

export const CITY_ISLAND_SEED = 42071;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iz, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function noise2D(x, z, seed = CITY_ISLAND_SEED) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

export function fbm2D(x, z, seed = CITY_ISLAND_SEED, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2D(x * freq, z * freq, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

/**
 * Domain-warped FBM in [0, 1] for organic terrain undulation and colour patches.
 */
export function domainWarpFbm(x, z, seed = CITY_ISLAND_SEED) {
  const wx = x + 1.45 * (fbm2D(x * 0.18, z * 0.18, seed, 2) - 0.5);
  const wz = z + 1.45 * (fbm2D(x * 0.18 + 5.2, z * 0.18 + 1.3, seed + 17, 2) - 0.5);
  return fbm2D(wx * 0.26, wz * 0.26, seed + 31, 3);
}

function boxDist(x, z, cx, cz, halfW, halfD) {
  const dx = Math.max(0, Math.abs(x - cx) - halfW);
  const dz = Math.max(0, Math.abs(z - cz) - halfD);
  return Math.hypot(dx, dz);
}

/**
 * Returns 1.0 on all building plots and road corridors (keeping them strictly flat at y = 0.06),
 * blending smoothly to 0.0 on the outer island margins and corners.
 */
export function getFlatMask(x, z) {
  // 4 district building plots
  const plotDists = [
    boxDist(x, z, -3.9, -4.9, 3.15, 2.2),
    boxDist(x, z, 3.9, -4.9, 3.15, 2.2),
    boxDist(x, z, -3.9, 4.9, 3.15, 2.2),
    boxDist(x, z, 3.9, 4.9, 3.15, 2.2),
  ];

  // Horizontal & vertical road corridors + bridge approaches
  const roadDists = [
    boxDist(x, z, 0, -7.8, 8.4, 0.88),
    boxDist(x, z, 0, 7.8, 8.4, 0.88),
    boxDist(x, z, 0, -2.05, 8.4, 0.78),
    boxDist(x, z, 0, 2.05, 8.4, 0.78),
    boxDist(x, z, -7.8, 0, 0.88, 8.4),
    boxDist(x, z, 0, 0, 0.88, 8.4),
    boxDist(x, z, 7.8, 0, 0.88, 8.4),
  ];

  const minDist = Math.min(...plotDists, ...roadDists);
  return 1 - smoothstep(0.0, 0.55, minDist);
}

/**
 * Natural riverbank half-width modulated gently by seeded noise while keeping bridges spanned.
 */
export function getRiverHalfWidth(x) {
  return 0.78 + 0.16 * (fbm2D(x * 0.42, 3.7, CITY_ISLAND_SEED + 101, 2) - 0.5);
}

/**
 * Small harbour cove widening on the south bank near Industrial port (x in [-5.6, -2.4]).
 */
export function getHarbourOffset(x) {
  const d = Math.abs(x - -4.0);
  if (d >= 1.65) return 0;
  return 0.42 * (1 - smoothstep(0.6, 1.65, d));
}

/**
 * Deterministic terrain elevation:
 * - Strictly 0.06 on all roads & district plots.
 * - Sculpted natural riverbanks, harbour cove, and riverbed around zRiver(x).
 * - Gentle domain-warped height variation on outer island margins.
 */
export function getTerrainHeight(x, z) {
  const warp = domainWarpFbm(x, z, CITY_ISLAND_SEED);
  const rc = zRiver(x);
  const halfW = getRiverHalfWidth(x);
  const harbourExtra = z > rc ? getHarbourOffset(x) : 0;
  const effectiveHalfW = halfW + harbourExtra;
  const distToRiver = Math.abs(z - rc);
  const bankOuter = effectiveHalfW + 0.62 + 0.18 * (warp - 0.5);

  if (distToRiver <= effectiveHalfW) {
    return -0.38 + (warp - 0.5) * 0.05;
  }

  const flatMask = getFlatMask(x, z);
  const riverBlend = smoothstep(effectiveHalfW, bankOuter, distToRiver);
  const bankProfile = -0.38 + riverBlend * (0.06 - -0.38);

  if (distToRiver < bankOuter) {
    return bankProfile * (1 - flatMask * 0.12) + flatMask * 0.12 * 0.06;
  }

  const outerRelief = Math.max(0, warp - 0.36) * 0.58;
  return 0.06 + (1 - flatMask) * outerRelief;
}

/**
 * Checks whether (x, z) is safely clear of river, roads, bridges, and building footprints.
 */
export function isFoliageClear(x, z) {
  if (Math.abs(x) > 9.15 || Math.abs(z) > 9.15) return false;
  if (getTerrainHeight(x, z) < 0.04) return false;
  if (Math.abs(z - zRiver(x)) < 1.15) return false;

  // Exclude all road & pavement corridors
  if (Math.abs(x + 7.8) < 0.95 || Math.abs(x) < 0.95 || Math.abs(x - 7.8) < 0.95) return false;
  if (
    Math.abs(z + 7.8) < 0.95 ||
    Math.abs(z + 2.05) < 1.05 ||
    Math.abs(z - 2.05) < 0.95 ||
    Math.abs(z - 7.8) < 0.95
  ) {
    return false;
  }

  // Exclude core dense building pads (while allowing outer island rims & park/lawn edges)
  const inDistrictCore =
    Math.abs(Math.abs(x) - 3.9) < 2.85 && Math.abs(Math.abs(z) - 4.9) < 1.95;
  if (inDistrictCore) {
    const isGreen = x > 0.8 && z > 2.4;
    if (!isGreen) return false;
    if (Math.hypot(x - 5.05, z - 5.8) < 1.35) return false;
    if (Math.hypot(x - 1.75, z - 3.62) < 1.25) return false;
    if (Math.hypot(x - 2.7, z - 4.35) < 0.85) return false;
    if (Math.abs(z - 4.9) < 0.35 || Math.abs(x - 3.9) < 0.35) return false;
  }

  return true;
}


/**
 * The full island: city plateau plus an irregular coastline that slides under the sea.
 */
export function getIslandHeight(x, z) {
  const ax = Math.abs(x);
  const az = Math.abs(z);
  const r = Math.pow(ax ** 5 + az ** 5, 1 / 5);
  const edge = 9.55 + 1.5 * fbm2D(x * 0.24 + 9.1, z * 0.24 + 2.7, CITY_ISLAND_SEED + 611, 3);
  // Dredge the river so it reads as deep water rather than a ford.
  const raw = getTerrainHeight(x, z);
  const land = raw < -0.14 ? -0.14 + (raw + 0.14) * 2.4 : raw;
  const fall = smoothstep(edge - 0.35, edge + 1.7, r);
  return land + (-1.05 - land) * fall;
}
