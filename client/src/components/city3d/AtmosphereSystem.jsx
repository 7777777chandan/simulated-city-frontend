import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SHARED_MATS } from "./palette";

const CLOUD_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIsEvening;
  uniform float uSteps;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.2);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise2(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  float cloudDensity(vec2 xz, float heightFrac) {
    vec2 drift = xz * 0.2 + vec2(uTime * 0.055, uTime * 0.018);
    // Domain-warped noise
    vec2 warp = vec2(fbm3(drift + vec2(1.7, 3.2)), fbm3(drift + vec2(8.3, 2.1)));
    float n = fbm3(drift + warp * 0.9);
    // Vertical puff profile (thicker near middle of slab, soft top/bottom)
    float vertMask = sin(clamp(heightFrac, 0.0, 1.0) * 3.14159);
    float edgeFade = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x))
                   * smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    return smoothstep(0.52, 0.78, n) * vertMask * edgeFade;
  }

  void main() {
    vec3 rayDir = normalize(vWorldPos - cameraPosition);
    vec3 colAccum = vec3(0.0);
    float alphaAccum = 0.0;

    int steps = int(uSteps);
    vec3 topCol = uIsEvening > 0.5 ? vec3(0.84, 0.86, 0.92) : vec3(1.0, 0.99, 0.97);
    vec3 botCol = uIsEvening > 0.5 ? vec3(0.55, 0.62, 0.74) : vec3(0.76, 0.83, 0.91);

    for (int i = 0; i < 10; i++) {
      if (i >= steps) break;
      float t = (float(i) + 0.5) / uSteps;
      vec3 samplePos = vWorldPos + rayDir * (t * 0.85);
      float d = cloudDensity(samplePos.xz, t);
      if (d > 0.01) {
        vec3 lit = mix(botCol, topCol, t);
        float stepAlpha = d * 0.16;
        colAccum += (1.0 - alphaAccum) * lit * stepAlpha;
        alphaAccum += (1.0 - alphaAccum) * stepAlpha;
        if (alphaAccum > 0.44) break;
      }
    }

    // Never hide district information: cap cloud alpha cleanly at 0.42
    gl_FragColor = vec4(colAccum, clamp(alphaAccum, 0.0, 0.42));
  }
`;

const CLOUD_SHADOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.2);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise2(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Offset slightly by sun direction so shadows align visually with drifting clouds
    vec2 drift = (vWorldPos.xz + vec2(-2.2, -1.8)) * 0.2 + vec2(uTime * 0.055, uTime * 0.018);
    vec2 warp = vec2(fbm3(drift + vec2(1.7, 3.2)), fbm3(drift + vec2(8.3, 2.1)));
    float n = fbm3(drift + warp * 0.9);
    float edgeFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x))
                   * smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
    float shadow = smoothstep(0.55, 0.8, n) * edgeFade * 0.14;
    gl_FragColor = vec4(0.12, 0.18, 0.28, shadow);
  }
`;

export function AtmosphereSystem({
  isEvening = false,
  reducedMotion = false,
  detailLevel = "high",
}) {
  const cloudMeshRef = useRef(null);
  const shadowMeshRef = useRef(null);
  const lowCloudsRef = useRef(null);

  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIsEvening: { value: isEvening ? 1 : 0 },
          uSteps: { value: detailLevel === "medium" ? 7 : 10 },
        },
        vertexShader: CLOUD_VERTEX_SHADER,
        fragmentShader: CLOUD_FRAGMENT_SHADER,
      }),
    [isEvening, detailLevel]
  );

  const shadowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: CLOUD_VERTEX_SHADER,
        fragmentShader: CLOUD_SHADOW_FRAGMENT_SHADER,
      }),
    []
  );

  useEffect(() => {
    return () => {
      cloudMat.dispose();
      shadowMat.dispose();
    };
  }, [cloudMat, shadowMat]);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime;
    const cm = cloudMeshRef.current?.material;
    if (cm?.uniforms) cm.uniforms.uTime.value = t;
    const sm = shadowMeshRef.current?.material;
    if (sm?.uniforms) sm.uniforms.uTime.value = t;

    if (lowCloudsRef.current && detailLevel === "low" && !reducedMotion) {
      lowCloudsRef.current.children.forEach((c, i) => {
        c.position.x = (((t * 0.24 + i * 6.5) % 20) - 10);
      });
    }
  });

  if (detailLevel === "low") {
    return (
      <group ref={lowCloudsRef} position={[0, 7.2, -2.5]}>
        {[
          [-5, 0.2, -2],
          [1, 0.5, 1.5],
          [6, 0.1, -1],
        ].map(([cx, cy, cz], i) => (
          <group key={i} position={[cx, cy, cz]}>
            <mesh position={[0, 0, 0]} material={SHARED_MATS.cream}>
              <dodecahedronGeometry args={[0.55, 0]} />
            </mesh>
            <mesh position={[0.45, -0.08, 0.1]} material={SHARED_MATS.cream}>
              <dodecahedronGeometry args={[0.4, 0]} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  return (
    <group>
      {/* Low-resolution raymarched volumetric clouds high above labels */}
      <mesh
        ref={cloudMeshRef}
        position={[0, 7.4, -2.0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={cloudMat}
        renderOrder={2}
      >
        <planeGeometry args={[26, 24]} />
      </mesh>

      {/* Faint drifting cloud shadows across the island */}
      <mesh
        ref={shadowMeshRef}
        position={[0, 0.084, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={shadowMat}
        renderOrder={1}
      >
        <planeGeometry args={[19, 19]} />
      </mesh>
    </group>
  );
}
