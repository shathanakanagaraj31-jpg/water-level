import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import {
  createWaterSurface,
  disturbWaterSurface,
  sampleWaterSurfaceOffset,
  spawnFlowParticles,
  stepWaterParticles,
  stepWaterSurface,
} from "../js/waterSimulation.js";

test("createWaterSurface initializes a flat column mesh", () => {
  const surface = createWaterSurface(32);
  assert.equal(surface.columnCount, 32);
  assert.equal(surface.offsets.length, 32);
  assert.equal(surface.velocities.length, 32);
  assert.equal(surface.offsets[10], 0);
});

test("disturbWaterSurface ripples propagate to neighboring columns stably", () => {
  const surface = createWaterSurface(32);
  disturbWaterSurface(surface, 0.5, 180, 1);

  for (let i = 0; i < 12; i++) {
    stepWaterSurface(surface, 1 / 60, i * (1 / 60), { stiffness: 140, damping: 4.2, spread: 0.24 });
  }

  // Ripple should have spread beyond the impulse center without NaN/Infinity
  assert.ok(Math.abs(surface.offsets[12]) > 0.01);
  assert.ok(Number.isFinite(sampleWaterSurfaceOffset(surface, 0.5, 0.2, 0)));
});

test("stepWaterSurface stays bounded and stable over many frames", () => {
  const surface = createWaterSurface(40);
  disturbWaterSurface(surface, 0.2, 400, 3);

  for (let i = 0; i < 240; i++) {
    stepWaterSurface(surface, 1 / 60, i * (1 / 60), {
      inflowIntensity: i < 60 ? 1 : 0,
      outflowIntensity: 0,
      waveBoost: i < 60 ? 1 : 0,
    });
  }

  for (let i = 0; i < surface.columnCount; i++) {
    assert.ok(Number.isFinite(surface.offsets[i]));
    assert.ok(Math.abs(surface.offsets[i]) <= 34);
  }
});

test("spawnFlowParticles and stepWaterParticles simulate droplets and bubbles", () => {
  const particles = [];
  const state = { displayWaterLevel: 0.5, inflowIntensity: 1 };
  spawnFlowParticles(particles, state, GAME_CONFIG, () => 0.1);
  assert.ok(particles.length >= 2);

  const initialDroplet = particles.find((p) => p.type === "droplet");
  const initialBubble = particles.find((p) => p.type === "bubble");
  const dropletStartVy = initialDroplet.vy;
  const bubbleStartY = initialBubble.y;

  stepWaterParticles(particles, 0.05, GAME_CONFIG, 300);
  assert.ok(initialDroplet.vy > dropletStartVy, "gravity should accelerate droplets downward");
  assert.ok(initialBubble.y < bubbleStartY, "bubbles should rise upward");

  // Expire all particles
  for (let i = 0; i < 40; i++) {
    stepWaterParticles(particles, 0.05, GAME_CONFIG, 300);
  }
  assert.equal(particles.length, 0);
});
