import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { getLevelInfo } from "../utils/levels";
import { createKit, disposeTree } from "./kit.js";
import { createAir, createMachinery } from "./machinery.js";
import { planCity } from "./plan.js";
import { createIsland, createSea } from "./sea.js";
import { createReflections, createSky } from "./sky.js";
import { createTraffic } from "./traffic.js";
import { U } from "./uniforms.js";
import { DISTRICT_CENTERS, DISTRICT_IDS } from "./world.js";

const ACTION_LIGHT = { add_bus: "#ffc93d", plant_trees: "#7ee06a", toggle_power: "#8fc7ff" };
const ALERT_LIGHT = { TRAFFIC_JAM: "#ffb020", POWER_OUTAGE: "#ff3b2a" };
const LABEL_HEIGHT = { residential: 1.9, commercial: 4.7, industrial: 3.0, green: 2.2 };
const LABEL_OFFSET = { residential: [-0.6, 0], commercial: [0.6, 0], industrial: [-0.4, 0.4], green: [0.4, 0.4] };
const FLASH_SECONDS = 1.8;
const HOME = { azimuth: 0.62, polar: 1.13, target: [0, 0.4, 0] };

function buildWorld() {
  const root = new THREE.Group();
  const kit = createKit();
  const plan = planCity(kit);
  const sky = createSky();
  const traffic = createTraffic();
  const machinery = createMachinery(plan);
  const air = createAir(plan);
  root.add(sky.group, createIsland(), createSea(sky.uniforms), kit.build(), traffic.group, machinery.group, air.points);
  return { root, sky, traffic, machinery, air };
}

function World({ districts, happiness, viewMode, isEvening, selectedId, actionCue, detail, reducedMotion, captureRef, onFrameRate }) {
  const { gl, scene, camera, size } = useThree();
  const world = useMemo(() => buildWorld(), []);
  const live = useRef({ traffic: [0.3, 0.3, 0.3, 0.3], jam: [0, 0, 0, 0], on: [0, 0, 0, 0], flash: [9, 9, 9, 9], clock: 0, night: isEvening ? 1 : 0, mood: 0.6, wake: 0 });
  const input = useRef({});
  useEffect(() => {
    input.current = { districts, happiness, viewMode, isEvening, selectedId };
  }, [districts, happiness, viewMode, isEvening, selectedId]);

  useEffect(() => () => disposeTree(world.root), [world]);

  useEffect(() => {
    const target = createReflections(gl);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    const { sun } = world.sky;
    sun.castShadow = detail !== "low";
    const res = detail === "high" ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== res) {
      sun.shadow.mapSize.set(res, res);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  }, [detail, world]);

  const composer = useMemo(() => {
    if (detail === "low") return null;
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: detail === "high" ? 4 : 2 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.55, 1.0));
    c.addPass(new OutputPass());
    return c;
  }, [detail, gl, scene, camera]);

  useEffect(() => () => composer?.dispose(), [composer]);
  useEffect(() => {
    composer?.setPixelRatio(gl.getPixelRatio());
    composer?.setSize(size.width, size.height);
  }, [composer, gl, size]);

  // React to a confirmed action, not to the click.
  useEffect(() => {
    if (!actionCue) return;
    const d = DISTRICT_IDS.indexOf(actionCue.districtId);
    if (d < 0) return;
    live.current.flash[d] = 0;
    U.uFlashColor.value[d].set(ACTION_LIGHT[actionCue.action] || "#ffffff");
    if (actionCue.action === "add_bus") world.traffic.addBus(d);
    if (actionCue.action === "plant_trees") world.machinery.plantTrees(d, live.current.clock);
  }, [actionCue, world]);

  useEffect(() => {
    if (!captureRef) return undefined;
    captureRef.current = () => {
      if (composer) composer.render();
      else gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    };
    return () => {
      captureRef.current = null;
    };
  }, [captureRef, composer, gl, scene, camera]);

  const rate = useRef({ frames: 0, time: 0 });

  useFrame((_, rawDt) => {
    const s = live.current;
    const inp = input.current;
    const dt = Math.min(rawDt, 0.1);
    const move = reducedMotion ? 0 : dt;
    s.clock += dt;
    if (inp.districts?.length) s.wake += dt;
    U.uTime.value += move;

    const ease = (from, to, speed) => from + (to - from) * (1 - Math.exp(-dt * speed));
    s.night = ease(s.night, inp.isEvening ? 1 : 0, reducedMotion ? 60 : 1.6);
    U.uNight.value = s.night;
    if (inp.happiness != null) s.mood = ease(s.mood, THREE.MathUtils.clamp((inp.happiness - 25) / 45, 0, 1), 0.8);
    U.uTintAmount.value = ease(U.uTintAmount.value, inp.viewMode && inp.viewMode !== "model" ? 1 : 0, 5);

    DISTRICT_IDS.forEach((id, i) => {
      const d = inp.districts?.find((x) => x.id === id);
      if (!d) return;
      // On first load the city lights up one district at a time.
      const awake = reducedMotion || s.wake > 0.5 + i * 0.45;
      const onTarget = d.powerOn && awake ? 1 : 0;
      const step = dt / (reducedMotion ? 0.01 : 1.5);
      s.on[i] += THREE.MathUtils.clamp(onTarget - s.on[i], -step, step);
      s.traffic[i] = ease(s.traffic[i], d.traffic / 100, 1.2);
      s.jam[i] = ease(s.jam[i], d.activeEvent?.type === "TRAFFIC_JAM" ? 1 : 0, 1.5);
      U.uOn.value.setComponent(i, s.on[i]);
      U.uPower.value.setComponent(i, ease(U.uPower.value.getComponent(i), d.power / 100, 1.2));
      U.uPollution.value.setComponent(i, ease(U.uPollution.value.getComponent(i), d.pollution / 100, 0.8));
      U.uSelected.value.setComponent(i, ease(U.uSelected.value.getComponent(i), inp.selectedId === id ? 1 : 0, 6));
      U.uAlert.value.setComponent(i, ease(U.uAlert.value.getComponent(i), d.activeEvent ? 1 : 0, 4));
      if (d.activeEvent) U.uAlertColor.value[i].set(ALERT_LIGHT[d.activeEvent.type] || "#ffb020");
      if (inp.viewMode && inp.viewMode !== "model") U.uTint.value[i].set(getLevelInfo(d[inp.viewMode]).color);
      s.flash[i] += dt / FLASH_SECONDS;
      U.uFlash.value.setComponent(i, s.flash[i] < 1 ? Math.max(0.001, s.flash[i]) : 0);
    });

    world.traffic.update(move, U.uTime.value, s.traffic, s.jam);
    world.machinery.update({ dt: move, t: reducedMotion ? s.clock : U.uTime.value, on: s.on, night: s.night });
    world.air.uScale.value = (gl.domElement.height / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    const look = world.sky.update(s.night, s.mood);
    gl.toneMappingExposure = look.exposure;
    scene.environmentIntensity = look.env;

    if (composer) composer.render(dt);
    else gl.render(scene, camera);

    const r = rate.current;
    r.frames += 1;
    r.time += rawDt;
    if (r.time > 2.5) {
      onFrameRate?.(r.frames / r.time, gl.info.render);
      r.frames = 0;
      r.time = 0;
    }
  }, 1);

  return <primitive object={world.root} dispose={null} />;
}

/** Flies between the whole city and one district, and keeps the city clear of the panels. */
function CameraRig({ selectedId, resetSignal, controlsRef, reducedMotion, isTour, insets, zoomRef }) {
  const { camera, size } = useThree();
  const goal = useRef(null);
  const offset = useRef({ x: 0, y: 0 });
  const intro = useRef(true);

  // Frame the island in whatever space the panels leave free.
  const homeRadius = useMemo(() => {
    const w = Math.max(240, size.width - insets.left - insets.right);
    const h = Math.max(200, size.height - insets.top - insets.bottom);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const perPx = (2 * tan) / size.height;
    return Math.max(22 / (w * perPx), 12.2 / (h * perPx));
  }, [camera, size, insets]);

  useEffect(() => {
    const pose = new THREE.Vector3();
    const target = new THREE.Vector3(...HOME.target);
    if (selectedId && DISTRICT_CENTERS[selectedId]) {
      const [x, , z] = DISTRICT_CENTERS[selectedId];
      target.set(x, selectedId === "commercial" ? 1.1 : 0.5, z);
      pose.setFromSphericalCoords(homeRadius * 0.47, 1.0, HOME.azimuth + (x > 0 ? 0.18 : -0.3)).add(target);
    } else {
      pose.setFromSphericalCoords(homeRadius, HOME.polar, HOME.azimuth).add(target);
    }
    if (intro.current && !reducedMotion) {
      camera.position.setFromSphericalCoords(homeRadius * 1.75, 1.32, HOME.azimuth - 0.75);
    }
    if (reducedMotion) {
      camera.position.copy(pose);
      controlsRef.current?.target.copy(target);
      controlsRef.current?.update();
      goal.current = null;
    } else {
      goal.current = { pose, target, slow: intro.current };
    }
    intro.current = false;
  }, [selectedId, resetSignal, homeRadius, camera, controlsRef, reducedMotion]);

  useEffect(() => {
    zoomRef.current = (factor) => {
      const c = controlsRef.current;
      if (!c) return;
      const v = (goal.current?.pose ?? camera.position).clone().sub(goal.current?.target ?? c.target);
      v.setLength(THREE.MathUtils.clamp(v.length() * factor, c.minDistance, c.maxDistance));
      const target = (goal.current?.target ?? c.target).clone();
      goal.current = { pose: v.add(target), target, slow: false };
    };
  }, [zoomRef, camera, controlsRef]);

  // Any drag hands the camera straight back to the person.
  useEffect(() => {
    const c = controlsRef.current;
    if (!c) return undefined;
    const release = () => (goal.current = null);
    c.addEventListener("start", release);
    return () => c.removeEventListener("start", release);
  }, [controlsRef]);

  const from = useMemo(() => new THREE.Spherical(), []);
  const to = useMemo(() => new THREE.Spherical(), []);
  const v = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const c = controlsRef.current;
    if (!c) return;
    const dt = Math.min(rawDt, 0.1);
    const g = goal.current;
    if (g) {
      // Travel around the target instead of cutting through buildings.
      const k = 1 - Math.exp(-dt * (g.slow ? 1.35 : 3.2));
      from.setFromVector3(v.copy(camera.position).sub(c.target));
      to.setFromVector3(v.copy(g.pose).sub(g.target));
      let turn = to.theta - from.theta;
      if (turn > Math.PI) turn -= Math.PI * 2;
      if (turn < -Math.PI) turn += Math.PI * 2;
      from.theta += turn * k;
      from.phi += (to.phi - from.phi) * k;
      from.radius += (to.radius - from.radius) * k;
      c.target.lerp(g.target, k);
      camera.position.setFromSpherical(from).add(c.target);
      if (Math.abs(turn) < 0.002 && Math.abs(to.radius - from.radius) < 0.02 && c.target.distanceTo(g.target) < 0.01) goal.current = null;
    }
    c.autoRotate = isTour && !reducedMotion;
    c.update(dt);

    const kx = reducedMotion ? 1 : 1 - Math.exp(-dt * 4);
    offset.current.x += ((insets.right - insets.left) / 2 - offset.current.x) * kx;
    offset.current.y += ((insets.bottom - insets.top) / 2 - offset.current.y) * kx;
    camera.setViewOffset(size.width, size.height, offset.current.x, offset.current.y, size.width, size.height);
  });

  useEffect(() => () => camera.clearViewOffset(), [camera]);
  return null;
}

/** Pins the HTML name plates above their districts and keeps them from overlapping. */
function LabelProjector({ getLabelEl, insets }) {
  const { camera, size } = useThree();
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const placed = [];
    for (const id of DISTRICT_IDS) {
      const el = getLabelEl(id);
      if (!el) continue;
      const [x, , z] = DISTRICT_CENTERS[id];
      const [ox, oz] = LABEL_OFFSET[id];
      p.set(x + ox, LABEL_HEIGHT[id], z + oz).project(camera);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const px = (p.x * 0.5 + 0.5) * size.width;
      const py = (-p.y * 0.5 + 0.5) * size.height;
      const hidden = p.z > 1 || px < insets.left - 40 || px > size.width - insets.right + 40 || py > size.height - insets.bottom + 10 || py < 0;
      el.style.visibility = hidden ? "hidden" : "visible";
      if (hidden) continue;
      placed.push({
        el,
        w,
        h,
        x: THREE.MathUtils.clamp(px, insets.left + w / 2 + 8, size.width - insets.right - w / 2 - 8),
        y: Math.max(h + 8, py),
      });
    }
    placed.sort((a, b) => b.y - a.y);
    for (let i = 1; i < placed.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = placed[i];
        const b = placed[j];
        if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 6 && Math.abs(a.y - b.y) < b.h + 6) a.y = b.y - b.h - 6;
      }
    }
    for (const l of placed) {
      l.el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  });
  return null;
}

const PICK_HEIGHT = { residential: 1.2, commercial: 2.8, industrial: 1.4, green: 0.9 };

export default function CityCanvas({
  districts = [],
  happiness,
  selectedId,
  onSelect,
  onHover,
  getLabelEl,
  captureRef,
  zoomRef,
  actionCue,
  resetSignal = 0,
  viewMode = "model",
  isEvening = true,
  isTour = false,
  detail = "high",
  wheelZoom = false,
  insets,
  onFrameRate,
}) {
  const controlsRef = useRef(null);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = (e) => setReducedMotion(e.matches);
    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotion);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <Canvas
      shadows="percentage"
      dpr={detail === "high" ? [1, 2] : detail === "medium" ? [1, 1.5] : 1}
      gl={{ antialias: detail === "low", powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      frameloop={visible ? "always" : "never"}
      camera={{ position: [22, 9, 20], fov: 28, near: 0.5, far: 260 }}
      onPointerMissed={() => onSelect(null)}
    >
      <CameraRig
        selectedId={selectedId}
        resetSignal={resetSignal}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
        isTour={isTour}
        insets={insets}
        zoomRef={zoomRef}
      />
      <LabelProjector getLabelEl={getLabelEl} insets={insets} />
      <World
        districts={districts}
        happiness={happiness}
        viewMode={viewMode}
        isEvening={isEvening}
        selectedId={selectedId}
        actionCue={actionCue}
        detail={detail}
        reducedMotion={reducedMotion}
        captureRef={captureRef}
        onFrameRate={onFrameRate}
      />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        enableZoom={wheelZoom}
        autoRotateSpeed={0.55}
        minDistance={9}
        maxDistance={64}
        minPolarAngle={0.35}
        maxPolarAngle={1.46}
      />
      {DISTRICT_IDS.map((id) => {
        const [x, , z] = DISTRICT_CENTERS[id];
        return (
          <mesh
            key={id}
            visible={false}
            position={[x, PICK_HEIGHT[id] / 2, z]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 6) onSelect(id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover?.(id);
            }}
            onPointerOut={() => onHover?.(null)}
          >
            <boxGeometry args={[6.8, PICK_HEIGHT[id], 4.8]} />
          </mesh>
        );
      })}
    </Canvas>
  );
}
