import * as THREE from "three";
import { merge } from "./kit.js";
import { mulberry32 } from "./noise.js";
import { plantingSpots } from "./plan.js";
import { sampleSea } from "./sea.js";
import { cityMaterial, glowMaterial, U } from "./uniforms.js";
import { DISTRICT_CENTERS, DISTRICT_IDS, LEVEL } from "./world.js";

const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (rt, rb, h, x = 0, y = 0, z = 0, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z);

/** A plain lit part whose emissive glow can be faded by the caller. */
function lamp(color, strength = 1) {
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.6 });
  m.userData.strength = strength;
  return m;
}

const outBack = (x) => {
  const t = Math.min(1, Math.max(0, x)) - 1;
  return 1 + 2.4 * t * t * t + 1.4 * t * t;
};

/** Everything in the city that moves by itself and is not a car. */
export function createMachinery(plan) {
  const group = new THREE.Group();
  const updates = [];
  const mesh = (geom, mat, parent = group, shadow = true) => {
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const paint = (c, o) => cityMaterial("plain", { color: c, ...o });
  const white = paint("#eef0ee", { roughness: 0.5 });
  const steel = paint("#a9b2b9", { roughness: 0.4, metalness: 0.5 });

  /* Street lamps: bulbs plus a pool of light on the road under each. */
  {
    const n = plan.lamps.length;
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 8, 6), glowBulb("#ffd49a"), n);
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), glowMaterial({ color: "#ff9d4a", strength: 0.62 }), n);
    const o = new THREE.Object3D();
    plan.lamps.forEach(([x, y, z], i) => {
      o.position.set(x, y, z);
      o.updateMatrix();
      bulbs.setMatrixAt(i, o.matrix);
      o.position.set(x, LEVEL.lot + 0.018, z);
      o.updateMatrix();
      pools.setMatrixAt(i, o.matrix);
    });
    bulbs.frustumCulled = pools.frustumCulled = false;
    pools.renderOrder = 2;
    group.add(bulbs, pools);
  }

  /* Lit signs */
  for (const s of plan.signs) {
    const m = mesh(box(...s.s), lamp(s.c, 1.6), group, false);
    m.position.set(...s.p);
    const d = (s.p[0] < 0 ? 0 : 1) + (s.p[2] < 0 ? 0 : 2);
    updates.push(({ on, night }) => (m.material.emissiveIntensity = on[d] * (0.35 + night * 1.5)));
  }

  /* Aircraft warning lights blink slowly, out of step with each other. */
  plan.beacons.forEach((p, i) => {
    const m = mesh(new THREE.SphereGeometry(0.035, 8, 6), lamp("#ff2a1a", 1), group, false);
    m.position.set(...p);
    updates.push(({ t }) => (m.material.emissiveIntensity = Math.pow(0.5 + 0.5 * Math.sin(t * 2 + i * 1.9), 6) * 5));
  });

  /* Lighthouse: lamp and a sweeping beam */
  if (plan.lighthouse) {
    const head = mesh(cyl(0.12, 0.12, 0.16), lamp("#fff0c4", 3), group, false);
    head.position.set(...plan.lighthouse);
    const beamGeom = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0).rotateZ(Math.PI / 2);
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uNight: U.uNight },
      vertexShader: "varying vec2 v; void main(){ v = vec2(position.x, position.y); vec3 p = position; p.y *= 0.15 + p.x * 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
      fragmentShader: "uniform float uNight; varying vec2 v; void main(){ float a = pow(1.0 - v.x, 1.7) * pow(1.0 - abs(v.y) * 2.0, 1.4); gl_FragColor = vec4(vec3(1.0, 0.9, 0.66) * a * uNight * 0.75, 1.0); }",
    });
    const beams = new THREE.Group();
    beams.position.copy(head.position);
    for (const tilt of [0, Math.PI / 2]) {
      const b = new THREE.Mesh(beamGeom, beamMat);
      b.scale.set(7, 1.7, 1);
      b.rotation.x = tilt;
      b.renderOrder = 4;
      beams.add(b);
    }
    group.add(beams);
    updates.push(({ t }) => (beams.rotation.y = -t * 0.55));
  }

  /* Elevated train */
  {
    const train = new THREE.Group();
    const windows = lamp("#ffd9a0", 1);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.56;
      mesh(box(0.53, 0.2, 0.19, x, 0.13), white, train);
      mesh(box(0.532, 0.04, 0.193, x, 0.06), paint("#1f5fae"), train, false);
      mesh(box(0.46, 0.075, 0.195, x, 0.155), windows, train, false);
    }
    train.position.set(0, 0.97, -2.62);
    group.add(train);
    // Out and back, easing into a stop at both stations.
    const stops = [-7.2, -3.9, 3.9, 7.2, 3.9, -3.9];
    let clock = 0;
    updates.push(({ dt, on, night }) => {
      const x = train.position.x;
      const live = on[x < 0 ? 0 : 1];
      clock += dt * 0.17 * (live > 0.5 ? 1 : 0);
      const i = Math.floor(clock) % stops.length;
      const f = Math.min(1, (clock % 1) / 0.78);
      const e = f * f * (3 - 2 * f);
      train.position.x = stops[i] + (stops[(i + 1) % stops.length] - stops[i]) * e;
      windows.emissiveIntensity = live * (0.3 + night * 1.5);
    });
  }

  /* Wind turbines, geared to the Green Zone's supply */
  plan.turbines.forEach(({ p, h }, i) => {
    const g = new THREE.Group();
    g.position.set(...p);
    g.rotation.y = 0.55;
    mesh(cyl(0.022, 0.05, h, 0, h / 2), white, g);
    mesh(box(0.07, 0.07, 0.17, 0, h, 0.02), white, g);
    const blade = new THREE.CylinderGeometry(0.008, 0.032, 0.72, 5).scale(1, 1, 0.3).translate(0, 0.36, 0);
    const blades = [0, 1, 2].map((k) => blade.clone().rotateZ((k * Math.PI * 2) / 3));
    const rotor = mesh(merge([...blades, new THREE.SphereGeometry(0.045, 8, 6)]), white, g);
    rotor.position.set(0, h, 0.13);
    blade.dispose();
    group.add(g);
    let speed = 0;
    updates.push(({ dt, on }) => {
      speed += (on[3] * (1.9 - i * 0.2) - speed) * Math.min(1, dt * 0.7);
      rotor.rotation.z -= speed * dt;
    });
  });

  /* Ferris wheel */
  if (plan.wheel) {
    const R = 0.72;
    const g = new THREE.Group();
    g.position.set(...plan.wheel);
    g.rotation.y = 0.5;
    const spin = new THREE.Group();
    spin.position.y = R + 0.16;
    const rims = [];
    for (const z of [-0.07, 0.07]) {
      rims.push(new THREE.TorusGeometry(R, 0.012, 5, 40).translate(0, 0, z));
      for (let k = 0; k < 6; k++) rims.push(box(0.01, R * 2, 0.01, 0, 0, z).rotateZ((k * Math.PI) / 6));
    }
    mesh(merge(rims), white, spin);
    const bulbMat = lamp("#ffcf7a", 1);
    const bulbs = [];
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      bulbs.push(new THREE.SphereGeometry(0.018, 5, 4).translate(Math.cos(a) * R, Math.sin(a) * R, 0.09));
    }
    mesh(merge(bulbs), bulbMat, spin, false);
    const cars = [];
    ["#c8402c", "#e8b11f", "#2f6f9f", "#3b7f5c"].forEach((c, ci) => {
      for (let k = 0; k < 3; k++) {
        const cab = mesh(cyl(0.05, 0.05, 0.09), paint(c), g);
        cars.push({ cab, a: ((ci + k * 4) / 12) * Math.PI * 2 });
      }
    });
    const legs = [];
    for (const z of [-0.12, 0.12]) for (const s of [-1, 1]) legs.push(box(0.03, 0.95, 0.03).rotateZ(s * 0.32).translate(s * 0.14, (R + 0.16) / 2, z));
    mesh(merge(legs), steel, g);
    g.add(spin);
    group.add(g);
    let speed = 0;
    updates.push(({ dt, on, night }) => {
      speed += (on[3] * 0.24 - speed) * Math.min(1, dt * 0.8);
      spin.rotation.z += speed * dt;
      bulbMat.emissiveIntensity = on[3] * (0.2 + night * 2.4);
      for (const { cab, a } of cars) {
        const q = a + spin.rotation.z;
        cab.position.set(Math.cos(q) * R, spin.position.y + Math.sin(q) * R - 0.06, 0);
      }
    });
  }

  /* Gantry crane shuttling over the container yard */
  if (plan.gantry) {
    const yellow = paint("#e0a020", { roughness: 0.55 });
    const frame = new THREE.Group();
    frame.position.set(...plan.gantry);
    const parts = [];
    for (const x of [-1.02, 1.02]) {
      for (const z of [-0.18, 0.18]) parts.push(box(0.07, 1.1, 0.07, x, 0.55, z));
      parts.push(box(0.07, 0.07, 0.42, x, 0.12, 0));
    }
    for (const z of [-0.13, 0.13]) parts.push(box(2.2, 0.09, 0.06, 0, 1.12, z));
    mesh(merge(parts), yellow, frame);
    const trolley = new THREE.Group();
    mesh(box(0.2, 0.08, 0.34, 0, 1.2, 0), steel, trolley);
    const cable = mesh(box(0.012, 1, 0.012, 0, -0.5, 0), steel, trolley, false);
    cable.position.y = 1.16;
    const load = mesh(box(0.41, 0.15, 0.17), paint("#c8452f"), trolley);
    frame.add(trolley);
    group.add(frame);
    let clock = 0;
    updates.push(({ dt, on }) => {
      clock += dt * on[2];
      frame.position.z = plan.gantry[2] + Math.sin(clock * 0.13) * 0.5;
      trolley.position.x = Math.sin(clock * 0.42) * 0.72;
      const drop = 0.28 + 0.24 * (0.5 + 0.5 * Math.sin(clock * 0.84 + 1.2));
      cable.scale.y = drop;
      load.position.y = 1.16 - drop - 0.07;
    });
  }

  /* Cooling towers and glasshouses */
  {
    const profile = [[0.46, 0], [0.38, 0.34], [0.3, 0.8], [0.29, 1.0], [0.33, 1.32], [0.31, 1.32], [0.26, 1.0]].map(([r, y]) => new THREE.Vector2(r, y));
    const shell = new THREE.LatheGeometry(profile, 32);
    const mat = paint("#d6d0c4", { side: THREE.DoubleSide, roughness: 0.95 });
    for (const p of plan.coolers) mesh(shell, mat).position.set(...p);

    const glass = cityMaterial("plain", { color: "#bfe6ea", transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
    const wire = new THREE.LineBasicMaterial({ color: "#eaf4f2", transparent: true, opacity: 0.75 });
    const glow = lamp("#ffcc80", 1);
    for (const { p, r } of plan.domes) {
      const sphere = new THREE.IcosahedronGeometry(r / 2, 2);
      const pos = sphere.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(0, pos.getY(i)) * 0.9);
      const d = mesh(sphere, glass, group, false);
      d.position.set(...p);
      d.renderOrder = 3;
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(sphere, 1), wire);
      lines.position.set(...p);
      group.add(lines);
      const l = mesh(new THREE.SphereGeometry(0.05, 8, 6), glow, group, false);
      l.position.set(p[0], p[1] + r * 0.3, p[2]);
    }
    updates.push(({ on, night }) => {
      glow.emissiveIntensity = on[3] * night * 5;
      wire.opacity = 0.7 - night * (0.58 - on[3] * 0.3);
    });
  }

  /* Pond with a fountain */
  if (plan.pond) {
    const { p, rx, rz } = plan.pond;
    const pond = mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(rx, 1, rz), cityMaterial("plain", { color: "#2f7d86", roughness: 0.06, metalness: 0.1 }), group, false);
    pond.position.set(...p);
    mesh(cyl(0.1, 0.13, 0.06), paint("#d9d2c3")).position.set(p[0], p[1] + 0.03, p[2]);
  }

  /* Boats: a ferry on a wide circuit and three sailing boats */
  const boats = [];
  {
    const hull = (l, w, h) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, -l / 2).lineTo(w / 2, -l / 2).lineTo(w / 2, l * 0.2).quadraticCurveTo(w / 2, l * 0.42, 0, l / 2).quadraticCurveTo(-w / 2, l * 0.42, -w / 2, l * 0.2).closePath();
      return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).rotateY(Math.PI);
    };
    const boatWhite = new THREE.MeshStandardMaterial({ color: "#f0efe9", roughness: 0.5 });
    const boatBlue = new THREE.MeshStandardMaterial({ color: "#1f4f86", roughness: 0.5 });
    const cabinLight = lamp("#ffd7a1", 1);
    const ferry = new THREE.Group();
    mesh(hull(1.3, 0.42, 0.16), boatBlue, ferry);
    mesh(box(0.34, 0.13, 0.8, 0, 0.225, 0), boatWhite, ferry);
    mesh(box(0.345, 0.05, 0.72, 0, 0.23, 0), cabinLight, ferry, false);
    mesh(box(0.24, 0.1, 0.34, 0, 0.34, -0.1), boatWhite, ferry);
    mesh(cyl(0.05, 0.05, 0.16, 0, 0.44, 0.1), new THREE.MeshStandardMaterial({ color: "#c8402c" }), ferry);
    boats.push({ g: ferry, rx: 14.2, rz: 13.4, speed: 0.035, a: 0.9, roll: 0.02 });
    const sail = new THREE.Shape();
    sail.moveTo(0, 0).lineTo(0.3, 0.02).lineTo(0.02, 0.72).closePath();
    [["#f7f4ea", 13.0, 0.4, 0.022], ["#e07a4a", 15.2, 2.5, -0.018], ["#f7f4ea", 12.8, 4.4, 0.026]].forEach(([c, r, a, speed]) => {
      const g = new THREE.Group();
      mesh(hull(0.52, 0.16, 0.07), boatWhite, g);
      mesh(cyl(0.008, 0.01, 0.85, 0, 0.46, 0.02, 6), boatWhite, g);
      const s = mesh(new THREE.ShapeGeometry(sail), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 }), g);
      s.position.set(0, 0.12, 0.01);
      s.rotation.y = Math.PI / 2 + 0.25;
      boats.push({ g, rx: r, rz: r * 0.96, speed, a, roll: 0.09 });
    });
    for (const b of boats) group.add(b.g);
    updates.push(({ t, night }) => {
      cabinLight.emissiveIntensity = 0.2 + night * 2;
      for (const b of boats) {
        const a = b.a + t * b.speed;
        const x = Math.cos(a) * b.rx;
        const z = Math.sin(a) * b.rz;
        const s = Math.sign(b.speed);
        b.g.position.set(x, LEVEL.sea + sampleSea(x, z, t) - 0.03, z);
        // YXZ order keeps roll about the boat's own keel.
        b.g.rotation.set(Math.sin(t * 0.9 + b.a) * b.roll * 0.4, Math.atan2(-Math.sin(a) * b.rx * s, Math.cos(a) * b.rz * s), Math.sin(t * 1.2 + b.a * 3) * b.roll, "YXZ");
      }
    });
  }

  /* Trees planted by the player: persistent, and they spring up one after another. */
  const planted = [];
  const MAX_PLANTED = 160;
  const leafGeom = new THREE.IcosahedronGeometry(0.34, 2).scale(1, 1.1, 1).translate(0, 0.62, 0);
  const newLeaves = new THREE.InstancedMesh(leafGeom, cityMaterial("leaf", { roughness: 0.9 }), MAX_PLANTED);
  const newTrunks = new THREE.InstancedMesh(cyl(0.03, 0.045, 0.4, 0, 0.2), cityMaterial("plain", { color: "#5f4632" }), MAX_PLANTED);
  newLeaves.castShadow = true;
  newLeaves.count = newTrunks.count = 0;
  newLeaves.frustumCulled = newTrunks.frustumCulled = false;
  newLeaves.setColorAt(0, new THREE.Color("#5f9142"));
  group.add(newLeaves, newTrunks);
  const spots = DISTRICT_IDS.map(plantingSpots);
  const used = [0, 0, 0, 0];
  function plantTrees(d, t) {
    const col = new THREE.Color();
    for (let i = 0; i < 10 && used[d] < spots[d].length; i++) {
      const s = spots[d][used[d]++];
      newLeaves.setColorAt(planted.length, col.set(s.c));
      planted.push({ ...s, born: t + 0.15 + i * 0.09 });
    }
    newLeaves.instanceColor.needsUpdate = true;
    newLeaves.count = newTrunks.count = planted.length;
  }
  {
    const o = new THREE.Object3D();
    updates.push(({ t }) => {
      let changed = false;
      planted.forEach((s, i) => {
        if (s.done) return;
        const age = (t - s.born) / 0.75;
        o.position.set(...s.p);
        o.scale.setScalar(Math.max(0.0001, age <= 0 ? 0 : outBack(age) * s.s));
        o.updateMatrix();
        newLeaves.setMatrixAt(i, o.matrix);
        newTrunks.setMatrixAt(i, o.matrix);
        s.done = age >= 1;
        changed = true;
      });
      if (changed) newLeaves.instanceMatrix.needsUpdate = newTrunks.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    group,
    plantTrees,
    update(state) {
      for (const fn of updates) fn(state);
    },
  };
}

function glowBulb(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uOn: U.uOn, uNight: U.uNight, uColor: { value: new THREE.Color(color) } },
    vertexShader: `varying vec2 p; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec4 uOn; uniform float uNight; uniform vec3 uColor; varying vec2 p;
      void main(){ int d = p.x < 0.0 ? (p.y < 0.0 ? 0 : 2) : (p.y < 0.0 ? 1 : 3);
        gl_FragColor = vec4(mix(vec3(0.55), uColor * 3.4, uNight) * mix(0.12, 1.0, uOn[d]), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * Air you can see. Smog hangs over each district in proportion to its pollution reading,
 * and the power station's chimneys thicken with industrial pollution.
 */
export function createAir(plan) {
  const rng = mulberry32(5150);
  const origin = [];
  const seed = [];
  const kind = [];
  const SMOG = 46;
  DISTRICT_IDS.forEach((id) => {
    const [cx, , cz] = DISTRICT_CENTERS[id];
    for (let i = 0; i < SMOG; i++) {
      origin.push(cx + (rng() - 0.5) * 6.6, 0.45 + rng() * 1.35, cz + (rng() - 0.5) * 4.6);
      seed.push(rng());
      kind.push(0);
    }
  });
  for (const s of plan.stacks) {
    for (let i = 0; i < 20; i++) {
      origin.push(...s.p);
      seed.push(i / 20 + rng() * 0.02);
      kind.push(s.dark ? 1 : 2);
    }
  }
  for (let i = 0; i < 46; i++) {
    origin.push(plan.pond.p[0], plan.pond.p[1] + 0.06, plan.pond.p[2]);
    seed.push(rng());
    kind.push(3);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(origin, 3));
  geom.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  geom.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
  const uScale = { value: 900 };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...U, uScale },
    vertexShader: /* glsl */ `
      attribute float aSeed, aKind;
      uniform float uTime, uScale, uNight; uniform vec4 uPollution, uOn;
      varying float vAlpha; varying vec3 vColor; varying float vSpin;
      void main() {
        vec3 p = position;
        int d = p.x < 0.0 ? (p.z < 0.0 ? 0 : 2) : (p.z < 0.0 ? 1 : 3);
        float size;
        vSpin = aSeed * 6.283 + uTime * 0.05;
        if (aKind < 0.5) {
          float amount = smoothstep(0.22, 0.95, uPollution[d]);
          p.x += sin(uTime * 0.11 + aSeed * 50.0) * 0.7;
          p.z += cos(uTime * 0.09 + aSeed * 37.0) * 0.5;
          size = 1.7 + aSeed * 1.4;
          vAlpha = amount * 0.125;
          vColor = mix(vec3(0.56, 0.49, 0.37), vec3(0.42, 0.34, 0.33), uNight);
        } else if (aKind < 2.5) {
          bool dark = aKind < 1.5;
          float life = fract(aSeed + uTime * (dark ? 0.13 : 0.10));
          p.y += life * (dark ? 2.5 : 1.7);
          p.x += life * life * 2.0 + sin(aSeed * 40.0 + uTime * 0.4) * 0.12 * life;
          p.z += sin(aSeed * 71.0) * 0.35 * life;
          size = mix(dark ? 0.22 : 0.5, dark ? 1.7 : 1.5, life);
          float flow = dark ? smoothstep(0.1, 0.9, uPollution[2]) : 0.75;
          vAlpha = smoothstep(0.0, 0.08, life) * pow(1.0 - life, 1.5) * flow * uOn[2] * (dark ? 0.62 : 0.4);
          vColor = dark ? mix(vec3(0.24, 0.22, 0.22), vec3(0.20, 0.16, 0.18), uNight) : mix(vec3(0.92), vec3(0.50, 0.50, 0.62), uNight);
        } else {
          float life = fract(aSeed + uTime * 0.7);
          float a = aSeed * 211.0;
          p.y += life * 1.5 - life * life * 1.75;
          p.x += cos(a) * life * 0.24; p.z += sin(a) * life * 0.24;
          size = 0.075;
          vAlpha = uOn[3] * (1.0 - life) * 0.9;
          vColor = mix(vec3(0.95, 0.98, 1.0), vec3(0.75, 0.86, 1.0), uNight);
        }
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = size * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha; varying vec3 vColor; varying float vSpin;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float a = atan(q.y, q.x) + vSpin;
        float r = length(q) * 2.0 * (1.0 + 0.10 * sin(a * 3.0) + 0.06 * sin(a * 5.0 + 1.0));
        float m = smoothstep(1.0, 0.0, r);
        if (m * vAlpha < 0.003) discard;
        gl_FragColor = vec4(vColor, m * vAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geom, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return { points, uScale };
}
