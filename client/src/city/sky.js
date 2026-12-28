import * as THREE from "three";
import { U } from "./uniforms.js";

const srgb = (hex) => new THREE.Color(hex);

const DAY = {
  horizon: srgb("#cfe0ea"),
  zenith: srgb("#4d8fc4"),
  glow: srgb("#fff1d2"),
  sun: srgb("#fff0d4"),
  sunLight: 3.3,
  hemiSky: srgb("#cfe5fb"),
  hemiGround: srgb("#8f8468"),
  hemi: 1.15,
  env: 0.5,
  exposure: 0.92,
};
const DUSK = {
  horizon: srgb("#6b6f9c"),
  zenith: srgb("#1a2c5c"),
  glow: srgb("#ff9a5c"),
  sun: srgb("#8fa8e8"),
  sunLight: 1.05,
  hemiSky: srgb("#5f7cc4"),
  hemiGround: srgb("#4a3a44"),
  hemi: 0.95,
  env: 0.42,
  exposure: 1.08,
};
const GREY = srgb("#8b939c");

export function createSky() {
  const uniforms = {
    uHorizon: { value: new THREE.Color() },
    uZenith: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uSunColor: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(-0.62, 0.5, 0.42).normalize() },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...uniforms, uTime: U.uTime, uNight: U.uNight },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uHorizon, uZenith, uGlow, uSunDir; uniform float uTime, uNight;
        varying vec3 vDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1) * 0.27 + noise(p * 4.3) * 0.14 + noise(p * 8.9) * 0.07; }
        void main() {
          vec3 d = normalize(vDir);
          float h = max(d.y, 0.0);
          // Where the light sits on the horizon. At dusk the glow hugs the sunset side.
          vec2 sunAz = normalize(vec2(-0.75, -0.66));
          float side = dot(normalize(d.xz + 1e-4), mix(normalize(uSunDir.xz), sunAz, uNight)) * 0.5 + 0.5;
          vec3 col = mix(uHorizon, uZenith, 1.0 - exp(-h * 3.6));
          col = mix(col, uGlow, pow(side, 3.0) * exp(-h * 7.5) * mix(0.35, 0.95, uNight));
          // High cloud streaks catching the last light
          vec2 cp = d.xz / (d.y + 0.16);
          float c = smoothstep(0.46, 0.82, fbm(cp * vec2(0.9, 2.3) + uTime * 0.006)) * smoothstep(0.02, 0.22, d.y);
          col = mix(col, mix(vec3(1.0), uGlow * 0.72 + uHorizon * 0.3, uNight), c * mix(0.62, 0.4, uNight));
          // Far hills
          float az = atan(d.z, d.x);
          float ridge = 0.018 + 0.036 * fbm(vec2(az * 5.0 + 7.0, 1.0)) + 0.018 * noise(vec2(az * 23.0, 4.0));
          col = mix(col, mix(uHorizon * 0.72, uHorizon * 0.42, uNight), (1.0 - smoothstep(ridge - 0.002, ridge + 0.002, d.y)) * 0.72);
          // Stars
          vec2 sp = vec2(az * 42.0, d.y * 78.0);
          float s = step(0.986, hash(floor(sp)));
          float r = length(fract(sp) - 0.5);
          col += s * smoothstep(0.22, 0.0, r) * smoothstep(0.18, 0.5, d.y) * uNight * (0.5 + 0.5 * sin(uTime * 1.4 + hash(floor(sp) + 3.0) * 40.0));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  dome.frustumCulled = false;
  dome.renderOrder = -1;

  const sun = new THREE.DirectionalLight();
  sun.position.copy(uniforms.uSunDir.value).multiplyScalar(26);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { near: 4, far: 52, left: -13, right: 13, top: 13, bottom: -13 });
  const hemi = new THREE.HemisphereLight();
  const fill = new THREE.DirectionalLight("#ff9a6a", 0);
  fill.position.set(-14, 6, -14);

  const group = new THREE.Group();
  group.add(dome, sun, hemi, fill);

  const tmp = new THREE.Color();
  /**
   * night: 0 day to 1 dusk. mood: 0 miserable to 1 thriving. An unhappy city loses its light:
   * the sky greys over and the sun weakens.
   */
  function update(night, mood) {
    const dull = (1 - mood) * 0.55;
    const mixTo = (target, key) => target.lerpColors(DAY[key], DUSK[key], night);
    const num = (key) => THREE.MathUtils.lerp(DAY[key], DUSK[key], night);
    const grey = tmp.copy(GREY).multiplyScalar(THREE.MathUtils.lerp(0.95, 0.3, night));
    mixTo(uniforms.uHorizon.value, "horizon").lerp(grey, dull);
    mixTo(uniforms.uZenith.value, "zenith").lerp(grey, dull);
    mixTo(uniforms.uGlow.value, "glow").lerp(grey, dull);
    mixTo(uniforms.uSunColor.value, "sun").multiplyScalar(1 - dull * 0.8);
    mixTo(sun.color, "sun");
    sun.intensity = num("sunLight") * (1 - dull * 0.7);
    mixTo(hemi.color, "hemiSky");
    mixTo(hemi.groundColor, "hemiGround");
    hemi.intensity = num("hemi");
    fill.intensity = 0.95 * night * (1 - dull);
    return { exposure: num("exposure"), env: num("env") };
  }

  return { group, sun, uniforms, update };
}

/** A small gradient room used only for reflections in glass, metal and wet surfaces. */
export function createReflections(gl) {
  const scene = new THREE.Scene();
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec3 d; void main(){
          vec3 c = mix(vec3(0.95,0.80,0.66), vec3(0.24,0.42,0.72), smoothstep(-0.02, 0.5, d.y));
          c = mix(vec3(0.10,0.13,0.17), c, smoothstep(-0.08, 0.02, d.y));
          c += vec3(2.6,1.9,1.2) * pow(max(dot(d, normalize(vec3(-0.7,0.18,0.5))), 0.0), 24.0);
          gl_FragColor = vec4(c, 1.0); }`,
      })
    )
  );
  const pmrem = new THREE.PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();
  scene.children[0].geometry.dispose();
  scene.children[0].material.dispose();
  return target;
}
