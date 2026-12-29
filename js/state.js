import { GAME_CONFIG } from "./config.js";
import { getLevelPreset } from "./level.js";

/**
 * Clamps a numeric value between min and max.
 */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Creates a fresh initial game state object for the selected level.
 */
export function createInitialState(config = GAME_CONFIG, levelId = 1) {
  const preset = getLevelPreset(levelId);
  const initialWater =
    preset ? preset.initialWaterLevel : config.initialWaterLevel;
  const targetWater =
    preset ? preset.targetWaterLevel : config.targetWaterLevel;

  return {
    phase: "ready", // "ready" | "playing" | "paused" | "gameover"
    level: preset ? preset.id : 1,
    levelName: preset ? preset.name : "Coral Bay",
    score: 0,
    waterLevel: clamp(initialWater, 0, 1),
    targetWaterLevel: clamp(targetWater, 0, 1),
    waveTime: 0,
    worldTime: 0,
    elapsedTime: 0,
  };
}
