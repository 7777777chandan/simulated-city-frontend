import { CITY_ISLAND_SEED, getIslandHeight, mulberry32 } from "./noise.js";
import { DISTRICT_CENTERS, LEVEL, zRiver } from "./world.js";

/**
 * The city plan. Pure data: every function here pushes parts into the kit and lamp or tree
 * positions into lists. Fixed seeds mean the same city for every visitor.
 */

const pickFrom = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, a, b) => a + rng() * (b - a);

const ASPHALT = "#3c434d";
const PAVING = "#b9bec4";
const LAWN = "#6f9a4c";

function local(id) {
  const [cx, , cz] = DISTRICT_CENTERS[id];
  return (x, y, z) => [cx + x, y, cz + z];
}

/* ---------------------------------------------------------------- roads and pads */

export function planGround(kit) {
  const strip = (w, d, x, z, c = ASPHALT, y = LEVEL.road, h = 0.03) =>
    kit.add("box", "ground", { p: [x, y - h, z], s: [w, h, d], c });

  for (const z of [-7.8, 7.8]) strip(16.6, 1.0, 0, z);
  for (const z of [-2.05, 2.05]) strip(16.6, 0.9, 0, z);
  for (const x of [-7.8, 0, 7.8]) {
    strip(1.0, 6.2, x, -5.0, ASPHALT, LEVEL.road - 0.001);
    strip(1.0, 6.2, x, 5.0, ASPHALT, LEVEL.road - 0.001);
  }

  const paint = "#dfe3e6";
  const mark = (w, d, x, z) => kit.add("box", "ground", { p: [x, LEVEL.road, z], s: [w, 0.004, d], c: paint });
  for (let x = -7.0; x <= 7.01; x += 0.7) {
    if (Math.abs(x) < 0.9) continue;
    for (const z of [-7.8, 7.8, -2.05, 2.05]) mark(0.3, 0.03, x, z);
  }
  for (const z of [-6.7, -6.0, -5.3, -4.6, -3.9, -3.2, 3.2, 3.9, 4.6, 5.3, 6.0, 6.7]) {
    for (const x of [-7.8, 0, 7.8]) mark(0.03, 0.3, x, z);
  }
  // Crossings
  for (const sx of [-1, 1]) {
    for (const z of [-7.8, -2.05, 2.05, 7.8]) {
      for (let i = -3; i <= 3; i++) mark(0.24, 0.06, sx * 0.68, z + i * 0.13);
    }
  }
  for (const z of [-2.68, 2.68]) {
    for (const x of [-7.8, 0, 7.8]) for (let i = -3; i <= 3; i++) mark(0.06, 0.2, x + i * 0.13, z);
  }

  for (const [cx, , cz] of Object.values(DISTRICT_CENTERS)) {
    kit.add("box", "ground", { p: [cx, 0.02, cz], s: [6.84, LEVEL.pad - 0.02, 4.84], c: PAVING });
  }
}

/** Lays inner streets on a pad and returns the blocks left between them. */
function subdivide(kit, id, xs, zs, colour) {
  const at = local(id);
  const W = 3.2;
  const D = 2.2;
  const street = 0.3;
  for (const x of xs) kit.add("box", "ground", { p: at(x, LEVEL.pad, 0), s: [street, 0.004, 4.84], c: "#4a515b" });
  for (const z of zs) kit.add("box", "ground", { p: at(0, LEVEL.pad, z), s: [6.84, 0.0045, street], c: "#4a515b" });
  const cuts = (edges, half) => {
    const pts = [-half, ...edges, half];
    return pts.slice(0, -1).map((a, i) => [a + (i ? street / 2 + 0.07 : 0), pts[i + 1] - (i < pts.length - 2 ? street / 2 + 0.07 : 0)]);
  };
  const blocks = [];
  for (const [x0, x1] of cuts(xs, W)) {
    for (const [z0, z1] of cuts(zs, D)) {
      blocks.push({ x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
      if (colour) {
        kit.add("box", "ground", {
          p: at((x0 + x1) / 2, LEVEL.pad, (z0 + z1) / 2),
          s: [x1 - x0, LEVEL.lot - LEVEL.pad, z1 - z0],
          c: typeof colour === "function" ? colour(blocks.length - 1) : colour,
        });
      }
    }
  }
  return blocks;
}

/* ---------------------------------------------------------------- residential */

export function planResidential(kit, out) {
  const rng = mulberry32(CITY_ISLAND_SEED + 11);
  const at = local("residential");
  const blocks = subdivide(kit, "residential", [-1.1, 1.15], [0], LAWN);
  const walls = ["#efe3cf", "#e6c9a2", "#d9a58a", "#f4eee2", "#c9d3cf", "#e8d5b7", "#cf8f74"];
  const roofs = ["#a8472f", "#b85a3a", "#8c3b2c", "#4d5b6b", "#c06a43"];

  const house = (x, z, w, d, h, turn) => {
    const wall = pickFrom(rng, walls);
    const roof = pickFrom(rng, roofs);
    const seed = rng();
    const sideways = turn === 1;
    const [bw, bd] = sideways ? [d, w] : [w, d];
    kit.add("box", "facade", { p: at(x, LEVEL.lot, z), s: [bw, h, bd], c: wall, seed });
    // The ridge runs along the longer side.
    kit.add("gable", "plain", {
      p: at(x, LEVEL.lot + h, z),
      s: [Math.min(bw, bd) + 0.07, 0.2 + w * 0.12, Math.max(bw, bd) + 0.07],
      r: bw > bd ? Math.PI / 2 : 0,
      c: roof,
    });
    kit.add("box", "plain", { p: at(x + bw * 0.18, LEVEL.lot + h + 0.06, z + bd * 0.14), s: [0.06, 0.26, 0.06], c: "#7d4a3a" });
  };

  blocks.forEach((b, bi) => {
    // The middle-north block and the south-east block hold taller apartments.
    if (bi === 2 || bi === 5) {
      const n = 3;
      for (let i = 0; i < n; i++) {
        const w = b.w / n - 0.12;
        const h = between(rng, 0.95, 1.7);
        const x = b.x0 + (i + 0.5) * (b.w / n);
        const z = b.cz + (i % 2 ? 0.25 : -0.25);
        const d = b.d * 0.52;
        kit.add("box", "facade", { p: at(x, LEVEL.lot, z), s: [w, h, d], c: pickFrom(rng, ["#d8bfa0", "#c98d6e", "#e9dfcf", "#b9c4c6"]), seed: rng() });
        kit.add("box", "plain", { p: at(x, LEVEL.lot + h, z), s: [w + 0.05, 0.05, d + 0.05], c: "#8d8a86" });
        kit.add("box", "plain", { p: at(x, LEVEL.lot + h + 0.05, z), s: [w * 0.8, 0.02, d * 0.8], c: i === 1 ? "#6f9a4c" : "#6b6f74" });
        kit.add("cyl", "metal", { p: at(x + w * 0.22, LEVEL.lot + h + 0.05, z - d * 0.25), s: [0.13, 0.17, 0.13], c: "#8f9aa5" });
        out.trees.push({ p: at(x, LEVEL.lot, z + (i % 2 ? -0.82 : 0.82)), s: between(rng, 0.42, 0.58), kind: "broadleaf" });
      }
      return;
    }
    const cols = Math.max(2, Math.round(b.w / 0.72));
    const rows = 3;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = b.x0 + (i + 0.5) * (b.w / cols);
        const z = b.z0 + (j + 0.5) * (b.d / rows);
        if (rng() < 0.14) {
          out.trees.push({ p: at(x, LEVEL.lot, z), s: between(rng, 0.6, 0.8), kind: "broadleaf" });
          continue;
        }
        const w = between(rng, 0.36, 0.44);
        const d = between(rng, 0.3, 0.36);
        house(x - 0.08, z, w, d, between(rng, 0.27, 0.46), rng() < 0.35 ? 1 : 0);
        if (rng() < 0.75) {
          out.trees.push({ p: at(x + 0.24, LEVEL.lot, z + between(rng, -0.17, 0.17)), s: between(rng, 0.28, 0.46), kind: rng() < 0.25 ? "conifer" : "broadleaf" });
        }
      }
    }
  });

  // Chapel at the west end, tall enough to give the rooftops a landmark.
  const cx = -0.02;
  const cz = -1.95;
  kit.add("box", "facade", { p: at(cx, LEVEL.lot, cz + 0.05), s: [0.26, 1.05, 0.26], c: "#efe9dc", seed: 0.2 });
  kit.add("pyramid", "plain", { p: at(cx, LEVEL.lot + 1.05, cz + 0.05), s: [0.31, 0.62, 0.31], c: "#4d6b66" });
}

/* ---------------------------------------------------------------- commercial */

export function planCommercial(kit, out) {
  const rng = mulberry32(CITY_ISLAND_SEED + 23);
  const at = local("commercial");
  const blocks = subdivide(kit, "commercial", [-1.05, 1.1], [0.1], "#a9adb1");
  const glassTones = ["#5c7f97", "#46667d", "#6f93a3", "#3f5a75", "#7a94a6"];
  const stone = ["#d9cdb8", "#c7b497", "#e6e1d6", "#b98a6b", "#9fa8ad"];

  const roofKit = (x, y, z, w, d) => {
    kit.add("box", "plain", { p: at(x, y, z), s: [w * 0.9, 0.035, d * 0.9], c: "#70767d" });
    kit.add("box", "metal", { p: at(x - w * 0.2, y, z + d * 0.16), s: [w * 0.28, 0.12, d * 0.26], c: "#9ba3aa" });
    kit.add("cyl", "metal", { p: at(x + w * 0.22, y, z - d * 0.2), s: [0.12, 0.13, 0.12], c: "#858e96" });
  };

  const setback = (x, z, w, d, h, tiers) => {
    const seed = rng();
    const glass = rng() < 0.62 ? 1 : 0;
    const c = pickFrom(rng, glass ? glassTones : stone);
    let y = LEVEL.lot;
    let ww = w;
    let dd = d;
    for (let t = 0; t < tiers; t++) {
      const th = h * (tiers === 1 ? 1 : tiers === 2 ? [0.62, 0.38][t] : [0.45, 0.32, 0.23][t]);
      kit.add("box", "facade", { p: at(x, y, z), s: [ww, th, dd], c, seed: seed + t * 0.001, glass });
      y += th;
      kit.add("box", "plain", { p: at(x, y, z), s: [ww + 0.03, 0.035, dd + 0.03], c: glass ? "#51606c" : "#a89a86" });
      if (t < tiers - 1) {
        ww *= 0.76;
        dd *= 0.76;
      }
    }
    roofKit(x, y + 0.03, z, ww, dd);
    return y;
  };

  const heights = [
    [1.5, 2.4],
    [1.2, 2.0],
    [3.3, 2.7],
    [2.2, 1.5],
    [1.9, 2.5],
    [1.3, 1.1],
  ];

  blocks.forEach((b, bi) => {
    const n = 2;
    const m = 2;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const x = b.x0 + (i + 0.5) * (b.w / n);
        const z = b.z0 + (j + 0.5) * (b.d / m);
        const w = (b.w / n) * between(rng, 0.76, 0.86);
        const d = (b.d / m) * between(rng, 0.74, 0.84);
        const h = heights[bi][(i + j) % 2] * between(rng, 0.8, 1.12);

        if (bi === 2 && i === 0 && j === 0) {
          // The round tower: the city's tallest building.
          kit.add("cyl", "tower", { p: at(x, LEVEL.lot, z), s: [0.86, 3.5, 0.86], c: "#4d6f88", seed: 0.37, glass: 1 });
          kit.add("cyl", "tower", { p: at(x, LEVEL.lot + 3.5, z), s: [0.6, 0.62, 0.6], c: "#4d6f88", seed: 0.37, glass: 1 });
          kit.add("cyl", "plain", { p: at(x, LEVEL.lot + 3.48, z), s: [0.92, 0.05, 0.92], c: "#dfe5e8" });
          kit.add("cyl", "plain", { p: at(x, LEVEL.lot + 4.1, z), s: [0.66, 0.05, 0.66], c: "#dfe5e8" });
          kit.add("cone", "metal", { p: at(x, LEVEL.lot + 4.14, z), s: [0.09, 0.95, 0.09], c: "#e7ecef" });
          out.beacons.push(at(x, LEVEL.lot + 5.1, z));
          continue;
        }
        if (bi === 5 && i === 1) {
          // A small square instead of a building.
          if (j === 0) {
            kit.add("cyl", "ground", { p: at(x, LEVEL.lot, b.cz), s: [0.72, 0.012, 0.72], c: "#d9d2c3" });
            kit.add("cyl", "plain", { p: at(x, LEVEL.lot, b.cz), s: [0.12, 0.34, 0.12], c: "#a77b4f" });
            for (let k = 0; k < 7; k++) {
              const a = (k / 7) * Math.PI * 2;
              out.trees.push({ p: at(x + Math.cos(a) * 0.42, LEVEL.lot, b.cz + Math.sin(a) * 0.72), s: 0.42, kind: "broadleaf" });
            }
          }
          continue;
        }
        const tiers = h > 2.4 ? 3 : h > 1.6 ? 2 : 1;
        const top = setback(x, z, w, d, h, tiers);
        if (h > 2.6) {
          kit.add("cone", "metal", { p: at(x, top, z), s: [0.05, 0.6, 0.05], c: "#d9dee2" });
          out.beacons.push(at(x, top + 0.62, z));
        }
        if (rng() < 0.4 && tiers === 1) {
          out.signs.push({ p: at(x, top + 0.16, z + d * 0.42), s: [w * 0.7, 0.2, 0.03], c: pickFrom(rng, ["#ff6a3d", "#38b6ff", "#ffd23d", "#ff4d8d"]) });
        }
      }
    }
  });
}

/* ---------------------------------------------------------------- industrial */

export function planIndustrial(kit, out) {
  const rng = mulberry32(CITY_ISLAND_SEED + 37);
  const at = local("industrial");
  subdivide(kit, "industrial", [0.35], [], "#8f8d88");

  // Power station: turbine hall, two stacks and two cooling towers.
  kit.add("box", "facade", { p: at(-2.2, LEVEL.lot, -1.25), s: [1.75, 0.85, 1.05], c: "#8d4b38", seed: 0.41 });
  kit.add("box", "plain", { p: at(-2.2, LEVEL.lot + 0.85, -1.25), s: [1.82, 0.06, 1.12], c: "#5c5f63" });
  kit.add("box", "facade", { p: at(-2.75, LEVEL.lot + 0.9, -1.25), s: [0.6, 0.4, 0.8], c: "#8d4b38", seed: 0.12 });
  for (const [i, x] of [-1.9, -1.45].entries()) {
    kit.add("taper", "plain", { p: at(x, LEVEL.lot + 0.85, -1.4), s: [0.26, 2.0 - i * 0.25, 0.26], c: "#c9c3b8" });
    for (const f of [0.72, 0.88]) {
      kit.add("cyl", "plain", { p: at(x, LEVEL.lot + 0.85 + (2.0 - i * 0.25) * f, -1.4), s: [0.212 - f * 0.03, 0.12, 0.212 - f * 0.03], c: "#c8402c" });
    }
    out.stacks.push({ p: at(x, LEVEL.lot + 2.85 - i * 0.25, -1.4), dark: true });
    out.beacons.push(at(x, LEVEL.lot + 2.9 - i * 0.25, -1.4));
  }
  for (const [x, z] of [[-0.55, -1.42], [-0.5, -0.25]]) {
    out.coolers.push(at(x, LEVEL.lot, z));
    out.stacks.push({ p: at(x, LEVEL.lot + 1.35, z), dark: false });
  }

  // Sawtooth factory
  const fx = -2.05;
  const fz = 0.55;
  kit.add("box", "facade", { p: at(fx, LEVEL.lot, fz), s: [2.0, 0.52, 1.15], c: "#a3a9ad", seed: 0.77 });
  for (let i = 0; i < 5; i++) {
    kit.add("gable", "plain", { p: at(fx - 0.8 + i * 0.4, LEVEL.lot + 0.52, fz), s: [0.4, 0.26, 1.17], c: i % 2 ? "#5e7383" : "#6b8191" });
  }
  // Brick sheds along the south edge
  for (let i = 0; i < 4; i++) {
    const x = -2.8 + i * 0.86;
    const h = between(rng, 0.38, 0.55);
    kit.add("box", "facade", { p: at(x, LEVEL.lot, 1.78), s: [0.72, h, 0.62], c: pickFrom(rng, ["#9c5a42", "#b9a78c", "#7e8a92"]), seed: rng() });
    kit.add("gable", "plain", { p: at(x, LEVEL.lot + h, 1.78), s: [0.68, 0.2, 0.78], r: Math.PI / 2, c: "#4f565d" });
  }

  // Tank farm
  for (const [x, z, r, h] of [[0.95, -1.75, 0.66, 0.5], [1.75, -1.75, 0.66, 0.5], [2.5, -1.7, 0.56, 0.72], [0.95, -0.98, 0.56, 0.42], [1.7, -0.98, 0.56, 0.42]]) {
    kit.add("cyl", "metal", { p: at(x, LEVEL.lot, z), s: [r, h, r], c: "#d5d8d9" });
    kit.add("dome", "metal", { p: at(x, LEVEL.lot + h, z), s: [r, r * 0.28, r], c: "#eceeee" });
    kit.add("cyl", "plain", { p: at(x, LEVEL.lot + h * 0.62, z), s: [r + 0.012, 0.05, r + 0.012], c: "#d98a2b" });
  }
  // Pipe rack between the power station and the tanks
  for (const [y, z] of [[0.42, -0.62], [0.5, -0.55], [0.42, -0.48]]) {
    kit.add("cyl", "metal", { p: at(-1.2, LEVEL.lot + y, z), s: [0.05, 3.9, 0.05], rz: -Math.PI / 2, c: "#b9a36d" });
  }
  for (let x = -1.0; x <= 2.7; x += 0.62) {
    kit.add("box", "plain", { p: at(x, LEVEL.lot, -0.55), s: [0.045, 0.42, 0.26], c: "#59636c" });
  }

  // Container yard
  const paint = ["#c8452f", "#2f6f9f", "#d9a02f", "#3b7f5c", "#8c9299", "#a9523c"];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 5; j++) {
      const stack = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < stack; k++) {
        kit.add("box", "plain", {
          p: at(0.78 + i * 0.46, LEVEL.lot + k * 0.155, 0.2 + j * 0.24),
          s: [0.41, 0.15, 0.17],
          c: pickFrom(rng, paint),
        });
      }
    }
  }
  // Gantry crane straddling the yard
  out.gantry = at(1.47, LEVEL.lot, 0.68);
  kit.add("box", "facade", { p: at(2.85, LEVEL.lot, 1.2), s: [0.42, 0.7, 1.5], c: "#b6b1a5", seed: 0.55 });
  kit.add("box", "plain", { p: at(2.85, LEVEL.lot + 0.7, 1.2), s: [0.47, 0.05, 1.55], c: "#565c62" });
}

/* ---------------------------------------------------------------- green zone */

export function planGreen(kit, out) {
  const rng = mulberry32(CITY_ISLAND_SEED + 53);
  const at = local("green");
  kit.add("box", "ground", { p: at(0, LEVEL.pad, 0), s: [6.5, LEVEL.lot - LEVEL.pad, 4.5], c: "#5f9142" });
  const gravel = "#d8c69f";

  const pond = { x: 0.75, z: 0.62, rx: 1.15, rz: 0.78 };
  // Paths: a ring around the pond and spokes to each gate
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    kit.add("box", "ground", {
      p: at(pond.x + Math.cos(a) * (pond.rx + 0.2), LEVEL.lot, pond.z + Math.sin(a) * (pond.rz + 0.2)),
      s: [0.2, 0.005, 0.26],
      r: -Math.atan2(Math.cos(a) * (pond.rz + 0.2), -Math.sin(a) * (pond.rx + 0.2)),
      c: gravel,
    });
  }
  const path = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    kit.add("box", "ground", { p: at((x0 + x1) / 2, LEVEL.lot - 0.001, (z0 + z1) / 2), s: [len, 0.005, 0.17], r: -Math.atan2(z1 - z0, x1 - x0), c: gravel });
  };
  path(-3.25, 0.62, -0.55, 0.62);
  path(2.05, 0.62, 3.25, 0.62);
  path(0.75, -2.25, 0.75, -0.32);
  path(0.75, 1.58, 0.75, 2.25);
  path(-1.2, -2.25, -1.2, 0.62);
  out.pond = { p: at(pond.x, LEVEL.lot + 0.006, pond.z), rx: pond.rx, rz: pond.rz };

  // Glasshouses
  for (const [x, z, r] of [[-2.35, -1.15, 1.15], [-2.45, -0.1, 0.8]]) {
    out.domes.push({ p: at(x, LEVEL.lot, z), r });
    kit.add("cyl", "plain", { p: at(x, LEVEL.lot, z), s: [r + 0.06, 0.05, r + 0.06], c: "#e4e2da" });
    for (let k = 0; k < 5; k++) {
      const a = k * 1.7;
      out.trees.push({ p: at(x + Math.cos(a) * r * 0.2, LEVEL.lot, z + Math.sin(a) * r * 0.2), s: r * 0.3, kind: "broadleaf", indoor: true });
    }
  }

  // Terraced eco-homes with planted roofs
  for (const [i, [x, z, h]] of [[-2.7, 1.75, 0.55], [-2.05, 1.75, 0.8], [-1.4, 1.75, 0.45], [2.75, -1.75, 0.7]].entries()) {
    kit.add("box", "facade", { p: at(x, LEVEL.lot, z), s: [0.56, h, 0.52], c: i % 2 ? "#c7a679" : "#e7e1d3", seed: 0.1 + i * 0.21 });
    kit.add("box", "plain", { p: at(x, LEVEL.lot + h, z), s: [0.6, 0.06, 0.56], c: "#6b9a45" });
    out.trees.push({ p: at(x + 0.1, LEVEL.lot + h + 0.04, z), s: 0.24, kind: "broadleaf" });
  }

  // Solar field
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      kit.add("box", "metal", { p: at(1.35 + i * 0.36, LEVEL.lot + 0.07, -1.95 + j * 0.3), s: [0.32, 0.015, 0.2], rx: 0.5, c: "#1f3f6b" });
    }
  }

  out.turbines.push({ p: at(-0.35, LEVEL.lot, -1.75), h: 1.9 }, { p: at(2.95, LEVEL.lot, -0.55), h: 1.65 }, { p: at(-0.35, LEVEL.lot, 1.9), h: 1.5 });
  out.wheel = at(2.62, LEVEL.lot, 1.72);

  // Woodland, kept clear of water, paths and structures
  const blocked = (x, z) =>
    ((x - pond.x) / (pond.rx + 0.36)) ** 2 + ((z - pond.z) / (pond.rz + 0.36)) ** 2 < 1 ||
    Math.abs(z - 0.62) < 0.16 ||
    Math.abs(x - 0.75) < 0.16 ||
    Math.abs(x + 1.2) < 0.17 ||
    Math.hypot(x + 2.35, z + 1.15) < 0.72 ||
    Math.hypot(x + 2.45, z + 0.1) < 0.54 ||
    (x < -1.0 && z > 1.35) ||
    (x > 1.05 && z < -1.05) ||
    Math.hypot(x - 2.62, z - 1.72) < 0.62;
  for (let i = 0, placed = 0; i < 900 && placed < 92; i++) {
    const x = between(rng, -3.1, 3.1);
    const z = between(rng, -2.1, 2.1);
    if (blocked(x, z)) continue;
    const s = between(rng, 0.42, 0.86);
    if (out.trees.some((t) => t.wood && Math.hypot(t.lx - x, t.lz - z) < 0.2)) continue;
    out.trees.push({ p: at(x, LEVEL.lot, z), s, kind: rng() < 0.3 ? "conifer" : "broadleaf", wood: true, lx: x, lz: z });
    placed++;
  }
}

/* ---------------------------------------------------------------- shared infrastructure */

export function planInfrastructure(kit, out) {
  const stone = "#b5aa98";

  // Three river crossings
  for (const x of [-7.8, 0, 7.8]) {
    const cz = zRiver(x);
    kit.add("box", "ground", { p: [x, 0.03, cz * 0.4], s: [1.18, LEVEL.road - 0.032, 3.9], c: "#59616b" });
    for (const side of [-0.6, 0.6]) {
      kit.add("box", "plain", { p: [x + side, 0.03, cz * 0.4], s: [0.05, 0.15, 3.4], c: "#d5d0c4" });
    }
    for (const dz of [-0.55, 0.55]) kit.add("box", "plain", { p: [x, -0.5, cz + dz], s: [0.9, 0.55, 0.2], c: stone });
  }
  // Steel arch on the central bridge
  for (const side of [-0.6, 0.6]) {
    let prev = null;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const z = -1.5 + t * 3;
      const y = 0.1 + 4 * 0.78 * t * (1 - t);
      if (prev) {
        const len = Math.hypot(z - prev.z, y - prev.y);
        kit.add("box", "plain", {
          p: [side, (y + prev.y) / 2 - 0.035, (z + prev.z) / 2],
          s: [0.07, 0.07, len + 0.02],
          rx: -Math.atan2(y - prev.y, z - prev.z),
          c: "#c8402c",
        });
      }
      if (i % 2 === 0 && i > 0 && i < 14) kit.add("box", "plain", { p: [side, 0.1, z], s: [0.018, y - 0.1, 0.018], c: "#e6dfd2" });
      prev = { z, y };
    }
  }
  // Cable-stayed mast on the east bridge
  for (const side of [-0.62, 0.62]) {
    kit.add("box", "plain", { p: [7.8 + side, -0.4, 0.1], s: [0.09, 2.5, 0.12], c: "#ece8de" });
    for (const reach of [0.5, 0.85, 1.2, 1.55]) {
      for (const dir of [-1, 1]) {
        const top = 2.0 - (1.55 - reach) * 0.35;
        const len = Math.hypot(reach, top - 0.1);
        kit.add("box", "plain", {
          p: [7.8 + side, 0.1 + (top - 0.1) / 2, 0.1 + (dir * reach) / 2],
          s: [0.012, 0.012, len],
          rx: dir * Math.atan2(top - 0.1, reach),
          c: "#f3f1ea",
        });
      }
    }
  }
  kit.add("box", "plain", { p: [7.8, 1.45, 0.1], s: [1.24, 0.08, 0.09], c: "#ece8de" });

  // Elevated line along the north quay
  kit.add("box", "plain", { p: [0, 0.86, -2.62], s: [17.4, 0.1, 0.36], c: "#c4bfb3" });
  for (const dz of [-0.09, 0.09]) kit.add("box", "metal", { p: [0, 0.96, -2.62 + dz], s: [17.4, 0.02, 0.025], c: "#7c858d" });
  for (let x = -8.2; x <= 8.21; x += 1.64) {
    if (Math.abs(x) < 0.3) continue;
    kit.add("box", "plain", { p: [x, 0.05, -2.62], s: [0.13, 0.82, 0.15], c: "#aaa598" });
  }
  for (const x of [-3.9, 3.9]) {
    kit.add("box", "plain", { p: [x, 0.96, -2.86], s: [1.9, 0.05, 0.2], c: "#dcd7cb" });
    kit.add("box", "plain", { p: [x, 1.42, -2.7], s: [2.0, 0.04, 0.52], c: "#2f5f73" });
    for (const dx of [-0.85, -0.28, 0.28, 0.85]) kit.add("box", "metal", { p: [x + dx, 1.0, -2.92], s: [0.03, 0.43, 0.03], c: "#dfe3e4" });
    out.signs.push({ p: [x, 1.36, -2.62], s: [1.7, 0.02, 0.06], c: "#ffe2b0" });
  }

  // Street lamps
  const lamp = (x, z) => {
    kit.add("box", "plain", { p: [x, LEVEL.road, z], s: [0.022, 0.5, 0.022], c: "#40474f" });
    out.lamps.push([x, LEVEL.road + 0.5, z]);
  };
  for (const x of [-6.9, -5.6, -4.3, -3.0, -1.7, 1.7, 3.0, 4.3, 5.6, 6.9]) {
    for (const z of [-7.28, -2.56, 2.56, 7.28]) lamp(x, z);
  }
  for (const z of [-6.4, -5.2, -4.0, 4.0, 5.2, 6.4]) for (const x of [-7.26, -0.56, 0.56, 7.26]) lamp(x, z);

  // Harbour wall, piers and marina in front of the industrial quay
  for (const [x, z, w, d] of [[-10.6, 4.2, 2.6, 0.24], [-10.6, 5.6, 2.6, 0.24], [4.4, 10.9, 0.24, 2.4], [5.7, 10.9, 0.24, 2.4]]) {
    kit.add("box", "plain", { p: [x, -0.04, z], s: [w, 0.07, d], c: "#8c6d4e" });
    const along = w > d;
    for (let i = -1; i <= 1; i++) {
      kit.add("cyl", "plain", { p: [x + (along ? i * 1.1 : 0.09), -0.5, z + (along ? 0.09 : i * 1.0)], s: [0.06, 0.6, 0.06], c: "#5e4832" });
    }
  }

  // Lighthouse on the north-east point
  const lh = [9.35, getIslandHeight(9.35, -9.2), -9.2];
  kit.add("cyl", "plain", { p: [lh[0], lh[1] - 0.1, lh[2]], s: [0.7, 0.2, 0.7], c: "#a9a294" });
  for (let i = 0; i < 5; i++) {
    const w = 0.42 - i * 0.035;
    kit.add("cyl", "plain", { p: [lh[0], lh[1] + 0.1 + i * 0.26, lh[2]], s: [w, 0.26, w], c: i % 2 ? "#c8402c" : "#f2eee4" });
  }
  kit.add("cone", "plain", { p: [lh[0], lh[1] + 1.62, lh[2]], s: [0.36, 0.2, 0.36], c: "#c8402c" });
  out.lighthouse = [lh[0], lh[1] + 1.52, lh[2]];
}

/** Trees, rocks and scrub on the open ground between the ring road and the shore. */
export function planShore(kit, out) {
  const rng = mulberry32(CITY_ISLAND_SEED + 71);
  const clearOfRoads = (x, z) => {
    if (Math.max(Math.abs(x), Math.abs(z)) < 8.55) return false;
    return Math.hypot(x - 9.35, z + 9.2) > 0.8;
  };
  let trees = 0;
  let rocks = 0;
  for (let i = 0; i < 5200; i++) {
    const x = between(rng, -12, 12);
    const z = between(rng, -12, 12);
    if (!clearOfRoads(x, z)) continue;
    const y = getIslandHeight(x, z);
    if (y > 0.05 && trees < 190) {
      out.trees.push({ p: [x, y - 0.02, z], s: between(rng, 0.45, 0.95), kind: rng() < 0.55 ? "conifer" : "broadleaf" });
      trees++;
    } else if (y < -0.02 && y > -0.34 && rocks < 90) {
      const s = between(rng, 0.14, 0.5);
      kit.add("rock", "plain", { p: [x, y, z], s: [s, s * 0.7, s * 0.9], r: rng() * 6, rx: rng(), c: pickFrom(rng, ["#7c7a75", "#8f8a80", "#66655f"]) });
      rocks++;
    }
  }
  // Street trees along the pavements
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const x = sx * (1.05 + i * 0.71);
        if (i % 2 === 0) out.trees.push({ p: [x, LEVEL.pad, sz * 7.2], s: 0.4, kind: "broadleaf" });
        if (sz > 0 && i % 2) out.trees.push({ p: [x, LEVEL.pad, sz * 2.62], s: 0.38, kind: "broadleaf" });
      }
    }
  }
}

const LEAVES = ["#4f7d3a", "#5f9142", "#3f6b39", "#79a24a", "#557f35", "#8c9a3c"];
const NEEDLES = ["#2f5a3c", "#3b6a45", "#2a4f38"];

export function planCity(kit) {
  const out = { lamps: [], trees: [], beacons: [], signs: [], stacks: [], coolers: [], domes: [], turbines: [], pond: null, wheel: null, gantry: null, lighthouse: null };
  planGround(kit);
  planResidential(kit, out);
  planCommercial(kit, out);
  planIndustrial(kit, out);
  planGreen(kit, out);
  planInfrastructure(kit, out);
  planShore(kit, out);

  const rng = mulberry32(CITY_ISLAND_SEED + 97);
  for (const t of out.trees) {
    const conifer = t.kind === "conifer";
    kit.add("cyl", "plain", { p: t.p, s: [0.07 * t.s, 0.45 * t.s, 0.07 * t.s], c: "#5f4632" });
    kit.add(t.kind, "leaf", { p: t.p, s: [t.s, t.s * between(rng, 0.9, 1.15), t.s], r: rng() * 6.28, c: pickFrom(rng, conifer ? NEEDLES : LEAVES) });
  }
  return out;
}

/** Where new trees go when the player plants them: around the pavement edge of a district. */
export function plantingSpots(id) {
  const rng = mulberry32(CITY_ISLAND_SEED + 131 + id.length);
  const at = local(id);
  const spots = [];
  for (let i = 0; i < 40; i++) {
    const t = ((i * 0.381966) % 1) * 4;
    const side = Math.floor(t);
    const f = (t - side) * 2 - 1;
    const x = side % 2 === 0 ? f * 3.2 : side === 1 ? 3.3 : -3.3;
    const z = side % 2 === 0 ? (side === 0 ? -2.3 : 2.3) : f * 2.2;
    spots.push({ p: at(x + between(rng, -0.04, 0.04), LEVEL.pad, z), s: between(rng, 0.48, 0.66), c: pickFrom(rng, LEAVES) });
  }
  return spots;
}
