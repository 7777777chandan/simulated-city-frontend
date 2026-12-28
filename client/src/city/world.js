export const DISTRICT_IDS = ["residential", "commercial", "industrial", "green"];

export const DISTRICT_CENTERS = {
  residential: [-3.9, 0, -4.9],
  commercial: [3.9, 0, -4.9],
  industrial: [-3.9, 0, 4.9],
  green: [3.9, 0, 4.9],
};

// Shared vertical datum, so nothing has to guess what it is standing on.
export const LEVEL = { sea: -0.14, land: 0.06, road: 0.085, pad: 0.12, lot: 0.13 };

// The river meanders east to west around z = 0 and opens into the bay at both ends.
export function zRiver(x) {
  return Math.sin(x * 0.34) * 0.65;
}
