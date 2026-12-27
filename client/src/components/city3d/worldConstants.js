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
