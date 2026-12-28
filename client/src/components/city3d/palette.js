import * as THREE from "three";

// Coordinated architect's scale-model palette (decorative building colours only).
// Status markers use separate green (#15803D), amber (#B45309), and red (#B91C1C).
export const PALETTE = {
  tableBg: "#E3EAF2",
  grass: "#C6D6B4",
  grassPark: "#AFC99C",
  grassMoss: "#8FB37C",
  bankSoil: "#B69B7D",
  soilTop: "#8B6B4F",
  soilDeep: "#6B4E37",
  bedrock: "#4E555E",
  rockStone: "#78716C",
  trayRim: "#5A4A3F",
  riverBed: "#5F7873",
  water: "#2A9D8F",
  waterHighlight: "#48B5A8",
  asphalt: "#4B5563",
  pavement: "#E5E9F0",
  pavementCurb: "#CBD5E1",
  laneWhite: "#F8FAFC",

  // Roofs
  terracotta: "#C86D51",
  coral: "#E07A5F",
  mustard: "#E2B659",
  slateBlue: "#457B9D",
  deepSlate: "#3A5A78",

  // Walls
  cream: "#F7F3EA",
  warmSand: "#EFE2CE",
  sageWall: "#C7D8C6",
  pastelBlueWall: "#D7E4EC",
  pastelPeachWall: "#F2D7CE",
  brickSoft: "#C98A76",

  // Greenery & wood
  leafDark: "#4B7A57",
  leafMid: "#6A994E",
  leafLight: "#8AB17D",
  trunkWood: "#7C583E",
  fenceWood: "#E8DFD1",
  metalGrey: "#64748B",
  metalDark: "#334155",
  glassDay: "#8CB5CC",
  windowUnlit: "#607080",
  windowLitWarm: "#FBBF24",
  windowLitCool: "#93C5FD",

  // Status markers (never confused with decorative colours)
  statusLow: "#15803D",
  statusMed: "#B45309",
  statusHigh: "#B91C1C",
};

// Shared static materials so draw calls and GPU memory stay minimal.
const cache = new Map();

export function getSharedMaterial(key, options = {}) {
  if (!cache.has(key)) {
    cache.set(
      key,
      new THREE.MeshStandardMaterial({
        roughness: 0.78,
        metalness: 0.04,
        ...options,
      })
    );
  }
  return cache.get(key);
}

export const SHARED_MATS = {
  asphalt: getSharedMaterial("asphalt", { color: PALETTE.asphalt, roughness: 0.9 }),
  pavement: getSharedMaterial("pavement", { color: PALETTE.pavement, roughness: 0.85 }),
  pavementCurb: getSharedMaterial("pavementCurb", { color: PALETTE.pavementCurb, roughness: 0.85 }),
  laneWhite: getSharedMaterial("laneWhite", { color: PALETTE.laneWhite, roughness: 0.75 }),
  soilTop: getSharedMaterial("soilTop", { color: PALETTE.soilTop, roughness: 0.95 }),
  soilDeep: getSharedMaterial("soilDeep", { color: PALETTE.soilDeep, roughness: 0.95 }),
  trayRim: getSharedMaterial("trayRim", { color: PALETTE.trayRim, roughness: 0.8 }),
  bridgeStone: getSharedMaterial("bridgeStone", { color: "#D6CFC4", roughness: 0.85 }),
  bridgeRail: getSharedMaterial("bridgeRail", { color: "#7C583E", roughness: 0.8 }),
  rockStone: getSharedMaterial("rockStone", { color: "#78716C", roughness: 0.92, flatShading: true }),
  metalGrey: getSharedMaterial("metalGrey", { color: PALETTE.metalGrey, roughness: 0.55, metalness: 0.25 }),
  metalDark: getSharedMaterial("metalDark", { color: PALETTE.metalDark, roughness: 0.5, metalness: 0.3 }),
  fenceWood: getSharedMaterial("fenceWood", { color: PALETTE.fenceWood, roughness: 0.82 }),
  trunkWood: getSharedMaterial("trunkWood", { color: PALETTE.trunkWood, roughness: 0.9 }),
  leafDark: getSharedMaterial("leafDark", { color: PALETTE.leafDark, roughness: 0.85 }),
  leafMid: getSharedMaterial("leafMid", { color: PALETTE.leafMid, roughness: 0.85 }),
  leafLight: getSharedMaterial("leafLight", { color: PALETTE.leafLight, roughness: 0.85 }),
  terracotta: getSharedMaterial("terracotta", { color: PALETTE.terracotta, roughness: 0.75 }),
  coral: getSharedMaterial("coral", { color: PALETTE.coral, roughness: 0.75 }),
  mustard: getSharedMaterial("mustard", { color: PALETTE.mustard, roughness: 0.72 }),
  slateBlue: getSharedMaterial("slateBlue", { color: PALETTE.slateBlue, roughness: 0.72 }),
  cream: getSharedMaterial("cream", { color: PALETTE.cream, roughness: 0.82 }),
  warmSand: getSharedMaterial("warmSand", { color: PALETTE.warmSand, roughness: 0.82 }),
  sageWall: getSharedMaterial("sageWall", { color: PALETTE.sageWall, roughness: 0.82 }),
  pastelBlueWall: getSharedMaterial("pastelBlueWall", { color: PALETTE.pastelBlueWall, roughness: 0.82 }),
  pastelPeachWall: getSharedMaterial("pastelPeachWall", { color: PALETTE.pastelPeachWall, roughness: 0.82 }),
  brickSoft: getSharedMaterial("brickSoft", { color: PALETTE.brickSoft, roughness: 0.84 }),
  glassDay: getSharedMaterial("glassDay", { color: PALETTE.glassDay, roughness: 0.3, metalness: 0.15 }),
  playgroundBlue: getSharedMaterial("playgroundBlue", { color: "#3B82F6", roughness: 0.55 }),
  playgroundAmber: getSharedMaterial("playgroundAmber", { color: "#D97706", roughness: 0.55 }),
  playgroundRed: getSharedMaterial("playgroundRed", { color: "#DC2626", roughness: 0.55 }),
  trafficRed: getSharedMaterial("trafficRed", { color: "#DC2626", emissive: "#DC2626", emissiveIntensity: 0.35 }),
  trafficAmber: getSharedMaterial("trafficAmber", { color: "#D97706", emissive: "#D97706", emissiveIntensity: 0.3 }),
  trafficGreen: getSharedMaterial("trafficGreen", { color: "#16A34A", emissive: "#16A34A", emissiveIntensity: 0.35 }),
};
