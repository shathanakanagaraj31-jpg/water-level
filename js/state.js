import { GAME_CONFIG } from "./config.js";

/**
 * Clamps a numeric value between min and max.
 */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Creates a fresh initial game state object.
 */
export function createInitialState(config = GAME_CONFIG) {
  return {
    phase: "ready", // "ready" | "playing" | "paused" | "gameover"
    level: 1,
    score: 0,
    waterLevel: clamp(config.initialWaterLevel, 0, 1),
    targetWaterLevel: clamp(config.targetWaterLevel, 0, 1),
    waveTime: 0,
    worldTime: 0,
    elapsedTime: 0,
  };
}
