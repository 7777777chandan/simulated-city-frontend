import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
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
