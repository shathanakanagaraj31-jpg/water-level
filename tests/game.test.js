import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import { clamp, createInitialState } from "../js/state.js";

test("clamp restricts numbers to the given bounds", () => {
  assert.equal(clamp(0.5, 0, 1), 0.5);
  assert.equal(clamp(-2, 0, 1), 0);
  assert.equal(clamp(3, 0, 1), 1);
});

test("createInitialState returns valid Phase 1 defaults", () => {
  const state = createInitialState(GAME_CONFIG);
  assert.equal(state.phase, "ready");
  assert.equal(state.level, 1);
  assert.equal(state.score, 0);
  assert.equal(state.waterLevel, GAME_CONFIG.initialWaterLevel);
  assert.equal(state.targetWaterLevel, GAME_CONFIG.targetWaterLevel);
  assert.equal(state.waveTime, 0);
  assert.equal(state.elapsedTime, 0);
});

test("createInitialState applies selected level preset values", () => {
  const state = createInitialState(GAME_CONFIG, 3);
  assert.equal(state.level, 3);
  assert.equal(state.levelName, "Deep Trench");
  assert.equal(state.waterLevel, 0.22);
  assert.equal(state.targetWaterLevel, 0.8);
});
