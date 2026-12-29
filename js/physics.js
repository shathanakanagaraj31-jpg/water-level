import { GAME_CONFIG } from "./config.js";
import { LEVEL_DATA } from "./level.js";
import { disturbWaterSurface, sampleWaterSurfaceOffset } from "./waterSimulation.js";

export const PHYSICS_CONFIG = Object.freeze({
  gravity: 680, // px / s^2 downward
  waterDensity: 1.0,
  waveTorque: 10.5,
  angularDamping: 5.5,
  maxSpeed: 900,
  subSteps: 2,
});

/**
 * Default physical properties by sprite type (water density = 1.0).
 * density < 1.0 floats; density > 1.0 sinks.
 */
export const MATERIAL_PROPERTIES = Object.freeze({
  ball: Object.freeze({
    density: 0.32,
    dragWater: 4.8,
    dragAir: 0.25,
    restitution: 0.48,
    maxTilt: 0.24,
  }),
  floating_platform: Object.freeze({
    density: 0.44,
    dragWater: 6.4,
    dragAir: 0.35,
    restitution: 0.12,
    maxTilt: 0.1,
  }),
  wooden_box: Object.freeze({
    density: 0.62,
    dragWater: 5.2,
    dragAir: 0.32,
    restitution: 0.18,
    maxTilt: 0.2,
  }),
  stone: Object.freeze({
    density: 2.6,
    dragWater: 3.4,
    dragAir: 0.12,
    restitution: 0.08,
    maxTilt: 0.08,
  }),
});

/**
 * Assigns default physical properties and velocity fields to a sprite object.
 */
export function attachPhysicsProperties(obj, overrides = {}) {
  const mat = MATERIAL_PROPERTIES[obj.type] || MATERIAL_PROPERTIES.wooden_box;
  const density = Number.isFinite(overrides.density)
    ? overrides.density
    : Number.isFinite(obj.density)
      ? obj.density
      : mat.density;

  const w = obj.radius ? obj.radius * 2 : obj.width || 40;
  const h = obj.radius ? obj.radius * 2 : obj.height || 40;
  const area = obj.radius ? Math.PI * obj.radius * obj.radius : w * h;
  const volume = Math.max(0.25, area / 2500);

  obj.density = density;
  obj.volume = volume;
  obj.mass = Math.max(0.2, density * volume);
  obj.dragWater = overrides.dragWater ?? obj.dragWater ?? mat.dragWater;
  obj.dragAir = overrides.dragAir ?? obj.dragAir ?? mat.dragAir;
  obj.restitution = overrides.restitution ?? obj.restitution ?? mat.restitution;
  obj.maxTilt = overrides.maxTilt ?? obj.maxTilt ?? mat.maxTilt;
  obj.vx = obj.vx ?? 0;
  obj.vy = obj.vy ?? 0;
  obj.angularVelocity = obj.angularVelocity ?? 0;
  obj.submergedFraction = obj.submergedFraction ?? 0;
  obj.wasSubmerged = obj.wasSubmerged ?? false;
  obj.grounded = obj.grounded ?? false;
  obj.isDragged = obj.isDragged ?? false;

  // Derived convenience flag kept in sync with real density
  obj.buoyant = density < PHYSICS_CONFIG.waterDensity;
  return obj;
}

/**
 * Returns the local vertical half-extent and horizontal half-extent of an object.
 */
export function getHalfExtents(obj) {
  const halfW = obj.radius ? obj.radius : (obj.width || 40) / 2;
  const halfH = obj.radius ? obj.radius : (obj.height || 40) / 2;
  return { halfW, halfH };
}

/**
 * Computes the fraction (0..1) of an object's height submerged below surfaceY.
 */
export function computeSubmergedFraction(obj, surfaceY) {
  const { halfH } = getHalfExtents(obj);
  const top = obj.y - halfH;
  const bottom = obj.y + halfH;
  if (bottom <= surfaceY) return 0;
  if (top >= surfaceY) return 1;
  return (bottom - surfaceY) / Math.max(1e-6, bottom - top);
}

/**
 * Finds the topmost object hit at a logical canvas pointer coordinate.
 */
export function findObjectAtPoint(objects, pointer) {
  if (!Array.isArray(objects) || !pointer) return null;
  for (let i = objects.length - 1; i >= 0; i--) {
    const obj = objects[i];
    const { halfW, halfH } = getHalfExtents(obj);
    if (obj.radius) {
      const dx = pointer.x - obj.x;
      const dy = pointer.y - obj.y;
      if (dx * dx + dy * dy <= (obj.radius + 6) * (obj.radius + 6)) {
        return obj;
      }
    } else if (
      pointer.x >= obj.x - halfW - 4 &&
      pointer.x <= obj.x + halfW + 4 &&
      pointer.y >= obj.y - halfH - 4 &&
      pointer.y <= obj.y + halfH + 4
    ) {
      return obj;
    }
  }
  return null;
}

function getLocalSurfaceY(obj, state, tank) {
  const visualLevel = Number.isFinite(state.displayWaterLevel)
    ? state.displayWaterLevel
    : state.waterLevel;
  const baseSurfaceY = tank.y + tank.height * (1 - visualLevel);
  if (visualLevel <= 0.002) {
    return tank.y + tank.height + 50;
  }

  const normX = Math.min(1, Math.max(0, (obj.x - tank.x) / tank.width));
  const waveOffset = state.waterSurface
    ? sampleWaterSurfaceOffset(state.waterSurface, normX, state.waveTime || 0, state.waveBoost || 0)
    : 0;
  return Math.min(tank.y + tank.height, baseSurfaceY + waveOffset);
}

function getLocalWaveSlope(obj, state, tank) {
  if (!state.waterSurface) return 0;
  const normX = Math.min(1, Math.max(0, (obj.x - tank.x) / tank.width));
  const left = sampleWaterSurfaceOffset(
    state.waterSurface,
    Math.max(0, normX - 0.03),
    state.waveTime || 0,
    state.waveBoost || 0
  );
  const right = sampleWaterSurfaceOffset(
    state.waterSurface,
    Math.min(1, normX + 0.03),
    state.waveTime || 0,
    state.waveBoost || 0
  );
  return (right - left) / (tank.width * 0.06);
}

function resolvePlatformCollisions(obj, prevBottom, platforms) {
  const { halfW, halfH } = getHalfExtents(obj);
  const objLeft = obj.x - halfW + 6;
  const objRight = obj.x + halfW - 6;
  const currBottom = obj.y + halfH;

  if (obj.vy < 0) return;

  for (const p of platforms) {
    const overlapsX = objRight > p.x && objLeft < p.x + p.width;
    if (!overlapsX) continue;

    // Land cleanly on top of platform when crossing its surface downward
    const wasAbove = prevBottom <= p.y + 8;
    const nowOnOrBelow = currBottom >= p.y;
    if (wasAbove && nowOnOrBelow) {
      obj.y = p.y - halfH;
      if (obj.vy > 85) {
        obj.vy = -obj.vy * obj.restitution;
      } else {
        obj.vy = 0;
      }
      obj.vx *= 0.86;
      obj.grounded = true;
      break;
    }
  }
}

/**
 * Steps gravity, Archimedes buoyancy, drag, splash ripples, and wall/platform collisions.
 */
export function stepPhysics(
  objects,
  state,
  dt,
  config = GAME_CONFIG,
  physics = PHYSICS_CONFIG,
  platforms = LEVEL_DATA.platforms
) {
  if (!Array.isArray(objects) || dt <= 0) return;

  const clampedDt = Math.min(dt, 0.05);
  const subSteps = physics.subSteps || 2;
  const stepDt = clampedDt / subSteps;
  const { tank } = config;
  const leftWall = tank.x;
  const rightWall = tank.x + tank.width;
  const floorY = tank.y + tank.height;

  for (let s = 0; s < subSteps; s++) {
    for (const obj of objects) {
      if (!Number.isFinite(obj.density)) {
        attachPhysicsProperties(obj);
      }

      if (obj.isDragged) {
        obj.grounded = false;
        obj.angularVelocity *= 0.8;
        obj.rotation *= 0.88;
        continue;
      }

      const { halfW, halfH } = getHalfExtents(obj);
      const prevBottom = obj.y + halfH;
      const surfaceY = getLocalSurfaceY(obj, state, tank);
      const submerged = computeSubmergedFraction(obj, surfaceY);

      // Detect water-entry splash to disturb the live spring-column wave surface
      if (!obj.wasSubmerged && submerged > 0.04 && obj.vy > 40 && state.waterSurface) {
        const normX = Math.min(1, Math.max(0, (obj.x - tank.x) / tank.width));
        const impact = Math.min(340, obj.vy * obj.mass * 0.65);
        disturbWaterSurface(state.waterSurface, normX, impact, 2);
      }

      obj.wasSubmerged = submerged > 0.04;
      obj.submergedFraction = submerged;
      obj.grounded = false;

      // Net vertical acceleration: Gravity - Archimedes Buoyancy
      const gravityForce = obj.mass * physics.gravity;
      const displacedWaterMass = physics.waterDensity * obj.volume * submerged;
      const buoyancyForce = displacedWaterMass * physics.gravity;
      let ay = (gravityForce - buoyancyForce) / obj.mass;

      // Fluid drag proportional to submersion + light air drag
      const drag = obj.dragAir * (1 - submerged) + obj.dragWater * submerged;
      const dampingFactor = Math.max(0, 1 - drag * stepDt);

      // Subtle lateral water current push while pouring or draining
      let ax = 0;
      if (submerged > 0.08) {
        if (state.isFilling) ax += 28 * submerged * (1 / Math.max(0.6, obj.density));
        if (state.isDraining) ax += 22 * submerged * (1 / Math.max(0.6, obj.density));
      }

      obj.vx = (obj.vx + ax * stepDt) * dampingFactor;
      obj.vy = (obj.vy + ay * stepDt) * dampingFactor;

      // Clamp extreme speeds
      obj.vx = Math.max(-physics.maxSpeed, Math.min(physics.maxSpeed, obj.vx));
      obj.vy = Math.max(-physics.maxSpeed, Math.min(physics.maxSpeed, obj.vy));

      obj.x += obj.vx * stepDt;
      obj.y += obj.vy * stepDt;

      // Resolve tank side walls
      if (obj.x - halfW < leftWall) {
        obj.x = leftWall + halfW;
        obj.vx = Math.abs(obj.vx) * obj.restitution;
      } else if (obj.x + halfW > rightWall) {
        obj.x = rightWall - halfW;
        obj.vx = -Math.abs(obj.vx) * obj.restitution;
      }

      // Resolve tank top ceiling gently
      if (obj.y - halfH < tank.y) {
        obj.y = tank.y + halfH;
        obj.vy = Math.max(0, obj.vy);
      }

      // Resolve fixed platforms (one-way landing on top edge)
      if (Array.isArray(platforms) && platforms.length > 0) {
        resolvePlatformCollisions(obj, prevBottom, platforms);
      }

      // Resolve tank seabed floor
      if (obj.y + halfH >= floorY) {
        obj.y = floorY - halfH;
        if (obj.vy > 75) {
          obj.vy = -obj.vy * obj.restitution;
        } else {
          obj.vy = 0;
        }
        obj.vx *= 0.85;
        obj.grounded = true;
      }

      // Angular tilt: settle toward local wave slope when floating, or level when resting
      let targetAngle = 0;
      if (submerged > 0.05 && submerged < 0.96 && !obj.grounded) {
        const slope = getLocalWaveSlope(obj, state, tank);
        targetAngle = Math.max(-obj.maxTilt, Math.min(obj.maxTilt, slope * 0.7));
      } else if (obj.grounded) {
        targetAngle = 0;
      }

      const angleError = targetAngle - (obj.rotation || 0);
      obj.angularVelocity += angleError * physics.waveTorque * stepDt;
      obj.angularVelocity *= Math.max(0, 1 - physics.angularDamping * stepDt);
      obj.rotation = (obj.rotation || 0) + obj.angularVelocity * stepDt;

      // Snap tiny resting jitter
      if (obj.grounded && Math.abs(obj.vx) < 1.5) obj.vx = 0;
      if (obj.grounded && Math.abs(obj.vy) < 1.5) obj.vy = 0;
    }
  }
}
