import { GAME_CONFIG } from "./config.js";
import { clamp } from "./state.js";

/**
 * Classifies current water level relative to the target band.
 */
export function computeWaterStatus(
  waterLevel,
  targetWaterLevel,
  tolerance = GAME_CONFIG.water.targetTolerance
) {
  const diff = waterLevel - targetWaterLevel;
  if (Math.abs(diff) <= tolerance + 1e-9) {
    return "matched";
  }
  return diff < 0 ? "below" : "above";
}

/**
 * Applies an instant delta step to the water level, clamped to [min, max].
 */
export function nudgeWaterLevel(state, delta, config = GAME_CONFIG) {
  const { minLevel, maxLevel, targetTolerance } = config.water;
  state.waterLevel = clamp(state.waterLevel + delta, minLevel, maxLevel);
  state.waterStatus = computeWaterStatus(
    state.waterLevel,
    state.targetWaterLevel,
    targetTolerance
  );
  return state.waterLevel;
}

/**
 * Advances the water level and valve flow animation state for one fixed/clamped step.
 */
export function stepWaterSystem(state, controls, dt, config = GAME_CONFIG) {
  const { fillRate, drainRate, minLevel, maxLevel, targetTolerance, responseSpeed } = config.water;

  const wantFill = Boolean(controls?.fill);
  const wantDrain = Boolean(controls?.drain);

  const netDirection = (wantFill ? 1 : 0) - (wantDrain ? 1 : 0);
  const canFill = netDirection > 0 && state.waterLevel < maxLevel;
  const canDrain = netDirection < 0 && state.waterLevel > minLevel;

  let flowRate = 0;
  if (canFill) {
    flowRate = fillRate;
  } else if (canDrain) {
    flowRate = -drainRate;
  }

  state.waterLevel = clamp(state.waterLevel + flowRate * dt, minLevel, maxLevel);
  const isFilling = canFill && state.waterLevel < maxLevel;
  const isDraining = canDrain && state.waterLevel > minLevel;
  state.flowRate = isFilling || isDraining ? flowRate : 0;
  state.isFilling = isFilling;
  state.isDraining = isDraining;

  // Smoothly ramp visual stream / drain / wave agitation intensities
  const blend = Math.min(1, dt * responseSpeed);
  const targetInflow = isFilling ? 1 : 0;
  const targetOutflow = isDraining ? 1 : 0;
  const targetWaveBoost = isFilling || isDraining ? 1 : 0;

  state.inflowIntensity += (targetInflow - state.inflowIntensity) * blend;
  state.outflowIntensity += (targetOutflow - state.outflowIntensity) * blend;
  state.waveBoost += (targetWaveBoost - state.waveBoost) * blend;

  // Snap tiny floating residuals to zero when idle
  if (!isFilling && state.inflowIntensity < 0.005) state.inflowIntensity = 0;
  if (!isDraining && state.outflowIntensity < 0.005) state.outflowIntensity = 0;
  if (!isFilling && !isDraining && state.waveBoost < 0.005) state.waveBoost = 0;

  state.waterStatus = computeWaterStatus(
    state.waterLevel,
    state.targetWaterLevel,
    targetTolerance
  );
}

/**
 * Checks whether a logical pointer point falls inside a valve hotspot.
 */
export function getValveHit(pointer, config = GAME_CONFIG) {
  if (!pointer) return null;
  const { tank } = config;

  // Inlet pipe hotspot (top-left)
  const inlet = {
    x: tank.x - 74,
    y: tank.y + 16,
    width: 120,
    height: 68,
  };
  if (
    pointer.x >= inlet.x &&
    pointer.x <= inlet.x + inlet.width &&
    pointer.y >= inlet.y &&
    pointer.y <= inlet.y + inlet.height
  ) {
    return "fill";
  }

  // Drain grate hotspot (bottom-right)
  const drain = {
    x: tank.x + tank.width - 120,
    y: tank.y + tank.height - 28,
    width: 112,
    height: 70,
  };
  if (
    pointer.x >= drain.x &&
    pointer.x <= drain.x + drain.width &&
    pointer.y >= drain.y &&
    pointer.y <= drain.y + drain.height
  ) {
    return "drain";
  }

  return null;
}
