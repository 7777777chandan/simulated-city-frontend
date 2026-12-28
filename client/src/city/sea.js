import * as THREE from "three";
import { cityMaterial, U } from "./uniforms.js";
import { CITY_ISLAND_SEED, domainWarpFbm, fbm2D, getIslandHeight, smoothstep } from "./noise.js";
import { LEVEL } from "./world.js";

const MAP_HALF = 15;
const H_MIN = -1.05;
const H_MAX = 0.6;

/** Water surface height, shared by the shader and anything that floats. */
export function sampleSea(x, z, t) {
  return (
    0.022 * Math.sin(x * 0.9 + t * 0.9) +
    0.018 * Math.sin(z * 1.15 - t * 0.75 + x * 0.35) +
    0.01 * Math.sin((x + z) * 2.1 + t * 1.6)
  );
}

export function createIsland() {
  const segs = 190;
  const geom = new THREE.PlaneGeometry(MAP_HALF * 2, MAP_HALF * 2, segs, segs).rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color("#6d9247");
  const meadow = new THREE.Color("#93a456");
  const sand = new THREE.Color("#d8c08d");
  const wet = new THREE.Color("#7d6f55");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getIslandHeight(x, z);
    pos.setY(i, y);
    const grain = fbm2D(x * 1.7, z * 1.7, CITY_ISLAND_SEED + 5, 2);
    c.lerpColors(grass, meadow, smoothstep(0.35, 0.7, domainWarpFbm(x, z, CITY_ISLAND_SEED + 55)));
    c.lerp(sand, 1 - smoothstep(-0.02, 0.05, y + (grain - 0.5) * 0.05));
    c.lerp(wet, 1 - smoothstep(-0.3, -0.1, y));
    c.multiplyScalar(0.86 + grain * 0.28);
    c.toArray(colors, i * 3);
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, cityMaterial("plain", { vertexColors: true, roughness: 0.96 }));
  mesh.receiveShadow = true;
  return mesh;
}

/** Seabed depth, baked once so the water shader can colour shallows and draw surf. */
function bakeHeightMap(size = 256) {
  const data = new Uint8Array(size * size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size) * 2 * MAP_HALF - MAP_HALF;
      const z = ((j + 0.5) / size) * 2 * MAP_HALF - MAP_HALF;
      const h = (getIslandHeight(x, z) - H_MIN) / (H_MAX - H_MIN);
      data[j * size + i] = Math.max(0, Math.min(255, Math.round(h * 255)));
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createSea(sky) {
  const geom = new THREE.CircleGeometry(90, 96, 0, Math.PI * 2).rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { ...U, ...sky, uDepth: { value: bakeHeightMap() } },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        vW = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight;
      uniform vec4 uOn, uPower;
      uniform vec3 uHorizon, uZenith, uSunColor, uSunDir;
      uniform sampler2D uDepth;
      varying vec3 vW;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float waves(vec2 p) {
        return noise(p * 1.1 + uTime * vec2(0.22, 0.13)) * 0.5
             + noise(p * 2.7 - uTime * vec2(0.20, 0.31)) * 0.28
             + noise(p * 6.1 + uTime * vec2(-0.35, 0.28)) * 0.14;
      }
      float seabed(vec2 p) {
        vec2 uv = p / ${(MAP_HALF * 2).toFixed(1)} + 0.5;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return ${H_MIN.toFixed(2)};
        return texture2D(uDepth, uv).r * ${(H_MAX - H_MIN).toFixed(2)} + ${H_MIN.toFixed(2)};
      }

      void main() {
        vec2 p = vW.xz;
        vec3 toCam = cameraPosition - vW;
        float dist = length(toCam);
        vec3 V = toCam / dist;
        float calm = exp(-dist * 0.028);
        float e = 0.05;
        float h0 = waves(p);
        vec3 N = normalize(vec3((h0 - waves(p + vec2(e, 0.0))) * 5.0 * calm, 1.0, (h0 - waves(p + vec2(0.0, e))) * 5.0 * calm));

        float depth = max(0.0, ${LEVEL.sea.toFixed(2)} - seabed(p + N.xz * 0.1));
        vec3 deep = mix(vec3(0.020, 0.135, 0.215), vec3(0.012, 0.040, 0.095), uNight);
        vec3 shallow = mix(vec3(0.115, 0.480, 0.500), vec3(0.035, 0.150, 0.215), uNight);
        vec3 body = mix(shallow, deep, smoothstep(0.02, 0.62, depth));

        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 R = reflect(-V, N);
        vec3 skyRef = mix(uHorizon, uZenith, smoothstep(0.0, 0.65, R.y));
        vec3 col = mix(body, skyRef, clamp(fres, 0.0, 1.0));

        vec3 H = normalize(V + uSunDir);
        col += uSunColor * pow(max(dot(N, H), 0.0), 240.0) * mix(1.5, 1.1, uNight);

        // City lights smeared across the water, strongest off the towers.
        float shore = exp(-max(0.0, length(max(abs(p) - 9.2, 0.0))) * 1.15);
        float lights = dot(uOn * uPower, vec4(0.20, 0.42, 0.26, 0.12));
        float streak = smoothstep(0.52, 0.95, noise(vec2((p.x - p.y) * 5.5 + N.x * 5.0, (p.x + p.y) * 0.9 + N.z * 4.0)));
        col += vec3(1.0, 0.60, 0.26) * streak * shore * lights * uNight * 0.2 * smoothstep(0.03, 0.2, depth);

        // Surf: a steady edge plus slow sets rolling in.
        float swell = noise(p * 2.2 + uTime * 0.25);
        float edge = 1.0 - smoothstep(0.0, 0.05 + swell * 0.05, depth);
        float set = smoothstep(0.55, 0.95, sin(depth * 34.0 + uTime * 1.1 + swell * 3.0)) * (1.0 - smoothstep(0.06, 0.24, depth)) * smoothstep(0.3, 0.7, swell);
        float foam = clamp(edge * 0.75 + set * 0.45, 0.0, 1.0);
        col = mix(col, mix(vec3(0.92, 0.96, 0.97), vec3(0.42, 0.52, 0.66), uNight), foam * 0.8);

        float haze = 1.0 - exp(-pow(max(0.0, dist - 22.0) * 0.024, 1.5));
        col = mix(col, uHorizon, haze);
        gl_FragColor = vec4(col, mix(0.72, 1.0, smoothstep(0.0, 0.22, depth)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = LEVEL.sea;
  mesh.renderOrder = 1;
  return mesh;
}
