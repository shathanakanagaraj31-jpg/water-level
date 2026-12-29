import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import { createInitialState } from "../js/state.js";
import { createLevelObjects } from "../js/objects.js";
import {
  MATERIAL_PROPERTIES,
  attachPhysicsProperties,
  computeSubmergedFraction,
  findObjectAtPoint,
  stepPhysics,
} from "../js/physics.js";

test("buoyant objects float to equilibrium and lower density floats higher", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  state.waterLevel = 0.65;
  state.displayWaterLevel = 0.65;
  const surfaceY = GAME_CONFIG.tank.y + GAME_CONFIG.tank.height * (1 - 0.65);

  const ball = attachPhysicsProperties({
    id: "test-ball",
    type: "ball",
    x: 500,
    y: surfaceY + 140,
    radius: 22,
    rotation: 0,
  });
  const box = attachPhysicsProperties({
    id: "test-box",
    type: "wooden_box",
    x: 620,
    y: surfaceY + 140,
    width: 44,
    height: 44,
    rotation: 0,
  });

  for (let i = 0; i < 360; i++) {
    stepPhysics([ball, box], state, 1 / 60, GAME_CONFIG, undefined, []);
  }

  assert.ok(ball.density < box.density);
  assert.ok(ball.y < surfaceY + 10, "ball should rise to the water surface");
  assert.ok(box.y < surfaceY + 25, "wooden box should rise to the water surface");
  assert.ok(ball.y < box.y, "less dense ball should float higher than wooden box");
});

test("dense stone sinks through water and rests on the tank floor", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  state.waterLevel = 0.8;
  state.displayWaterLevel = 0.8;
  const floorY = GAME_CONFIG.tank.y + GAME_CONFIG.tank.height;

  const stone = attachPhysicsProperties({
    id: "test-stone",
    type: "stone",
    x: 400,
    y: 180,
    width: 56,
    height: 42,
    rotation: 0,
  });

  assert.ok(stone.density > 1);
  assert.equal(stone.buoyant, false);

  for (let i = 0; i < 300; i++) {
    stepPhysics([stone], state, 1 / 60, GAME_CONFIG, undefined, []);
  }

  assert.equal(stone.grounded, true);
  assert.ok(Math.abs(stone.y + stone.height / 2 - floorY) < 0.5);
});

test("objects splash the water surface on entry and respect walls/platforms", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  state.waterLevel = 0.5;
  state.displayWaterLevel = 0.5;
  const surfaceY = GAME_CONFIG.tank.y + GAME_CONFIG.tank.height * 0.5;

  const fallingBox = attachPhysicsProperties({
    id: "drop-box",
    type: "wooden_box",
    x: 100, // outside left wall initially
    y: surfaceY - 120,
    width: 48,
    height: 48,
    rotation: 0,
  });

  for (let i = 0; i < 60; i++) {
    stepPhysics([fallingBox], state, 1 / 60, GAME_CONFIG, undefined, []);
  }

  assert.ok(fallingBox.x - 24 >= GAME_CONFIG.tank.x, "clamped inside left wall");
  const maxVel = Math.max(...state.waterSurface.velocities.map(Math.abs));
  assert.ok(maxVel > 0.1, "water entry should generate wave ripple velocity");
});

test("computeSubmergedFraction and findObjectAtPoint behave accurately", () => {
  const box = { x: 300, y: 200, width: 40, height: 40 };
  assert.equal(computeSubmergedFraction(box, 250), 0);
  assert.equal(computeSubmergedFraction(box, 200), 0.5);
  assert.equal(computeSubmergedFraction(box, 150), 1);

  const objects = createLevelObjects(1, GAME_CONFIG);
  const first = objects[0];
  assert.equal(findObjectAtPoint(objects, { x: first.x, y: first.y }), first);
  assert.equal(findObjectAtPoint(objects, { x: 0, y: 0 }), null);
  assert.ok(MATERIAL_PROPERTIES.stone.density > 1);
  assert.ok(MATERIAL_PROPERTIES.ball.density < 1);
});
