import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import { createInitialState } from "../js/state.js";
import {
  computeWaterStatus,
  getValveHit,
  nudgeWaterLevel,
  stepWaterSystem,
} from "../js/waterSystem.js";

test("stepWaterSystem fills water level and clamps at maximum", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  stepWaterSystem(state, { fill: true, drain: false }, 0.5, GAME_CONFIG);
  assert.ok(state.waterLevel > GAME_CONFIG.initialWaterLevel);
  assert.equal(state.isFilling, true);
  assert.equal(state.isDraining, false);
  assert.ok(state.inflowIntensity > 0);
  assert.ok(state.waveBoost > 0);

  stepWaterSystem(state, { fill: true, drain: false }, 10, GAME_CONFIG);
  assert.equal(state.waterLevel, 1);
  assert.equal(state.isFilling, false);
});

test("stepWaterSystem drains water level and clamps at minimum", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  stepWaterSystem(state, { fill: false, drain: true }, 0.5, GAME_CONFIG);
  assert.ok(state.waterLevel < GAME_CONFIG.initialWaterLevel);
  assert.equal(state.isDraining, true);
  assert.equal(state.isFilling, false);
  assert.ok(state.outflowIntensity > 0);

  stepWaterSystem(state, { fill: false, drain: true }, 10, GAME_CONFIG);
  assert.equal(state.waterLevel, 0);
  assert.equal(state.isDraining, false);
});

test("stepWaterSystem cancels out when both fill and drain are held", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  const start = state.waterLevel;
  stepWaterSystem(state, { fill: true, drain: true }, 0.5, GAME_CONFIG);
  assert.equal(state.waterLevel, start);
  assert.equal(state.flowRate, 0);
  assert.equal(state.isFilling, false);
  assert.equal(state.isDraining, false);
});

test("computeWaterStatus classifies below, matched, and above target", () => {
  assert.equal(computeWaterStatus(0.5, 0.72, 0.02), "below");
  assert.equal(computeWaterStatus(0.71, 0.72, 0.02), "matched");
  assert.equal(computeWaterStatus(0.74, 0.72, 0.02), "matched");
  assert.equal(computeWaterStatus(0.9, 0.72, 0.02), "above");
});

test("nudgeWaterLevel steps and clamps water level safely", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  nudgeWaterLevel(state, 0.3, GAME_CONFIG);
  assert.equal(state.waterStatus, "matched");

  nudgeWaterLevel(state, 5, GAME_CONFIG);
  assert.equal(state.waterLevel, 1);

  nudgeWaterLevel(state, -5, GAME_CONFIG);
  assert.equal(state.waterLevel, 0);
});

test("stepWaterSystem ramps flow smoothly and supports precision mode", () => {
  const normal = createInitialState(GAME_CONFIG, 1);
  const fine = createInitialState(GAME_CONFIG, 1);

  stepWaterSystem(normal, { fill: true, drain: false, precision: false }, 0.05, GAME_CONFIG);
  assert.ok(normal.flowRate > 0 && normal.flowRate < GAME_CONFIG.water.fillRate);

  for (let i = 0; i < 10; i++) {
    stepWaterSystem(normal, { fill: true, drain: false, precision: false }, 0.05, GAME_CONFIG);
    stepWaterSystem(fine, { fill: true, drain: false, precision: true }, 0.05, GAME_CONFIG);
  }

  assert.ok(
    fine.waterLevel < normal.waterLevel,
    "precision mode should raise water more gently than normal speed"
  );

  // Releasing control should smoothly decelerate flowRate back to 0
  for (let i = 0; i < 8; i++) {
    stepWaterSystem(normal, { fill: false, drain: false }, 0.05, GAME_CONFIG);
  }
  assert.equal(normal.flowRate, 0);
});

test("getValveHit detects inlet pipe and drain grate hotspots", () => {
  const { tank } = GAME_CONFIG;
  assert.equal(getValveHit({ x: tank.x - 10, y: tank.y + 45 }, GAME_CONFIG), "fill");
  assert.equal(getValveHit({ x: tank.x + tank.width - 60, y: tank.y + tank.height + 5 }, GAME_CONFIG), "drain");
  assert.equal(getValveHit({ x: tank.x + tank.width / 2, y: tank.y + tank.height / 2 }, GAME_CONFIG), null);
});
