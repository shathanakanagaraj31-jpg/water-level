import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import { LEVEL_PRESETS } from "../js/level.js";
import { createInitialState } from "../js/state.js";
import { createLevelObjects, stepObjectsVisuals } from "../js/objects.js";

test("createLevelObjects includes wooden boxes, balls, stones, and floating platforms inside tank bounds", () => {
  const { tank } = GAME_CONFIG;

  for (const preset of LEVEL_PRESETS) {
    const objects = createLevelObjects(preset.id, GAME_CONFIG);
    const types = new Set(objects.map((o) => o.type));

    assert.ok(types.has("wooden_box"), `level ${preset.id} missing wooden_box`);
    assert.ok(types.has("ball"), `level ${preset.id} missing ball`);
    assert.ok(types.has("stone"), `level ${preset.id} missing stone`);
    assert.ok(types.has("floating_platform"), `level ${preset.id} missing floating_platform`);

    for (const obj of objects) {
      const halfW = obj.radius || obj.width / 2;
      assert.ok(obj.x - halfW >= tank.x, `${obj.id} overlaps left wall`);
      assert.ok(obj.x + halfW <= tank.x + tank.width, `${obj.id} overlaps right wall`);
    }
  }
});

test("stepObjectsVisuals moves buoyant objects with water level while keeping stones grounded", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  const objects = createLevelObjects(1, GAME_CONFIG);
  state.objects = objects;

  stepObjectsVisuals(objects, state, GAME_CONFIG);
  const stone = objects.find((o) => o.type === "stone");
  const raft = objects.find((o) => o.type === "floating_platform");
  const ball = objects.find((o) => o.type === "ball");
  const startStoneY = stone.y;
  const startRaftY = raft.y;
  const startBallY = ball.y;

  // Raise water level significantly
  state.waterLevel = 0.8;
  state.displayWaterLevel = 0.8;
  stepObjectsVisuals(objects, state, GAME_CONFIG);

  assert.equal(stone.y, startStoneY, "stone should remain grounded");
  assert.ok(raft.y < startRaftY - 100, "floating platform should rise with water");
  assert.ok(ball.y < startBallY - 100, "ball should rise with water");

  // Drain tank to 0% and verify objects rest above floor
  state.waterLevel = 0;
  state.displayWaterLevel = 0;
  stepObjectsVisuals(objects, state, GAME_CONFIG);
  assert.ok(raft.y <= GAME_CONFIG.tank.y + GAME_CONFIG.tank.height, "raft stays inside floor");
});
