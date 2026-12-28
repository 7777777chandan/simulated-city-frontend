import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import {
  API_BASE_URL,
  fetchCity,
  fetchEvents,
  fetchHistory,
  postDistrictAction,
} from "../src/api/cityApi.js";
import { getFlatMask, getTerrainHeight, isFoliageClear } from "../src/components/city3d/noise.js";
import { createWaterShaderMaterial, sampleGerstnerSurface } from "../src/components/city3d/waterSystem.js";
import { evaluatePollingAttempt } from "../src/hooks/useCityPolling.js";
import { mergeEventBatch } from "../src/hooks/useEventsLog.js";
import { getCityStatusLine, getDistrictAdvice } from "../src/utils/advisor.js";
import {
  extractDistrictIdFromText,
  getActionExplanation,
  getHappinessInfo,
  getLevelInfo,
} from "../src/utils/levels.js";

const require = createRequire(import.meta.url);
const serverSim = require("../../server/index.js");

test("level boundaries: 0–39 Low, 40–69 Medium, 70–100 High", () => {
  assert.equal(getLevelInfo(0).label, "Low");
  assert.equal(getLevelInfo(39).label, "Low");
  assert.equal(getLevelInfo(40).label, "Medium");
  assert.equal(getLevelInfo(69).label, "Medium");
  assert.equal(getLevelInfo(70).label, "High");
  assert.equal(getLevelInfo(100).label, "High");
});

test("happiness boundaries: >=70 Good, 40–69 Moderate, <40 Strained", () => {
  assert.equal(getHappinessInfo(70).label, "Good");
  assert.equal(getHappinessInfo(100).label, "Good");
  assert.equal(getHappinessInfo(40).label, "Moderate");
  assert.equal(getHappinessInfo(69).label, "Moderate");
  assert.equal(getHappinessInfo(39).label, "Strained");
  assert.equal(getHappinessInfo(0).label, "Strained");
});

test("district extraction and server-accurate pre-action explanations", () => {
  assert.equal(extractDistrictIdFromText("Traffic jam in Commercial"), "commercial");
  assert.equal(extractDistrictIdFromText("Power restored in Green Zone"), "green");
  assert.equal(extractDistrictIdFromText("Simulation reset"), null);

  assert.match(getActionExplanation("add_bus", true), /Traffic −20/);
  assert.match(getActionExplanation("plant_trees", false), /400/);
  assert.match(getActionExplanation("toggle_power", false), /power outage/i);
});

test("advisor and plain city status line reflect real district states", () => {
  const steady = [
    { id: "residential", name: "Residential", traffic: 30, power: 40, pollution: 20, powerOn: true, activeEvent: null },
    { id: "commercial", name: "Commercial", traffic: 35, power: 50, pollution: 30, powerOn: true, activeEvent: null },
  ];
  assert.equal(getCityStatusLine(steady).text, "All 4 districts steady");
  assert.equal(getDistrictAdvice(steady[0]).label, "Steady");

  const stressed = [
    {
      id: "industrial",
      name: "Industrial",
      traffic: 85,
      power: 0,
      pollution: 60,
      powerOn: false,
      activeEvent: { id: "ev1", type: "POWER_OUTAGE", startedAt: Date.now() },
    },
  ];
  assert.match(getCityStatusLine(stressed).text, /1 district needs attention/);
  assert.equal(getDistrictAdvice(stressed[0]).action, "toggle_power");
});

test("server simulation actions, plant_trees power guard, and incremental events", () => {
  serverSim.reset();
  const initial = serverSim.city();
  assert.equal(initial.districts.length, 4);

  // Turn power off in residential -> plant_trees must fail with 400
  const offRes = serverSim.runAction("residential", "toggle_power");
  assert.equal(offRes.status, 200);
  const treeFail = serverSim.runAction("residential", "plant_trees");
  assert.equal(treeFail.status, 400);
  assert.match(treeFail.body.error, /No power/);

  // Turn power back on -> plant_trees succeeds
  const onRes = serverSim.runAction("residential", "toggle_power");
  assert.equal(onRes.status, 200);
  const treeOk = serverSim.runAction("residential", "plant_trees");
  assert.equal(treeOk.status, 200);
  assert.equal(treeOk.body.ok, true);

  // Add bus reduces traffic and logs incremental event
  const beforeEvents = serverSim.getEvents(null).body;
  const lastTs = beforeEvents[beforeEvents.length - 1]?.timestamp || 0;
  const busOk = serverSim.runAction("commercial", "add_bus");
  assert.equal(busOk.status, 200);

  const deltaEvents = serverSim.getEvents(lastTs).body;
  assert.equal(deltaEvents.length, 1);
  assert.equal(deltaEvents[0].type, "ACTION");
  assert.match(deltaEvents[0].message, /Commercial/);
});

test("cityApi: polling, actions, events (?since), history, and server error handling", async (t) => {
  assert.equal(API_BASE_URL.endsWith("/"), false);
  const calls = [];

  t.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith("/api/city")) {
      return new Response(JSON.stringify({ timestamp: 123, districts: [], summary: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/api/city/history?limit=50")) {
      return new Response(JSON.stringify([{ timestamp: 100, happiness: 80 }]), { status: 200 });
    }
    if (url.includes("/api/events?since=500")) {
      return new Response(JSON.stringify([{ id: 1, type: "EVENT", timestamp: 600, message: "Jam" }]), {
        status: 200,
      });
    }
    if (url.endsWith("/api/districts/green/action")) {
      const body = JSON.parse(init.body);
      if (body.action === "plant_trees") {
        return new Response(JSON.stringify({ error: "No power in Green Zone" }), { status: 400 });
      }
      return new Response(JSON.stringify({ ok: true, message: "Bus added in Green Zone" }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: "Chaos 500" }), { status: 500 });
  });

  const city = await fetchCity();
  assert.equal(city.timestamp, 123);

  const history = await fetchHistory(50);
  assert.equal(history.length, 1);

  const events = await fetchEvents(500);
  assert.equal(events[0].message, "Jam");

  const okAction = await postDistrictAction("green", "add_bus");
  assert.equal(okAction.message, "Bus added in Green Zone");

  await assert.rejects(() => postDistrictAction("green", "plant_trees"), (err) => {
    assert.equal(err.status, 400);
    assert.equal(err.message, "No power in Green Zone");
    return true;
  });

  assert.equal(calls.length, 5);
});

test("polling and connection recovery: tolerates single chaos 500, detects lost after 2 failures, recovers cleanly", () => {
  // Single chaos failure before or after load must not trigger connection-lost flicker
  const chaosOnce = evaluatePollingAttempt({ prevFailures: 0, hasLoadedOnce: true, succeeded: false });
  assert.equal(chaosOnce.consecutiveFailures, 1);
  assert.equal(chaosOnce.isConnectionLost, false);

  // Second consecutive failure sets isConnectionLost true
  const down = evaluatePollingAttempt({
    prevFailures: chaosOnce.consecutiveFailures,
    hasLoadedOnce: true,
    succeeded: false,
  });
  assert.equal(down.consecutiveFailures, 2);
  assert.equal(down.isConnectionLost, true);

  // Initial startup failures never show "Connection lost" before first load succeeds
  const bootFailure = evaluatePollingAttempt({ prevFailures: 4, hasLoadedOnce: false, succeeded: false });
  assert.equal(bootFailure.isConnectionLost, false);

  // Recovery clears failures and connection-lost state
  const recovered = evaluatePollingAttempt({ prevFailures: down.consecutiveFailures, hasLoadedOnce: true, succeeded: true });
  assert.equal(recovered.consecutiveFailures, 0);
  assert.equal(recovered.isConnectionLost, false);
});

test("event log batch merging: newest-first ordering and duplicate suppression on ID reset", () => {
  const seen = new Set();
  const firstBatch = [
    { id: 1, type: "EVENT", timestamp: 1000, message: "Traffic jam in Residential" },
    { id: 2, type: "ACTION", timestamp: 2000, message: "Bus added in Residential" },
  ];

  const step1 = mergeEventBatch([], firstBatch, null, seen);
  assert.equal(step1.maxTs, 2000);
  assert.deepEqual(
    step1.nextEvents.map((e) => e.timestamp),
    [2000, 1000]
  );

  // Duplicate poll after server ID reset or overlap must not duplicate same event
  const overlappingBatch = [
    { id: 2, type: "ACTION", timestamp: 2000, message: "Bus added in Residential" },
    { id: 1, type: "RESOLVED", timestamp: 3000, message: "Traffic jam resolved in Residential" },
  ];
  const step2 = mergeEventBatch(step1.nextEvents, overlappingBatch, step1.maxTs, seen);
  assert.equal(step2.maxTs, 3000);
  assert.equal(step2.nextEvents.length, 3);
  assert.equal(step2.nextEvents[0].type, "RESOLVED");
});

test("layered island noise: fixed seed determinism, flat plots/roads, carved river", () => {
  // Deterministic across repeated evaluations
  assert.equal(getTerrainHeight(-9.1, -9.1), getTerrainHeight(-9.1, -9.1));
  assert.equal(getTerrainHeight(4.5, 0.2), getTerrainHeight(4.5, 0.2));

  // Building plots and road corridors remain strictly flat at y = 0.06
  const flatPoints = [
    [-3.9, -4.9],
    [3.9, -4.9],
    [-3.9, 4.9],
    [3.9, 4.9],
    [0, -7.8],
    [7.8, 7.8],
    [-7.8, -2.05],
    [0, 2.05],
  ];
  for (const [x, z] of flatPoints) {
    assert.equal(getFlatMask(x, z), 1);
    assert.equal(getTerrainHeight(x, z), 0.06);
  }

  // Riverbed is carved below water level
  assert.ok(getTerrainHeight(0, 0) < -0.2);
});

test("water system: Gerstner wave sampling and High vs Low shader uniforms", () => {
  const s1 = sampleGerstnerSurface(1.2, 0.1, 0);
  const s2 = sampleGerstnerSurface(1.2, 0.1, 1.1);
  assert.notEqual(s1.y, s2.y);
  const normalLen = Math.hypot(s1.nx, s1.ny, s1.nz);
  assert.ok(Math.abs(normalLen - 1) < 1e-6);

  const highMat = createWaterShaderMaterial({ detailLevel: "high" });
  assert.equal(highMat.uniforms.uEnableCaustics.value, 1);
  assert.equal(highMat.uniforms.uQuality.value, 1);
  assert.equal(highMat.uniforms.uWaveCount.value, 4);
  highMat.dispose();

  const lowMat = createWaterShaderMaterial({ detailLevel: "low" });
  assert.equal(lowMat.uniforms.uEnableCaustics.value, 0);
  assert.equal(lowMat.uniforms.uQuality.value, 0);
  assert.equal(lowMat.uniforms.uWaveCount.value, 2);
  lowMat.dispose();
});

test("foliage placement: excludes roads, river, and building pads while allowing outer margins", () => {
  // Roads and river must be excluded
  assert.equal(isFoliageClear(0, 0), false);
  assert.equal(isFoliageClear(0, -7.8), false);
  assert.equal(isFoliageClear(7.8, 7.8), false);
  // Building pads in Residential/Commercial/Industrial must be excluded
  assert.equal(isFoliageClear(-3.9, -4.9), false);
  assert.equal(isFoliageClear(3.9, -4.9), false);
  assert.equal(isFoliageClear(-3.9, 4.9), false);
  // Outer grassy island rim is clear for foliage
  assert.equal(isFoliageClear(-8.9, -8.9), true);
  assert.equal(isFoliageClear(8.9, 8.9), true);
});




