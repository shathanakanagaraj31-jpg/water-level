import { GAME_CONFIG } from "./config.js";

/**
 * Creates a 1D spring-column wave mesh for smooth, realistic water surface motion.
 */
export function createWaterSurface(columnCount = GAME_CONFIG.wave.columns) {
  const count = Math.max(8, Math.floor(columnCount));
  return {
    columnCount: count,
    offsets: new Float32Array(count),
    velocities: new Float32Array(count),
  };
}

/**
 * Injects a localized impulse into the water surface (normalized position 0..1).
 */
export function disturbWaterSurface(surface, normalizedX, impulseVelocity, spreadRadius = 2) {
  if (!surface || !surface.columnCount) return;
  const { columnCount, velocities } = surface;
  const center = Math.round(Math.min(1, Math.max(0, normalizedX)) * (columnCount - 1));

  for (let i = -spreadRadius; i <= spreadRadius; i++) {
    const idx = center + i;
    if (idx < 0 || idx >= columnCount) continue;
    const falloff = 1 - Math.abs(i) / (spreadRadius + 1);
    velocities[idx] += impulseVelocity * falloff;
  }
}

/**
 * Advances the spring-column wave simulation and propagates ripples to neighbors.
 */
export function stepWaterSurface(surface, dt, worldTime, options = {}) {
  if (!surface || !surface.columnCount || dt <= 0) return;

  const {
    stiffness = 140,
    damping = 4.2,
    spread = 0.24,
    inflowIntensity = 0,
    outflowIntensity = 0,
    waveBoost = 0,
  } = options;

  const { columnCount, offsets, velocities } = surface;
  const clampedDt = Math.min(dt, 0.05);

  // Subtle ambient current + inlet splash disturbance + drain drawdown
  if (inflowIntensity > 0.02) {
    const splashPulse = Math.sin(worldTime * 19) * 0.5 + 0.5;
    disturbWaterSurface(surface, 0.048, (95 + splashPulse * 140) * inflowIntensity * clampedDt * 8, 2);
  }
  if (outflowIntensity > 0.02) {
    disturbWaterSurface(surface, 0.935, -80 * outflowIntensity * clampedDt * 6, 3);
  }

  // Spring-damper integration per column
  const maxOffset = 22 + waveBoost * 10;
  for (let i = 0; i < columnCount; i++) {
    const ambientForce =
      Math.sin(worldTime * 2.4 + i * 0.34) * (16 + waveBoost * 26) +
      Math.cos(worldTime * 1.5 - i * 0.21) * (10 + waveBoost * 16);

    const accel = -stiffness * offsets[i] - damping * velocities[i] + ambientForce;
    velocities[i] += accel * clampedDt;
    offsets[i] += velocities[i] * clampedDt;

    if (offsets[i] > maxOffset) {
      offsets[i] = maxOffset;
      velocities[i] *= -0.35;
    } else if (offsets[i] < -maxOffset) {
      offsets[i] = -maxOffset;
      velocities[i] *= -0.35;
    }
  }

  // Neighbor wave propagation passes
  const leftDeltas = new Float32Array(columnCount);
  const rightDeltas = new Float32Array(columnCount);
  const neighborFactor = spread * Math.min(1, clampedDt * 60);

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < columnCount; i++) {
      if (i > 0) {
        leftDeltas[i] = neighborFactor * (offsets[i] - offsets[i - 1]);
        velocities[i - 1] += leftDeltas[i];
      }
      if (i < columnCount - 1) {
        rightDeltas[i] = neighborFactor * (offsets[i] - offsets[i + 1]);
        velocities[i + 1] += rightDeltas[i];
      }
    }

    for (let i = 0; i < columnCount; i++) {
      if (i > 0) offsets[i - 1] += leftDeltas[i] * 0.35;
      if (i < columnCount - 1) offsets[i + 1] += rightDeltas[i] * 0.35;
    }
  }
}

/**
 * Samples the interpolated vertical wave offset at any normalized X (0..1).
 */
export function sampleWaterSurfaceOffset(surface, normalizedX, waveTime = 0, waveBoost = 0) {
  if (!surface || !surface.columnCount) return 0;
  const { columnCount, offsets } = surface;
  const clampedX = Math.min(1, Math.max(0, normalizedX));
  const scaled = clampedX * (columnCount - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const nextIdx = Math.min(columnCount - 1, idx + 1);
  const springOffset = offsets[idx] + (offsets[nextIdx] - offsets[idx]) * frac;

  // Fine high-frequency shimmer layered on top of spring columns
  const amp = 2.6 + waveBoost * 3.8;
  const shimmer =
    Math.sin(clampedX * Math.PI * 6 + waveTime * 1.15) * amp +
    Math.cos(clampedX * Math.PI * 10 - waveTime * 0.8) * (amp * 0.45);

  return springOffset + shimmer;
}

/**
 * Spawns animated splash droplets and plunge bubbles while water is pouring in.
 */
export function spawnFlowParticles(particles, state, config = GAME_CONFIG, rng = Math.random) {
  if (!Array.isArray(particles)) return;
  const { tank, wave } = config;
  const maxParticles = wave.maxParticles || 120;
  if (particles.length >= maxParticles) return;

  const surfaceY = tank.y + tank.height * (1 - state.displayWaterLevel);
  const landingX = tank.x + 50;

  if (state.inflowIntensity > 0.08 && rng() < 0.78) {
    // Airborne splash droplet
    const spread = (rng() - 0.5) * 140;
    particles.push({
      type: "droplet",
      x: landingX + (rng() - 0.5) * 18,
      y: Math.min(tank.y + tank.height - 6, Math.max(tank.y + 42, surfaceY - 2)),
      vx: spread,
      vy: -(90 + rng() * 140) * Math.max(0.4, state.inflowIntensity),
      radius: 2 + rng() * 3.2,
      life: 0,
      maxLife: 0.45 + rng() * 0.38,
    });
  }

  if (state.inflowIntensity > 0.12 && state.displayWaterLevel > 0.04 && rng() < 0.85) {
    // Submerged plunge bubble rising back to surface
    particles.push({
      type: "bubble",
      x: landingX + (rng() - 0.5) * 34,
      y: Math.min(tank.y + tank.height - 12, surfaceY + 8 + rng() * 34),
      vx: (rng() - 0.5) * 36,
      vy: -(48 + rng() * 58),
      radius: 2.2 + rng() * 4.2,
      life: 0,
      maxLife: 0.65 + rng() * 0.75,
      wobblePhase: rng() * Math.PI * 2,
    });
  }
}

/**
 * Advances active splash droplets and plunge bubbles and prunes expired particles.
 */
export function stepWaterParticles(particles, dt, config = GAME_CONFIG, surfaceY = null) {
  if (!Array.isArray(particles) || particles.length === 0) return;
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const { tank } = config;
  const waterTopY = surfaceY === null ? tank.y + tank.height * 0.5 : surfaceY;
  const bottomY = tank.y + tank.height - 4;

  let writeIdx = 0;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.life += clampedDt;
    if (p.life >= p.maxLife) continue;

    if (p.type === "droplet") {
      p.vy += 460 * clampedDt; // gravity
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      if (p.y > bottomY || (p.vy > 0 && p.y >= waterTopY + 4)) {
        continue;
      }
    } else if (p.type === "bubble") {
      p.wobblePhase = (p.wobblePhase || 0) + clampedDt * 8;
      p.x += (p.vx + Math.sin(p.wobblePhase) * 24) * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.96;
      if (p.y <= waterTopY + p.radius) {
        continue;
      }
    }

    p.x = Math.min(tank.x + tank.width - 4, Math.max(tank.x + 4, p.x));
    particles[writeIdx++] = p;
  }

  particles.length = writeIdx;
}
