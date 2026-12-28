import * as THREE from "three";
import { getHarbourOffset, getRiverHalfWidth, getTerrainHeight } from "./noise.js";
import { zRiver } from "./worldConstants.js";

export const WATER_Y = -0.055;
export const WEIR_X = 2.6;

/**
 * Calm miniature-scale Gerstner wave components shared between JS boat physics and GLSL shader.
 * Each wave: [dirX, dirZ, amplitude, wavelength, speed]
 */
export const GERSTNER_WAVES = [
  [0.92, 0.39, 0.0085, 1.45, 1.45],
  [0.64, -0.77, 0.0065, 1.05, 1.75],
  [-0.45, 0.89, 0.0045, 0.78, 2.05],
  [0.99, -0.14, 0.0035, 0.56, 2.35],
];

/**
 * Samples the exact Gerstner wave height and normal at (x, z, time) in JS
 * so boats float, pitch, and roll in lockstep with the water shader.
 */
export function sampleGerstnerSurface(x, z, time) {
  let dy = 0;
  let dHx = 0;
  let dHz = 0;

  for (let i = 0; i < GERSTNER_WAVES.length; i++) {
    const [dx, dz, amp, wl, speed] = GERSTNER_WAVES[i];
    const k = (Math.PI * 2) / wl;
    const phase = k * (dx * x + dz * z) - speed * time;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    dy += amp * s;
    dHx += dx * amp * k * c;
    dHz += dz * amp * k * c;
  }

  const len = Math.hypot(-dHx, 1, -dHz) || 1;
  const nx = -dHx / len;
  const ny = 1 / len;
  const nz = -dHz / len;

  return {
    y: WATER_Y + dy,
    nx,
    ny,
    nz,
    pitch: Math.atan2(dHz, 1),
    roll: -Math.atan2(dHx, 1),
  };
}

/**
 * Computes distance to nearest bridge pier or weir for foam masking.
 */
function computePierProximity(x, z) {
  const piers = [
    [-8.25, zRiver(-7.8) - 0.75],
    [-7.35, zRiver(-7.8) - 0.75],
    [-8.25, zRiver(-7.8) + 0.75],
    [-7.35, zRiver(-7.8) + 0.75],
    [-0.6, zRiver(0) - 0.95],
    [0.6, zRiver(0) - 0.95],
    [-0.6, zRiver(0) + 0.95],
    [0.6, zRiver(0) + 0.95],
    [7.18, zRiver(7.8) - 0.95],
    [8.42, zRiver(7.8) - 0.95],
    [7.18, zRiver(7.8) + 0.95],
    [8.42, zRiver(7.8) + 0.95],
  ];
  let minD = 99;
  for (const [px, pz] of piers) {
    const d = Math.hypot(x - px, z - pz);
    if (d < minD) minD = d;
  }
  const pierFactor = Math.max(0, 1 - minD / 0.34);

  // Weir crest foam around x = WEIR_X
  const weirDist = Math.abs(x - WEIR_X);
  const weirFactor = weirDist < 0.36 ? 1 - weirDist / 0.36 : 0;

  return Math.max(pierFactor, weirFactor);
}

/**
 * Subdivided river + harbour cove BufferGeometry with per-vertex depth and pier proximity.
 */
export function buildHarbourRiverWaterGeometry(segsX = 84, segsZ = 14) {
  const minX = -9.48;
  const maxX = 9.48;
  const positions = [];
  const depths = [];
  const pierProxs = [];
  const indices = [];

  for (let ix = 0; ix <= segsX; ix++) {
    const u = ix / segsX;
    const x = minX + u * (maxX - minX);
    const rc = zRiver(x);
    const halfW = getRiverHalfWidth(x) + 0.24;
    const harbourExtra = getHarbourOffset(x);
    const zStart = rc - halfW;
    const zEnd = rc + halfW + harbourExtra;

    for (let iz = 0; iz <= segsZ; iz++) {
      const v = iz / segsZ;
      const z = zStart + v * (zEnd - zStart);
      const bedY = getTerrainHeight(x, z);
      const depth = Math.max(0, WATER_Y - bedY);
      const pierProx = computePierProximity(x, z);

      positions.push(x, WATER_Y, z);
      depths.push(depth);
      pierProxs.push(pierProx);
    }
  }

  const rowStride = segsZ + 1;
  for (let ix = 0; ix < segsX; ix++) {
    for (let iz = 0; iz < segsZ; iz++) {
      const a = ix * rowStride + iz;
      const b = a + 1;
      const c = (ix + 1) * rowStride + iz;
      const d = c + 1;
      indices.push(a, b, c, c, b, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
  geom.setAttribute("aPierProx", new THREE.Float32BufferAttribute(pierProxs, 1));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveCount;

  attribute float aDepth;
  attribute float aPierProx;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepth;
  varying float vPierProx;

  void addGerstner(vec2 dir, float amp, float wl, float speed, vec3 p, inout vec3 disp, inout vec2 slope) {
    float k = 6.2831853 / wl;
    float phase = k * dot(dir, p.xz) - speed * uTime;
    float s = sin(phase);
    float c = cos(phase);
    float q = 0.28;
    disp.x += q * amp * dir.x * c;
    disp.z += q * amp * dir.y * c;
    disp.y += amp * s;
    slope += dir * (amp * k * c);
  }

  void main() {
    vec3 p = position;
    // Calm waves near shore (fade amplitude slightly where depth is near zero)
    float shoreDamp = smoothstep(0.0, 0.14, aDepth);
    vec3 disp = vec3(0.0);
    vec2 slope = vec2(0.0);

    addGerstner(vec2(0.92, 0.39), 0.0085 * shoreDamp, 1.45, 1.45, p, disp, slope);
    addGerstner(vec2(0.64, -0.77), 0.0065 * shoreDamp, 1.05, 1.75, p, disp, slope);
    if (uWaveCount > 2.5) {
      addGerstner(vec2(-0.45, 0.89), 0.0045 * shoreDamp, 0.78, 2.05, p, disp, slope);
      addGerstner(vec2(0.99, -0.14), 0.0035 * shoreDamp, 0.56, 2.35, p, disp, slope);
    }

    vec3 displaced = p + disp;
    vec3 norm = normalize(vec3(-slope.x, 1.0, -slope.y));

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * norm);
    vDepth = aDepth;
    vPierProx = aPierProx;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uQuality;        // 1.0 = High/Med, 0.0 = Low (cheaper Fresnel)
  uniform float uEnableCaustics; // 1.0 = High/Med, 0.0 = Low
  uniform float uDullness;
  uniform vec3 uSunDir;
  uniform vec3 uSkyColor;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec2 uBoatPos;
  uniform vec2 uBoatDir;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepth;
  varying float vPierProx;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float causticPattern(vec2 uv, float t) {
    float c1 = sin(uv.x * 7.5 + t * 1.6 + sin(uv.y * 6.2 - t * 1.2));
    float c2 = sin(uv.y * 8.1 - t * 1.4 + cos(uv.x * 5.8 + t * 1.1));
    float v = 1.0 - abs(c1 + c2) * 0.5;
    return pow(clamp(v, 0.0, 1.0), 4.0);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Depth absorption: clear turquoise shallows -> deep river blue
    float absorb = 1.0 - exp(-vDepth * 5.2);
    vec3 baseWater = mix(uShallowColor, uDeepColor, clamp(absorb, 0.0, 1.0));
    // Desaturate slightly when pollution is high or power is off
    baseWater = mix(baseWater, vec3(0.36, 0.44, 0.43), clamp(uDullness * 0.65, 0.0, 0.55));

    // Animated caustics strictly on shallow riverbed (disabled on Low)
    if (uEnableCaustics > 0.5) {
      float shallowMask = smoothstep(0.02, 0.14, vDepth) * (1.0 - smoothstep(0.22, 0.34, vDepth));
      float caus = causticPattern(vWorldPos.xz * 1.7, uTime);
      baseWater += vec3(0.45, 0.85, 0.82) * caus * shallowMask * 0.42;
    }

    // Schlick Fresnel reflection (stronger at shallow viewing angles)
    float NdotV = max(dot(N, V), 0.0);
    float fresnel = 0.03 + 0.97 * pow(1.0 - NdotV, 4.2);

    vec3 reflColor = uSkyColor;
    if (uQuality > 0.5) {
      // Sun specular sparkle + sky horizon gradient
      vec3 R = reflect(-V, N);
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 72.0);
      reflColor = mix(uSkyColor * 0.85, uSkyColor * 1.15, clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
      baseWater += vec3(1.0, 0.96, 0.84) * spec * 0.65;
    }
    vec3 color = mix(baseWater, reflColor, fresnel * (uQuality > 0.5 ? 0.72 : 0.48));

    // Foam maps along shores, bridge piers, weir, and boat wake
    float foamNoise = valueNoise(vWorldPos.xz * 8.5 + vec2(uTime * 0.45, -uTime * 0.25));
    float shoreFoam = (1.0 - smoothstep(0.01, 0.11, vDepth)) * smoothstep(0.32, 0.72, foamNoise);
    float pierFoam = smoothstep(0.2, 0.85, vPierProx) * smoothstep(0.28, 0.74, foamNoise);

    // Boat V-wake behind uBoatPos along uBoatDir
    vec2 rel = vWorldPos.xz - uBoatPos;
    vec2 fwd = normalize(uBoatDir + vec2(0.0001, 0.0));
    vec2 right = vec2(-fwd.y, fwd.x);
    float along = dot(rel, fwd);      // negative behind boat
    float side = abs(dot(rel, right));
    float behindMask = smoothstep(-1.5, -0.1, along) * (1.0 - smoothstep(-0.08, 0.18, along));
    float vDist = abs(side - max(0.0, -along) * 0.32);
    float wakeFoam = behindMask * (1.0 - smoothstep(0.03, 0.14, vDist)) * smoothstep(0.25, 0.7, foamNoise);

    float totalFoam = clamp(shoreFoam * 0.75 + pierFoam * 0.85 + wakeFoam * 0.95, 0.0, 1.0);
    color = mix(color, vec3(0.95, 0.98, 1.0), totalFoam * 0.85);

    // Subtle edge alpha fade right at shoreline
    float alpha = smoothstep(0.0, 0.045, vDepth) * 0.94 + totalFoam * 0.06;
    gl_FragColor = vec4(color, clamp(alpha, 0.45, 0.98));
  }
`;

export function createWaterShaderMaterial({ isEvening = false, detailLevel = "high" } = {}) {
  const isLow = detailLevel === "low";
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWaveCount: { value: isLow ? 2 : 4 },
      uQuality: { value: isLow ? 0 : 1 },
      uEnableCaustics: { value: isLow ? 0 : 1 },
      uDullness: { value: 0 },
      uSunDir: { value: new THREE.Vector3(14, 20, 12).normalize() },
      uSkyColor: { value: new THREE.Color(isEvening ? "#7B93B8" : "#CFE6FA") },
      uShallowColor: { value: new THREE.Color(isEvening ? "#2C8A82" : "#38C9B8") },
      uDeepColor: { value: new THREE.Color(isEvening ? "#0C2D52" : "#0F4C81") },
      uBoatPos: { value: new THREE.Vector2(1.5, zRiver(1.5)) },
      uBoatDir: { value: new THREE.Vector2(1, 0) },
    },
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
  });
}
