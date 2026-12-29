import { GAME_CONFIG } from "./config.js";
import { LEVEL_DATA, getLevelPlatforms } from "./level.js";
import { sampleWaterSurfaceOffset } from "./waterSimulation.js";
import { drawSprite } from "./sprites.js";

function drawRoundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function getWaveY(xOffset, waterSurfaceY, wave, waveTime, amplitudeBoost = 0) {
  const amp = wave.amplitude + amplitudeBoost;
  return (
    waterSurfaceY +
    Math.sin(xOffset * wave.frequency + waveTime) * amp +
    Math.cos(xOffset * wave.frequency * 0.55 - waveTime * 0.7) * (amp * 0.42)
  );
}

/**
 * Layer 1: Exterior sunlit aquarium room backdrop.
 */
function drawRoomBackdrop(ctx, config) {
  const { width, height, colors } = config;
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, colors.roomTop);
  bg.addColorStop(0.55, colors.roomMid);
  bg.addColorStop(1, colors.roomBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative wall stripes for depth
  ctx.fillStyle = "rgba(186, 230, 253, 0.035)";
  for (let x = 0; x < width; x += 64) {
    ctx.fillRect(x, 0, 30, height);
  }

  // Soft overhead skylight halo
  const halo = ctx.createRadialGradient(width / 2, 0, 40, width / 2, 0, width * 0.62);
  halo.addColorStop(0, "rgba(125, 211, 252, 0.28)");
  halo.addColorStop(1, "rgba(125, 211, 252, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height * 0.65);

  // Floor shelf line under the tank
  const floorY = config.tank.y + config.tank.height + config.tank.floorThickness;
  ctx.fillStyle = "rgba(4, 18, 30, 0.55)";
  ctx.fillRect(0, floorY, width, height - floorY);
}

/**
 * Layer 2: Tank interior sky/air backdrop, distant rock silhouettes, and sunbeams.
 */
function drawTankBackdrop(ctx, config) {
  const { tank, colors } = config;
  const airGrad = ctx.createLinearGradient(0, tank.y, 0, tank.y + tank.height);
  airGrad.addColorStop(0, colors.tankAirTop);
  airGrad.addColorStop(0.45, colors.tankAirBottom);
  airGrad.addColorStop(1, "#2ca7d9");
  ctx.fillStyle = airGrad;
  ctx.fillRect(tank.x, tank.y, tank.width, tank.height);

  // Soft drifting clouds near top of tank
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  const drawCloud = (cx, cy, s) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 8 * s, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 46 * s, cy, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(tank.x + 160, tank.y + 72, 0.9);
  drawCloud(tank.x + 760, tank.y + 56, 1.05);

  // Distant underwater rock/reef silhouettes for parallax depth
  const bottom = tank.y + tank.height;
  ctx.fillStyle = "rgba(18, 92, 130, 0.34)";
  ctx.beginPath();
  ctx.moveTo(tank.x, bottom);
  ctx.lineTo(tank.x, bottom - 150);
  ctx.quadraticCurveTo(tank.x + 140, bottom - 230, tank.x + 280, bottom - 140);
  ctx.quadraticCurveTo(tank.x + 420, bottom - 260, tank.x + 560, bottom - 165);
  ctx.quadraticCurveTo(tank.x + 740, bottom - 250, tank.x + 880, bottom - 150);
  ctx.quadraticCurveTo(tank.x + 980, bottom - 210, tank.x + tank.width, bottom - 135);
  ctx.lineTo(tank.x + tank.width, bottom);
  ctx.closePath();
  ctx.fill();

  // Horizontal gauge marks (25%, 50%, 75%)
  ctx.strokeStyle = colors.gridLine;
  ctx.lineWidth = 1.25;
  ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  for (const mark of [0.25, 0.5, 0.75]) {
    const y = tank.y + tank.height * (1 - mark);
    ctx.beginPath();
    ctx.moveTo(tank.x, y);
    ctx.lineTo(tank.x + tank.width, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(mark * 100)}%`, tank.x + 14, y - 12);
  }
}

/**
 * Draws the pouring stream and surface splash droplets from the inlet pipe.
 */
function drawInletStream(ctx, state, config, surfaceY) {
  const intensity = state.inflowIntensity || 0;
  if (intensity <= 0.01) return;

  const { tank } = config;
  const nozzleX = tank.x + 16;
  const nozzleY = tank.y + 49;
  const bottom = tank.y + tank.height;
  const landingX = tank.x + 48;
  const landingY = Math.min(bottom - 4, Math.max(nozzleY + 8, surfaceY));
  const streamWidth = 10 + intensity * 12;

  ctx.save();
  ctx.globalAlpha = Math.min(1, intensity * 0.95);

  // Curved falling water arc from pipe mouth to current water surface
  const streamGrad = ctx.createLinearGradient(nozzleX, nozzleY, landingX, landingY);
  streamGrad.addColorStop(0, "rgba(186, 230, 253, 0.95)");
  streamGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.9)");
  streamGrad.addColorStop(1, "rgba(14, 165, 233, 0.85)");

  ctx.strokeStyle = streamGrad;
  ctx.lineWidth = streamWidth;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(nozzleX, nozzleY);
  ctx.quadraticCurveTo(landingX + 8, nozzleY + 6, landingX, landingY + 6);
  ctx.stroke();

  // Animated bright streak inside the stream
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = Math.max(2, streamWidth * 0.25);
  ctx.setLineDash([14, 12]);
  ctx.lineDashOffset = -state.worldTime * 190;
  ctx.beginPath();
  ctx.moveTo(nozzleX, nozzleY);
  ctx.quadraticCurveTo(landingX + 6, nozzleY + 8, landingX, landingY + 4);
  ctx.stroke();
  ctx.setLineDash([]);

  // Splash foam & flying droplets at water surface contact point
  for (let i = 0; i < 6; i++) {
    const phase = (state.worldTime * 5 + i * 0.37) % 1;
    const angle = (i - 2.5) * 0.42;
    const dx = Math.sin(angle) * (14 + phase * 36);
    const dy = -Math.sin(phase * Math.PI) * (16 + (i % 2) * 10);
    ctx.fillStyle = `rgba(224, 247, 255, ${(1 - phase) * 0.9})`;
    ctx.beginPath();
    ctx.arc(landingX + dx, landingY + dy, 3 + (1 - phase) * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expanding splash ring
  const ringSpread = 12 + ((state.worldTime * 42) % 28);
  ctx.strokeStyle = "rgba(224, 247, 255, 0.75)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(landingX, landingY + 1, ringSpread, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws suction swirl arcs pulling water toward the bottom-right drain grate.
 */
function drawDrainEffect(ctx, state, config, surfaceY) {
  const intensity = state.outflowIntensity || 0;
  if (intensity <= 0.01) return;

  const { tank } = config;
  const drainCenterX = tank.x + tank.width - 64;
  const drainCenterY = tank.y + tank.height - 6;

  ctx.save();
  ctx.globalAlpha = Math.min(1, intensity * 0.9);

  // Swirling suction streaks pulling into drain grate
  for (let i = 0; i < 6; i++) {
    const progress = (state.worldTime * 2.4 + i / 6) % 1;
    const spreadX = (i - 2.5) * 28 * (1 - progress);
    const startY = Math.max(surfaceY + 6, drainCenterY - 82 * (1 - progress));
    const px = drainCenterX + spreadX + Math.sin(state.worldTime * 8 + i) * 6 * (1 - progress);
    const py = startY;

    ctx.fillStyle = `rgba(254, 215, 170, ${(1 - progress) * 0.85})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.5 + (1 - progress) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft downward glow cone above drain
  const glow = ctx.createRadialGradient(
    drainCenterX,
    drainCenterY,
    4,
    drainCenterX,
    drainCenterY,
    54
  );
  glow.addColorStop(0, "rgba(251, 146, 60, 0.55)");
  glow.addColorStop(1, "rgba(251, 146, 60, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(drainCenterX, drainCenterY, 54, Math.PI, 0);
  ctx.fill();

  ctx.restore();
}

function buildSurfacePoints(state, tank, surfaceY, bottom, steps = 48, shiftY = 0, scale = 1) {
  const pts = [];
  const waveBoost = state.waveBoost || 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = tank.x + t * tank.width;
    const offset = state.waterSurface
      ? sampleWaterSurfaceOffset(state.waterSurface, t, state.waveTime, waveBoost) * scale
      : getWaveY(t * tank.width, 0, GAME_CONFIG.wave, state.waveTime, waveBoost * 6) * scale;
    pts.push({ x, y: Math.min(bottom, Math.max(tank.y - 6, surfaceY + shiftY + offset)) });
  }
  return pts;
}

function traceSmoothCurve(ctx, points) {
  if (points.length < 2) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}

function drawFlowParticles(ctx, state) {
  const particles = state.waterParticles;
  if (!particles || particles.length === 0) return;

  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    if (p.type === "droplet") {
      ctx.fillStyle = `rgba(224, 247, 255, ${alpha * 0.92})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "bubble") {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(224, 247, 255, ${alpha * 0.25})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.78})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.x - p.radius * 0.3, p.y - p.radius * 0.3, Math.max(0.9, p.radius * 0.28), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
      ctx.fill();
    }
  }
}

function drawCausticWeb(ctx, state, tank, surfaceY, bottom) {
  // Undulating bright caustic ribbons near the upper water zone
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let band = 0; band < 2; band++) {
    const baseY = surfaceY + 28 + band * 44;
    if (baseY > bottom - 16) continue;
    ctx.beginPath();
    for (let x = 0; x <= tank.width; x += 28) {
      const py =
        baseY +
        Math.sin(x * 0.014 + state.worldTime * (1.8 + band * 0.4) + band * 2.1) * 11 +
        Math.cos(x * 0.025 - state.worldTime * 1.2) * 5;
      if (x === 0) ctx.moveTo(tank.x + x, py);
      else ctx.lineTo(tank.x + x, py);
    }
    ctx.strokeStyle = band === 0 ? "rgba(186, 240, 255, 0.26)" : "rgba(125, 211, 252, 0.16)";
    ctx.lineWidth = band === 0 ? 5 : 3;
    ctx.stroke();
  }

  // Dancing caustic oval pools projected along the sandy seabed
  for (let i = 0; i < 8; i++) {
    const cx = tank.x + 80 + i * 124 + Math.sin(state.worldTime * 1.1 + i * 1.3) * 26;
    const cy = bottom - 14 + Math.cos(state.worldTime * 1.5 + i) * 3;
    const rx = 28 + Math.sin(state.worldTime * 2.2 + i * 0.9) * 8;
    const alpha = 0.16 + Math.sin(state.worldTime * 2.8 + i * 1.7) * 0.07;
    ctx.fillStyle = `rgba(224, 250, 255, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Layer 3: Animated translucent water body with 3-layer spring waves, caustics, foam, and flow FX.
 */
function drawWaterBody(ctx, state, config) {
  const { tank, colors, wave } = config;
  const bottom = tank.y + tank.height;
  const visualLevel =
    Number.isFinite(state.displayWaterLevel) ? state.displayWaterLevel : state.waterLevel;
  const surfaceY = tank.y + tank.height * (1 - visualLevel);
  const ampBoost = (state.waveBoost || 0) * (wave.boostAmplitude || 0);

  // Inlet water stream drawn behind front crest so it splashes cleanly into the tank
  drawInletStream(ctx, state, config, surfaceY);

  if (visualLevel > 0.002) {
    // 1. Far parallax wave crest
    ctx.beginPath();
    ctx.moveTo(tank.x, bottom);
    for (let x = 0; x <= tank.width; x += 14) {
      const wy = getWaveY(x + 120, surfaceY - 8, wave, -state.waveTime * 0.65, ampBoost * 0.6);
      ctx.lineTo(tank.x + x, Math.min(bottom, wy));
    }
    ctx.lineTo(tank.x + tank.width, bottom);
    ctx.closePath();
    ctx.fillStyle = colors.waterBack;
    ctx.fill();

    // 2. Mid-ground translucent swell
    ctx.beginPath();
    ctx.moveTo(tank.x, bottom);
    for (let x = 0; x <= tank.width; x += 12) {
      const wy = getWaveY(x + 48, surfaceY - 3, wave, state.waveTime * 0.85, ampBoost * 0.8);
      ctx.lineTo(tank.x + x, Math.min(bottom, wy));
    }
    ctx.lineTo(tank.x + tank.width, bottom);
    ctx.closePath();
    ctx.fillStyle = colors.waterMidWave || "rgba(14, 165, 233, 0.56)";
    ctx.fill();

    // 3. Main spring-column water surface with smooth quadratic curve
    const surfacePoints = buildSurfacePoints(state, tank, surfaceY, bottom, 48, 0, 1);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tank.x, bottom);
    ctx.lineTo(surfacePoints[0].x, surfacePoints[0].y);
    traceSmoothCurve(ctx, surfacePoints);
    ctx.lineTo(tank.x + tank.width, bottom);
    ctx.closePath();

    const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, bottom);
    waterGrad.addColorStop(0, colors.waterTop);
    waterGrad.addColorStop(0.28, colors.waterMid);
    waterGrad.addColorStop(1, colors.waterDeep);
    ctx.fillStyle = waterGrad;
    ctx.fill();

    // Clip sunbeams, caustics, fish, drain effect, and bubbles inside the water body
    ctx.clip();

    // Diagonal shimmering light rays from the water surface
    for (let i = 0; i < 6; i++) {
      const base = tank.x + 85 + i * 185 + Math.sin(state.worldTime * 0.55 + i * 1.1) * 22;
      const beamGrad = ctx.createLinearGradient(base, surfaceY, base + 95, bottom);
      beamGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
      beamGrad.addColorStop(0.65, "rgba(186, 230, 253, 0.08)");
      beamGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(base - 22, surfaceY - 16);
      ctx.lineTo(base + 36, surfaceY - 16);
      ctx.lineTo(base + 155, bottom);
      ctx.lineTo(base + 42, bottom);
      ctx.closePath();
      ctx.fill();
    }

    // Underwater caustic light ribbons & seabed shimmer
    drawCausticWeb(ctx, state, tank, surfaceY, bottom);

    // Translucent foam thickness band tucked just underneath the crest
    ctx.beginPath();
    traceSmoothCurve(ctx, surfacePoints);
    ctx.strokeStyle = colors.waterFoam || "rgba(232, 251, 255, 0.5)";
    ctx.lineWidth = 10;
    ctx.stroke();

    // Ambient schooling fish swimming inside water
    drawAmbientFish(ctx, state, tank, surfaceY, bottom);

    // Rising ambient bubbles
    drawBubbles(ctx, state, tank, surfaceY, bottom);

    // Drain suction swirl near bottom-right grate
    drawDrainEffect(ctx, state, config, surfaceY);

    ctx.restore();

    // Crisp bright meniscus crest line along top edge
    ctx.beginPath();
    traceSmoothCurve(ctx, surfacePoints);
    ctx.strokeStyle = colors.waterHighlight;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.stroke();

    // Subtle sparkle glints dancing along wave crests
    for (let i = 3; i < surfacePoints.length - 3; i += 6) {
      const p = surfacePoints[i];
      const shimmer = Math.sin(state.worldTime * 4.5 + i * 1.4);
      if (shimmer > 0.45) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(shimmer - 0.45) * 1.4})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 1, 10, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle wet-glass meniscus glow hugging left and right tank walls
    const leftY = surfacePoints[0].y;
    const rightY = surfacePoints[surfacePoints.length - 1].y;
    ctx.fillStyle = "rgba(224, 247, 255, 0.42)";
    ctx.fillRect(tank.x, leftY - 4, 4, 18);
    ctx.fillRect(tank.x + tank.width - 4, rightY - 4, 4, 18);
  }

  // Dynamic splash droplets and plunge bubbles rendered above the surface crest
  drawFlowParticles(ctx, state);

  // Target level marker (glows green when matched!)
  const isMatched = state.waterStatus === "matched";
  const targetY = tank.y + tank.height * (1 - state.targetWaterLevel);
  const lineColor = isMatched ? colors.targetMatched : colors.targetLine;

  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = isMatched ? 3.5 : 2.5;
  if (isMatched) {
    ctx.shadowColor = lineColor;
    ctx.shadowBlur = 10;
  }
  ctx.beginPath();
  ctx.moveTo(tank.x, targetY);
  ctx.lineTo(tank.x + tank.width, targetY);
  ctx.stroke();
  ctx.restore();

  const badgeW = isMatched ? 124 : 110;
  ctx.fillStyle = isMatched ? "#166534" : "#b45309";
  ctx.fillRect(tank.x + tank.width - badgeW - 12, targetY - 26, badgeW, 20);
  ctx.fillStyle = isMatched ? "#dcfce7" : "#fef08a";
  ctx.font = '700 12px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    isMatched ? "MATCHED ✓" : `TARGET ${Math.round(state.targetWaterLevel * 100)}%`,
    tank.x + tank.width - badgeW / 2 - 12,
    targetY - 16
  );
}

/**
 * Layer 4: Sandy seabed dunes, pebbles, shells, and starfish.
 */
function drawSeabed(ctx, config) {
  const { tank, colors } = config;
  const bottom = tank.y + tank.height;

  // Back sand dune
  ctx.fillStyle = colors.sandMid;
  ctx.beginPath();
  ctx.moveTo(tank.x, bottom);
  ctx.lineTo(tank.x, bottom - 22);
  ctx.quadraticCurveTo(tank.x + 260, bottom - 46, tank.x + 520, bottom - 22);
  ctx.quadraticCurveTo(tank.x + 790, bottom - 48, tank.x + tank.width, bottom - 20);
  ctx.lineTo(tank.x + tank.width, bottom);
  ctx.closePath();
  ctx.fill();

  // Front sunlit sand dune
  const sandGrad = ctx.createLinearGradient(0, bottom - 26, 0, bottom);
  sandGrad.addColorStop(0, colors.sandTop);
  sandGrad.addColorStop(1, colors.sandDark);
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(tank.x, bottom);
  ctx.lineTo(tank.x, bottom - 14);
  ctx.quadraticCurveTo(tank.x + 190, bottom - 30, tank.x + 410, bottom - 14);
  ctx.quadraticCurveTo(tank.x + 700, bottom - 28, tank.x + tank.width, bottom - 12);
  ctx.lineTo(tank.x + tank.width, bottom);
  ctx.closePath();
  ctx.fill();

  // Smooth river pebbles
  for (const p of LEVEL_DATA.decorations.pebbles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.beginPath();
    ctx.ellipse(p.x - p.rx * 0.25, p.y - p.ry * 0.25, p.rx * 0.45, p.ry * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Decorative seashells
  for (const s of LEVEL_DATA.decorations.shells) {
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(180, 83, 9, 0.35)";
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + i * (s.size * 0.35), s.y - s.size * 0.85);
      ctx.stroke();
    }
  }

  // Starfish
  for (const sf of LEVEL_DATA.decorations.starfish) {
    ctx.save();
    ctx.translate(sf.x, sf.y);
    ctx.rotate(sf.rotation);
    ctx.fillStyle = sf.color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? sf.radius : sf.radius * 0.45;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws swaying kelp / seaweed clusters.
 */
function drawSeaweed(ctx, worldTime) {
  for (const cluster of LEVEL_DATA.decorations.seaweed) {
    for (let b = 0; b < cluster.blades; b++) {
      const offsetX = (b - (cluster.blades - 1) / 2) * 14;
      const h = cluster.height * (0.78 + (b % 2) * 0.22);
      const sway = Math.sin(worldTime * 1.9 + cluster.phase + b * 0.9) * 14;
      const baseX = cluster.x + offsetX;
      const baseY = cluster.baseY;

      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.bezierCurveTo(
        baseX + sway * 0.4 - 10,
        baseY - h * 0.35,
        baseX + sway * 0.9 + 12,
        baseY - h * 0.72,
        baseX + sway,
        baseY - h
      );
      ctx.strokeStyle = b % 2 === 0 ? cluster.color : cluster.highlight;
      ctx.lineWidth = 8 - b;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }
}

/**
 * Draws colorful branching coral, brain coral, and swaying sea anemones.
 */
function drawCorals(ctx, worldTime) {
  for (const c of LEVEL_DATA.decorations.corals) {
    ctx.save();
    ctx.translate(c.x, c.baseY);
    ctx.scale(c.scale, c.scale);

    if (c.type === "branch") {
      ctx.strokeStyle = c.color;
      ctx.lineCap = "round";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -34);
      ctx.moveTo(0, -18);
      ctx.lineTo(-18, -42);
      ctx.moveTo(0, -24);
      ctx.lineTo(20, -46);
      ctx.moveTo(-10, -32);
      ctx.lineTo(-22, -52);
      ctx.moveTo(11, -36);
      ctx.lineTo(24, -56);
      ctx.stroke();

      ctx.strokeStyle = c.highlight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, -6);
      ctx.lineTo(-2, -32);
      ctx.moveTo(8, -32);
      ctx.lineTo(18, -45);
      ctx.stroke();
    } else if (c.type === "brain") {
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(-12, -10, 16, Math.PI, 0);
      ctx.arc(8, -12, 18, Math.PI, 0);
      ctx.arc(24, -8, 13, Math.PI, 0);
      ctx.lineTo(37, 0);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = c.highlight;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-8, -12, 8, Math.PI * 1.1, Math.PI * 1.85);
      ctx.moveTo(2, -15);
      ctx.arc(10, -14, 9, Math.PI * 1.15, Math.PI * 1.9);
      ctx.stroke();
    } else if (c.type === "anemone") {
      for (let i = -3; i <= 3; i++) {
        const sway = Math.sin(worldTime * 2.4 + c.x * 0.03 + i) * 5;
        ctx.strokeStyle = i % 2 === 0 ? c.color : c.highlight;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(i * 5, 0);
        ctx.quadraticCurveTo(i * 7 + sway * 0.5, -18, i * 9 + sway, -34 + Math.abs(i) * 2);
        ctx.stroke();
      }
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.ellipse(0, -2, 22, 7, 0, Math.PI, 0);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawAmbientFish(ctx, state, tank, surfaceY, bottom) {
  const usableTop = Math.min(bottom - 35, surfaceY + 26);
  const usableHeight = Math.max(40, bottom - 48 - usableTop);

  for (const fish of LEVEL_DATA.decorations.fish) {
    const span = tank.width + 120;
    const travel = ((fish.baseX - tank.x + state.worldTime * fish.speed * fish.direction) % span + span) % span;
    const x = tank.x - 60 + travel;
    const y = usableTop + usableHeight * fish.yOffset + Math.sin(state.worldTime * 2.2 + fish.phase) * 7;

    if (y < surfaceY + 12) continue;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(fish.direction, 1);

    const tailWag = Math.sin(state.worldTime * 9 + fish.phase) * 3;
    ctx.fillStyle = fish.finColor;
    ctx.beginPath();
    ctx.moveTo(-fish.size * 0.8, 0);
    ctx.lineTo(-fish.size * 1.55, -fish.size * 0.55 + tailWag);
    ctx.lineTo(-fish.size * 1.55, fish.size * 0.55 + tailWag);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fish.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, fish.size, fish.size * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute eye
    ctx.fillStyle = "#082038";
    ctx.beginPath();
    ctx.arc(fish.size * 0.45, -fish.size * 0.12, Math.max(1.8, fish.size * 0.15), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(fish.size * 0.48, -fish.size * 0.16, Math.max(0.8, fish.size * 0.06), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawBubbles(ctx, state, tank, surfaceY, bottom) {
  const columnHeight = Math.max(30, bottom - surfaceY);

  for (const b of LEVEL_DATA.decorations.bubbles) {
    const progress = ((state.worldTime * b.speed) / columnHeight + b.offset) % 1;
    const y = bottom - 10 - progress * (columnHeight - 6);
    if (y < surfaceY + b.radius) continue;
    const x = b.x + Math.sin(state.worldTime * 2.1 + b.offset * 12) * b.drift;

    ctx.beginPath();
    ctx.arc(x, y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(224, 247, 255, 0.24)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Tiny bubble shine dot
    ctx.beginPath();
    ctx.arc(x - b.radius * 0.32, y - b.radius * 0.32, Math.max(1.2, b.radius * 0.28), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fill();
  }
}

/**
 * Layer 5: Colorful beveled solid platforms inside the tank.
 */
function drawPlatforms(ctx, state, config) {
  const { tank } = config;
  const visualLevel =
    Number.isFinite(state?.displayWaterLevel) ? state.displayWaterLevel : (state?.waterLevel ?? 0);
  const surfaceY = tank.y + tank.height * (1 - visualLevel);
  const platforms = getLevelPlatforms(state?.level || 1, state?.worldTime || 0);

  for (const p of platforms) {
    // Soft drop shadow beneath each platform
    ctx.fillStyle = "rgba(3, 22, 38, 0.28)";
    drawRoundedRectPath(ctx, p.x + 3, p.y + 6, p.width, p.height, 9);
    ctx.fill();

    // Main stone/tile body
    const bodyGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.height);
    bodyGrad.addColorStop(0, p.bodyColor);
    bodyGrad.addColorStop(1, p.bodyDark);
    ctx.fillStyle = bodyGrad;
    drawRoundedRectPath(ctx, p.x, p.y, p.width, p.height, 8);
    ctx.fill();

    // Vertical masonry seams
    ctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
    ctx.lineWidth = 1.5;
    for (let sx = p.x + 48; sx < p.x + p.width - 20; sx += 48) {
      ctx.beginPath();
      ctx.moveTo(sx, p.y + 9);
      ctx.lineTo(sx, p.y + p.height - 2);
      ctx.stroke();
    }

    // Bright colorful top cap strip
    ctx.fillStyle = p.capColor;
    drawRoundedRectPath(ctx, p.x - 2, p.y - 2, p.width + 4, 11, 6);
    ctx.fill();

    // Gloss highlight along top edge
    ctx.fillStyle = p.accentColor;
    drawRoundedRectPath(ctx, p.x + 8, p.y, p.width - 16, 3.5, 2);
    ctx.fill();

    // Dancing underwater caustic shimmer if the platform is submerged
    if (p.y > surfaceY + 4) {
      ctx.save();
      drawRoundedRectPath(ctx, p.x, p.y - 2, p.width, 10, 5);
      ctx.clip();
      const shimmerX =
        p.x + ((state.worldTime * 48 + p.x * 0.5) % (p.width + 90)) - 45;
      const caustGrad = ctx.createLinearGradient(shimmerX - 28, 0, shimmerX + 28, 0);
      caustGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      caustGrad.addColorStop(0.5, "rgba(224, 250, 255, 0.45)");
      caustGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = caustGrad;
      ctx.fillRect(p.x, p.y - 2, p.width, 10);
      ctx.restore();
    }

    // Crisp outline
    ctx.strokeStyle = "rgba(7, 30, 48, 0.42)";
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, p.x, p.y, p.width, p.height, 8);
    ctx.stroke();
  }
}

/**
 * Layer 6: Thick tiled tank walls, rim caps, inlet pipe, drain grate, and glass shine.
 */
function drawTankWalls(ctx, config, state) {
  const { tank, colors } = config;
  const isFilling = Boolean(state?.isFilling);
  const isDraining = Boolean(state?.isDraining);

  // Water inlet pipe on top-left wall
  const pipeX = tank.x - 62;
  const pipeY = tank.y + 38;
  ctx.fillStyle = isFilling ? "#166534" : "#475569";
  drawRoundedRectPath(ctx, pipeX, pipeY, 78, 22, 5);
  ctx.fill();
  ctx.fillStyle = isFilling ? "#4ade80" : "#94a3b8";
  ctx.fillRect(pipeX + 4, pipeY + 4, 68, 6);
  ctx.fillStyle = isFilling ? "#14532d" : "#334155";
  drawRoundedRectPath(ctx, tank.x - 2, pipeY - 4, 18, 30, 4);
  ctx.fill();

  // Subtle FILL indicator pill above inlet pipe
  ctx.fillStyle = isFilling ? "#4ade80" : "rgba(205, 238, 255, 0.72)";
  ctx.font = '700 10px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FILL", pipeX + 30, pipeY - 11);

  // Solid side and bottom walls
  for (const wall of LEVEL_DATA.walls) {
    const grad = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.width, wall.y + wall.height);
    grad.addColorStop(0, colors.wallLight);
    grad.addColorStop(0.5, colors.wallBase);
    grad.addColorStop(1, colors.wallDark);
    ctx.fillStyle = grad;
    drawRoundedRectPath(ctx, wall.x, wall.y, wall.width, wall.height, 6);
    ctx.fill();

    // Subtle tile lines along walls
    ctx.strokeStyle = "rgba(186, 230, 253, 0.14)";
    ctx.lineWidth = 1.5;
    if (wall.id === "bottom") {
      for (let tx = wall.x + 64; tx < wall.x + wall.width; tx += 64) {
        ctx.beginPath();
        ctx.moveTo(tx, wall.y + 3);
        ctx.lineTo(tx, wall.y + wall.height - 3);
        ctx.stroke();
      }
    } else {
      for (let ty = wall.y + 54; ty < wall.y + wall.height; ty += 54) {
        ctx.beginPath();
        ctx.moveTo(wall.x + 3, ty);
        ctx.lineTo(wall.x + wall.width - 3, ty);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = colors.wallTrim;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, wall.x, wall.y, wall.width, wall.height, 6);
    ctx.stroke();
  }

  // Brass drain grate on right side of tank floor
  const drainX = tank.x + tank.width - 96;
  const drainY = tank.y + tank.height + 6;
  ctx.fillStyle = isDraining ? "#c2410c" : "#b45309";
  drawRoundedRectPath(ctx, drainX, drainY, 64, 14, 4);
  ctx.fill();
  ctx.fillStyle = isDraining ? "#fed7aa" : "#fbbf24";
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(drainX + 8 + i * 14, drainY + 3, 6, 8);
  }
  ctx.fillStyle = isDraining ? "#fb923c" : "rgba(254, 240, 138, 0.8)";
  ctx.font = '700 10px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("DRAIN", drainX + 32, drainY + 24);

  // Bright top rim caps on left & right walls
  ctx.fillStyle = colors.wallTrim;
  drawRoundedRectPath(ctx, tank.x - tank.wallThickness - 4, tank.y - 14, tank.wallThickness + 10, 12, 5);
  ctx.fill();
  drawRoundedRectPath(ctx, tank.x + tank.width - 6, tank.y - 14, tank.wallThickness + 10, 12, 5);
  ctx.fill();

  // Diagonal glass reflection streaks across the front of the tank
  ctx.save();
  ctx.beginPath();
  ctx.rect(tank.x, tank.y, tank.width, tank.height);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.moveTo(tank.x + 38, tank.y);
  ctx.lineTo(tank.x + 112, tank.y);
  ctx.lineTo(tank.x - 40, tank.y + tank.height);
  ctx.lineTo(tank.x - 114, tank.y + tank.height);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(tank.x + 136, tank.y);
  ctx.lineTo(tank.x + 162, tank.y);
  ctx.lineTo(tank.x + 10, tank.y + tank.height);
  ctx.lineTo(tank.x - 16, tank.y + tank.height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the complete colorful Water Tank environment (backdrop, water, decor, platforms, walls).
 */
export function drawTankEnvironment(ctx, state, config = GAME_CONFIG) {
  drawRoomBackdrop(ctx, config);
  drawTankBackdrop(ctx, config);

  // Decorative plants/corals behind water surface look rich through translucent water
  drawSeabed(ctx, config);
  drawSeaweed(ctx, state.worldTime);
  drawCorals(ctx, state.worldTime);

  const { tank } = config;
  const visualLevel = Number.isFinite(state.displayWaterLevel)
    ? state.displayWaterLevel
    : state.waterLevel;
  const surfaceY = tank.y + tank.height * (1 - visualLevel);
  const objects = Array.isArray(state.objects) ? state.objects : [];

  // Solid ledges sit behind translucent water so flooding visibly covers them
  drawPlatforms(ctx, state, config);

  // Grounded heavy stones & docked crates sit cleanly on top of seabed and ledges
  for (const obj of objects) {
    if (!obj.buoyant) {
      drawSprite(ctx, obj, surfaceY);
    }
  }

  // Animated water body + sunbeams + caustics + ambient fish + bubbles
  drawWaterBody(ctx, state, config);

  // Buoyant boxes, balls, and floating pontoon rafts ride visibly on the wave surface
  for (const obj of objects) {
    if (obj.buoyant) {
      drawSprite(ctx, obj, surfaceY);
    }
  }

  // Subtle expanding contact rings when sprites collide firmly
  if (Array.isArray(state.impactEffects) && state.impactEffects.length > 0) {
    for (const fx of state.impactEffects) {
      const t = Math.min(1, fx.life / fx.maxLife);
      const radius = 6 + t * (16 + fx.strength * 14);
      const alpha = (1 - t) * (0.45 + fx.strength * 0.4);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle =
        fx.kind === "object"
          ? `rgba(254, 240, 138, ${alpha})`
          : `rgba(224, 247, 255, ${alpha})`;
      ctx.lineWidth = 2.5 * (1 - t * 0.5);
      ctx.stroke();
    }
  }

  // Celebratory confetti burst on victory
  if (Array.isArray(state.victoryParticles) && state.victoryParticles.length > 0) {
    for (const p of state.victoryParticles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Enclosing tank walls, inlet/drain hardware, and glass reflections on top
  drawTankWalls(ctx, config, state);
}
