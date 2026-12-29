import { GAME_CONFIG } from "./config.js";
import { getLevelPreset } from "./level.js";
import { createWaterSurface } from "./waterSimulation.js";
import { createLevelObjects } from "./objects.js";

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
  const initialWater = preset ? preset.initialWaterLevel : config.initialWaterLevel;
  const targetWater = preset ? preset.targetWaterLevel : config.targetWaterLevel;
  const clampedWater = clamp(initialWater, 0, 1);
  const clampedTarget = clamp(targetWater, 0, 1);
  const tolerance = config.water ? config.water.targetTolerance : 0.02;
  const diff = clampedWater - clampedTarget;
  const columns = config.wave?.columns || 48;

  const maxMoves = preset?.maxMoves || 10;

  return {
    phase: "ready", // "ready" | "playing" | "paused" | "won" | "out_of_moves"
    level: preset ? preset.id : 1,
    levelName: preset ? preset.name : "Coral Bay",
    score: 0,
    maxMoves,
    movesRemaining: maxMoves,
    holdMatchTime: 0,
    waterLevel: clampedWater,
    displayWaterLevel: clampedWater,
    targetWaterLevel: clampedTarget,
    flowRate: 0,
    isFilling: false,
    isDraining: false,
    precisionMode: false,
    inflowIntensity: 0,
    outflowIntensity: 0,
    waveBoost: 0,
    waterStatus: Math.abs(diff) <= tolerance + 1e-9 ? "matched" : diff < 0 ? "below" : "above",
    waterSurface: createWaterSurface(columns),
    waterParticles: [],
    impactEffects: [],
    objects: createLevelObjects(preset ? preset.id : 1, config),
    waveTime: 0,
    worldTime: 0,
    elapsedTime: 0,
  };
}
