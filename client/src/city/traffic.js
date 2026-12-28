import * as THREE from "three";
import { merge } from "./kit.js";
import { mulberry32 } from "./noise.js";
import { cityMaterial, glowMaterial } from "./uniforms.js";
import { LEVEL } from "./world.js";

const LANE = 0.21;
const CORNER = 0.34;

/**
 * Traffic runs on closed rounded-rectangle circuits: one per district, two over the river and
 * one around the ring road. Driving on the right falls out of the direction of each circuit.
 */
function circuit(x0, z0, x1, z1, clockwise) {
  const w = x1 - x0 - 2 * CORNER;
  const d = z1 - z0 - 2 * CORNER;
  const arc = (Math.PI / 2) * CORNER;
  const length = 2 * (w + d) + 4 * arc;
  const legs = [
    { len: w, x: x0 + CORNER, z: z0, dx: 1, dz: 0 },
    { len: d, x: x1, z: z0 + CORNER, dx: 0, dz: 1 },
    { len: w, x: x1 - CORNER, z: z1, dx: -1, dz: 0 },
    { len: d, x: x0, z: z1 - CORNER, dx: 0, dz: -1 },
  ];
  return {
    length,
    at(dist, out) {
      let s = ((dist % length) + length) % length;
      if (!clockwise) s = length - s;
      for (const leg of legs) {
        if (s <= leg.len) {
          out.x = leg.x + leg.dx * s;
          out.z = leg.z + leg.dz * s;
          out.angle = Math.atan2(leg.dx, leg.dz);
          break;
        }
        s -= leg.len;
        if (s <= arc) {
          const a = s / CORNER;
          const ex = leg.x + leg.dx * leg.len;
          const ez = leg.z + leg.dz * leg.len;
          // Right turn: the centre sits to the right of travel.
          const rx = -leg.dz;
          const rz = leg.dx;
          out.x = ex + leg.dx * Math.sin(a) * CORNER + rx * (1 - Math.cos(a)) * CORNER;
          out.z = ez + leg.dz * Math.sin(a) * CORNER + rz * (1 - Math.cos(a)) * CORNER;
          out.angle = Math.atan2(leg.dx * Math.cos(a) + rx * Math.sin(a), leg.dz * Math.cos(a) + rz * Math.sin(a));
          break;
        }
        s -= arc;
      }
      if (!clockwise) out.angle += Math.PI;
      return out;
    },
  };
}

const CIRCUITS = [
  { d: [0], path: circuit(-7.8 + LANE, -7.8 + LANE, -LANE, -2.05 - LANE, true), cars: 32 },
  { d: [1], path: circuit(LANE, -7.8 + LANE, 7.8 - LANE, -2.05 - LANE, true), cars: 32 },
  { d: [2], path: circuit(-7.8 + LANE, 2.05 + LANE, -LANE, 7.8 - LANE, true), cars: 32 },
  { d: [3], path: circuit(LANE, 2.05 + LANE, 7.8 - LANE, 7.8 - LANE, true), cars: 32 },
  { d: [0, 2], path: circuit(-7.8 + LANE, -2.05 + LANE, -LANE, 2.05 - LANE, true), cars: 20 },
  { d: [1, 3], path: circuit(LANE, -2.05 + LANE, 7.8 - LANE, 2.05 - LANE, true), cars: 20 },
  { d: [0, 1, 2, 3], path: circuit(-7.8 - LANE, -7.8 - LANE, 7.8 + LANE, 7.8 + LANE, false), cars: 44 },
];

const PAINT = ["#d8dde0", "#2d3b4a", "#b23a2e", "#e0a52b", "#3f6f94", "#f3f1ea", "#77828b", "#4f7a5c", "#1f242b"];

function withLamp(geom, colour, lamp = 0) {
  const n = geom.attributes.position.count;
  const c = new THREE.Color(colour);
  const colors = new Float32Array(n * 3);
  const lamps = new Float32Array(n).fill(lamp);
  for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geom.setAttribute("aLamp", new THREE.BufferAttribute(lamps, 1));
  return geom;
}

// Vehicles point along +z.
function vehicle(w, h, l, cabin) {
  const box = (bw, bh, bl, x, y, z, c, lamp) => withLamp(new THREE.BoxGeometry(bw, bh, bl).translate(x, y, z), c, lamp);
  const parts = [
    box(w, h * 0.5, l, 0, h * 0.35, 0, "#ffffff"),
    cabin
      ? box(w * 0.84, h * 0.42, l * 0.52, 0, h * 0.78, -l * 0.05, "#27313b")
      : box(w, h * 0.62, l * 0.68, 0, h * 0.86, -l * 0.15, "#ffffff"),
    box(w * 0.9, h * 0.16, l * 0.92, 0, h * 0.08, 0, "#14171a"),
  ];
  if (!cabin) parts.push(box(w * 0.94, h * 0.4, l * 0.22, 0, h * 0.74, l * 0.34, "#27313b"));
  for (const s of [-1, 1]) {
    parts.push(box(w * 0.24, h * 0.17, 0.012, s * w * 0.33, h * 0.42, l / 2, "#ffffff", 1));
    parts.push(box(w * 0.26, h * 0.16, 0.012, s * w * 0.33, h * 0.42, -l / 2, "#aa0000", 2));
  }
  return merge(parts);
}

function busGeometry() {
  const box = (bw, bh, bl, x, y, z, c, lamp) => withLamp(new THREE.BoxGeometry(bw, bh, bl).translate(x, y, z), c, lamp);
  const parts = [
    box(0.15, 0.17, 0.46, 0, 0.115, 0, "#ffffff"),
    box(0.153, 0.06, 0.4, 0, 0.14, 0, "#26323d"),
    box(0.13, 0.03, 0.42, 0, 0.018, 0, "#14171a"),
    box(0.12, 0.028, 0.3, 0, 0.21, 0, "#e9eef0"),
  ];
  for (const s of [-1, 1]) {
    parts.push(box(0.035, 0.026, 0.012, s * 0.05, 0.062, 0.23, "#ffffff", 1));
    parts.push(box(0.035, 0.026, 0.012, s * 0.05, 0.062, -0.23, "#aa0000", 2));
  }
  return merge(parts);
}

const BUSES_PER_DISTRICT = 5;

export function createTraffic() {
  const rng = mulberry32(90210);
  const group = new THREE.Group();
  const cars = [];
  CIRCUITS.forEach((c, ci) => {
    // Visit slots in a scattered order so cars join and leave evenly along the road.
    const order = Array.from({ length: c.cars }, (_, i) => [rng(), i])
      .sort((a, b) => a[0] - b[0])
      .map((pair) => pair[1]);
    for (let i = 0; i < c.cars; i++) {
      cars.push({ ci, slot: (i + rng() * 0.35) / c.cars, rank: order[i] / c.cars, truck: rng() < 0.2, scale: 0, paint: PAINT[Math.floor(rng() * PAINT.length)] });
    }
  });
  const travelled = CIRCUITS.map((c, i) => i * 3.7);

  const material = cityMaterial("car", { vertexColors: true, roughness: 0.35, metalness: 0.2 });
  const beamGeom = new THREE.PlaneGeometry(0.3, 0.75).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.012, 0.5);
  const beamMat = glowMaterial({ color: "#ffdca0", strength: 0.5, beam: true });
  const makeMesh = (geom, count, mat = material, shadow = true) => {
    const m = new THREE.InstancedMesh(geom, mat, count);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = shadow;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const lists = [cars.filter((c) => !c.truck), cars.filter((c) => c.truck)];
  const meshes = [
    makeMesh(vehicle(0.115, 0.1, 0.24, true), lists[0].length),
    makeMesh(vehicle(0.13, 0.15, 0.36, false), lists[1].length),
  ];
  const color = new THREE.Color();
  lists.forEach((list, m) => list.forEach((c, i) => meshes[m].setColorAt(i, color.set(c.paint))));

  const buses = [];
  const busCount = 4 * BUSES_PER_DISTRICT;
  const busMesh = makeMesh(busGeometry(), busCount);
  for (let i = 0; i < busCount; i++) busMesh.setColorAt(i, color.set("#e8b11f"));
  const beams = makeMesh(beamGeom, cars.length + busCount, beamMat, false);
  beams.renderOrder = 3;

  const spot = { x: 0, z: 0, angle: 0 };
  const dummy = new THREE.Object3D();

  function place(mesh, i, scale, beamIndex) {
    dummy.position.set(spot.x, LEVEL.road, spot.z);
    dummy.rotation.set(0, spot.angle, 0);
    dummy.scale.setScalar(Math.max(scale, 0.0001));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    beams.setMatrixAt(beamIndex, dummy.matrix);
  }

  function update(dt, t, traffic, jam) {
    CIRCUITS.forEach((c, i) => {
      const load = c.d.reduce((s, d) => s + traffic[d], 0) / c.d.length;
      const stuck = c.d.length === 1 ? jam[c.d[0]] : 0;
      c.load = load;
      c.stuck = stuck;
      travelled[i] += dt * THREE.MathUtils.lerp(1.15, 0.34, load) * (1 - stuck * 0.72);
    });

    let beam = 0;
    lists.forEach((list, m) => {
      list.forEach((car, i) => {
        const c = CIRCUITS[car.ci];
        const want = car.rank < 0.06 + c.load * 0.94 ? 1 : 0;
        car.scale += (want - car.scale) * Math.min(1, dt * 3);
        // Stop-and-go waves: in heavy traffic, bunches form and drift back down the road.
        const waves = 3;
        const phase = car.slot * Math.PI * 2 * waves;
        const bunch = (0.25 + 0.6 * c.stuck) * c.load * (c.path.length / (Math.PI * 2 * waves));
        c.path.at(car.slot * c.path.length + bunch * Math.sin(phase + t * 0.22) + travelled[car.ci], spot);
        place(meshes[m], i, car.scale, beam++);
      });
      meshes[m].instanceMatrix.needsUpdate = true;
    });

    for (let i = 0; i < busCount; i++) {
      const b = buses[i];
      if (!b) {
        spot.x = spot.z = 0;
        place(busMesh, i, 0, beam++);
        continue;
      }
      b.age += dt;
      b.dist += dt * (b.age < 9 ? 1.7 : 0.8);
      const pop = Math.min(1, b.age / 0.5);
      // The bus lane: slightly nearer the kerb, so it overtakes the queue.
      CIRCUITS[b.d].path.at(b.dist, spot);
      const nx = Math.cos(spot.angle);
      const nz = -Math.sin(spot.angle);
      spot.x -= nx * 0.13;
      spot.z -= nz * 0.13;
      place(busMesh, i, 1.15 * (1 + 0.7 * Math.sin(pop * Math.PI)) * pop, beam++);
    }
    busMesh.instanceMatrix.needsUpdate = true;
    beams.instanceMatrix.needsUpdate = true;
  }

  function addBus(d) {
    const mine = buses.filter((b) => b.d === d);
    if (mine.length >= BUSES_PER_DISTRICT) buses.splice(buses.indexOf(mine[0]), 1);
    // Enter on the side of the block that faces the camera.
    const len = CIRCUITS[d].path.length;
    buses.push({ d, dist: len * 0.52 + mine.length * 1.1, age: 0 });
  }

  return { group, update, addBus };
}
