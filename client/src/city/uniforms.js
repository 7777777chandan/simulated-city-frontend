import * as THREE from "three";

/**
 * One set of uniforms shared by every material in the scene. Each vec4 holds one value per
 * district (residential, commercial, industrial, green). The scene eases these toward the
 * latest server reading, so buildings, trees, lamps and cars all react together.
 */
export const U = {
  uTime: { value: 0 },
  uNight: { value: 1 },
  uOn: { value: new THREE.Vector4(0, 0, 0, 0) },
  uPower: { value: new THREE.Vector4(0.5, 0.5, 0.5, 0.5) },
  uPollution: { value: new THREE.Vector4(0.3, 0.3, 0.3, 0.3) },
  uFlash: { value: new THREE.Vector4(0, 0, 0, 0) },
  uFlashColor: { value: [0, 1, 2, 3].map(() => new THREE.Color("#ffffff")) },
  uSelected: { value: new THREE.Vector4(0, 0, 0, 0) },
  uAlert: { value: new THREE.Vector4(0, 0, 0, 0) },
  uAlertColor: { value: [0, 1, 2, 3].map(() => new THREE.Color("#ffb020")) },
  uTint: { value: [0, 1, 2, 3].map(() => new THREE.Color("#ffffff")) },
  uTintAmount: { value: 0 },
};

const DISTRICT_GLSL = /* glsl */ `
  uniform float uTime, uNight, uTintAmount;
  uniform vec4 uOn, uPower, uPollution, uFlash, uSelected, uAlert;
  uniform vec3 uFlashColor[4], uAlertColor[4], uTint[4];
  varying vec3 vCity;

  int districtAt(vec2 p) { return p.x < 0.0 ? (p.y < 0.0 ? 0 : 2) : (p.y < 0.0 ? 1 : 3); }
  float edgeOfPad(vec2 p) {
    vec2 d = abs(abs(p) - vec2(3.9, 4.9)) - vec2(3.42, 2.42);
    return max(d.x, d.y);
  }
  float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

const FACADE_VERTEX = /* glsl */ `
  attribute vec2 aInst;
  varying vec3 vFacePos, vFaceNormal, vFaceSize;
  varying vec2 vInst;
`;

const FACADE_FRAGMENT = /* glsl */ `
  varying vec3 vFacePos, vFaceNormal, vFaceSize;
  varying vec2 vInst;

  // Returns (window coverage, lit amount, warmth, row)
  vec4 facade(float power, float on) {
    if (abs(vFaceNormal.y) > 0.5) return vec4(0.0);
    float glass = step(0.5, vInst.y);
    #ifdef ROUND_TOWER
      float width = 3.14159 * vFaceSize.x;
      float u = (atan(vFacePos.z, vFacePos.x) / 6.28318) * width;
    #else
      bool xFace = abs(vFaceNormal.x) > 0.5;
      float width = xFace ? vFaceSize.z : vFaceSize.x;
      float u = xFace ? vFacePos.z : vFacePos.x;
    #endif
    float cellW = mix(0.135, 0.092, glass);
    float cellH = mix(0.155, 0.118, glass);
    float cols = max(1.0, floor(width / cellW));
    float rows = max(1.0, floor((vFaceSize.y - 0.03) / cellH));
    vec2 g = vec2((u / width + 0.5) * cols, vFacePos.y / cellH);
    if (g.y > rows) return vec4(0.0);
    vec2 id = floor(g);
    vec2 f = fract(g);
    vec2 lo = mix(vec2(0.25, 0.28), vec2(0.07, 0.14), glass);
    vec2 hi = mix(vec2(0.75, 0.80), vec2(0.93, 0.90), glass);
    vec2 aa = clamp(fwidth(g), 0.001, 0.5);
    vec2 e = smoothstep(lo - aa, lo + aa, f) * (1.0 - smoothstep(hi - aa, hi + aa, f));
    float cover = e.x * e.y;

    float face = floor(dot(vFaceNormal, vec3(1.0, 0.0, 2.0)) + 3.5);
    float h = hash2(id + vec2(vInst.x * 37.0 + face * 11.0, vInst.x * 91.0));
    float lit = step(h, 0.12 + power * 0.72);
    // Whole buildings drop off one after another when a district loses power.
    float order = hash1(vInst.x * 13.7);
    lit *= smoothstep(order, order + 0.06, on * 1.06);
    float slow = (0.45 + 0.55 * fract(h * 57.1)) *  1.15 + 0.08 * sin(uTime * (0.4 + h) + h * 40.0);
    return vec4(cover, lit * slow, fract(h * 17.3), id.y);
  }
`;

/**
 * Teaches a standard material about the city: outages, highlights, alerts and data tints.
 * kind: "plain" | "ground" | "facade" | "tower" | "leaf" | "car"
 */
export function cityMaterial(kind, params = {}) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...params });
  const isFacade = kind === "facade" || kind === "tower";

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U);

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vCity;
        uniform float uTime;
        ${isFacade ? FACADE_VERTEX : ""}
        ${kind === "car" ? "attribute float aLamp; varying float vLamp;" : ""}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        ${
          isFacade
            ? `vFaceSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
               vFacePos = position * vFaceSize; vFaceNormal = normal; vInst = aInst;`
            : ""
        }
        ${kind === "car" ? "vLamp = aLamp;" : ""}
        ${
          kind === "leaf"
            ? `vec2 root = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
               float sway = sin(uTime * 1.3 + root.x * 0.9 + root.y * 0.7) + 0.4 * sin(uTime * 2.9 + root.x * 3.1);
               transformed.x += sway * 0.035 * position.y * position.y;`
            : ""
        }`
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 cityPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          cityPos = instanceMatrix * cityPos;
        #endif
        vCity = (modelMatrix * cityPos).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${kind === "tower" ? "#define ROUND_TOWER" : ""}
        ${DISTRICT_GLSL}
        ${isFacade ? FACADE_FRAGMENT : ""}
        ${kind === "car" ? "varying float vLamp;" : ""}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        int di = districtAt(vCity.xz);
        float padEdge = edgeOfPad(vCity.xz);
        float inPad = 1.0 - smoothstep(-0.04, 0.04, padEdge);
        float on = mix(1.0, uOn[di], inPad);
        ${
          kind === "leaf"
            ? "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.17), clamp(uPollution[di] - 0.25, 0.0, 0.75) * 0.75 * inPad);"
            : ""
        }
        ${
          isFacade
            ? `vec4 win = facade(uPower[di], on);
               // Contact shading where a wall meets the pavement.
               diffuseColor.rgb *= mix(0.58, 1.0, smoothstep(0.0, 0.42, vFacePos.y));
               vec3 pane = mix(vec3(0.10, 0.17, 0.25), vec3(0.20, 0.36, 0.48), step(0.5, vInst.y));
               diffuseColor.rgb = mix(diffuseColor.rgb, pane, win.x);`
            : ""
        }
        ${kind === "car" ? "if (vLamp > 0.5) diffuseColor.rgb = vLamp > 1.5 ? vec3(0.5, 0.02, 0.02) : vec3(0.95);" : ""}
        float luma = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint[di] * (0.28 + luma * 0.95), uTintAmount * inPad * 0.86);
        diffuseColor.rgb *= mix(0.2, 1.0, on);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        ${isFacade ? "roughnessFactor = mix(roughnessFactor, 0.12, win.x);" : ""}`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        ${
          isFacade
            ? `vec3 warm = mix(vec3(1.0, 0.38, 0.07), vec3(1.0, 0.56, 0.18), win.z);
               vec3 cool = mix(vec3(1.0, 0.54, 0.18), vec3(0.30, 0.60, 0.95), step(0.84, win.z));
               vec3 lamp = mix(warm, cool, step(0.5, vInst.y));
               lamp = mix(lamp, uTint[di] * 1.3, uTintAmount * 0.8);
               totalEmissiveRadiance += lamp * win.x * win.y * mix(0.08, 0.66, uNight);`
            : ""
        }
        ${
          kind === "car"
            ? `if (vLamp > 0.5) totalEmissiveRadiance += vLamp > 1.5
                ? vec3(1.0, 0.05, 0.02) * mix(0.4, 3.2, uNight)
                : vec3(1.0, 0.9, 0.7) * mix(0.2, 3.6, uNight);`
            : ""
        }
        {
          float fl = uFlash[di];
          if (fl > 0.0 && fl < 1.0) {
            float fade = (1.0 - fl) * inPad;
            float rise = exp(-pow((vCity.y - fl * 5.0) * 2.6, 2.0));
            float dist = length(vCity.xz - sign(vCity.xz) * vec2(3.9, 4.9));
            float ring = exp(-pow((dist - fl * 4.6) * 2.2, 2.0)) * (1.0 - smoothstep(0.1, 0.5, vCity.y));
            totalEmissiveRadiance += uFlashColor[di] * (rise * 1.1 + ring * 1.5 + 0.10) * fade;
          }
          ${
            kind === "ground"
              ? `float frame = smoothstep(-0.115, -0.095, padEdge) * (1.0 - smoothstep(-0.03, -0.01, padEdge));
                 float beat = 0.55 + 0.45 * sin(uTime * 4.2);
                 totalEmissiveRadiance += frame * uSelected[di] * vec3(0.45, 0.72, 1.0) * mix(0.95, 0.75, uNight);
                 totalEmissiveRadiance += frame * uAlert[di] * uAlertColor[di] * beat * 2.6;`
              : ""
          }
        }`
      );
  };
  mat.customProgramCacheKey = () => `city-${kind}`;
  return mat;
}

/** Soft additive pools of light: street lamps and headlight beams. */
export function glowMaterial({ color = "#ffb866", strength = 1, beam = false } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ...U, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCity;
      void main() {
        vUv = uv;
        vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vCity = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      ${DISTRICT_GLSL}
      uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
      void main() {
        ${
          beam
            ? `float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
               float a = pow(max(0.0, across), 1.6) * pow(1.0 - vUv.y, 1.8);
               float on = 1.0;`
            : `float d = length(vUv - 0.5) * 2.0;
               float a = pow(max(0.0, 1.0 - d), 2.2);
               float on = uOn[districtAt(vCity.xz)];`
        }
        gl_FragColor = vec4(uColor * a * uStrength * uNight * on, 1.0);
      }`,
  });
}
