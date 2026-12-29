import { GAME_CONFIG } from "./config.js";

/**
 * Configures the HTML5 2D canvas with crisp HiDPI scaling.
 */
export function setupCanvas(canvas, config = GAME_CONFIG) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D canvas context.");
  }

  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  canvas.width = Math.round(config.width * dpr);
  canvas.height = Math.round(config.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return ctx;
}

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

function drawBackground(ctx, config) {
  const gradient = ctx.createLinearGradient(0, 0, 0, config.height);
  gradient.addColorStop(0, config.colors.skyTop);
  gradient.addColorStop(1, config.colors.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, config.width, config.height);
}

function drawTankInterior(ctx, state, config) {
  const { tank, colors, wave } = config;

  // Clip water and guides inside the rounded tank shape
  ctx.save();
  drawRoundedRectPath(ctx, tank.x, tank.y, tank.width, tank.height, tank.borderRadius);
  ctx.fillStyle = colors.tankBg;
  ctx.fill();
  ctx.clip();

  // Horizontal gauge lines (25%, 50%, 75%)
  ctx.strokeStyle = colors.gridLine;
  ctx.lineWidth = 1;
  ctx.font = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = colors.textMuted;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  for (const mark of [0.25, 0.5, 0.75]) {
    const y = tank.y + tank.height * (1 - mark);
    ctx.beginPath();
    ctx.moveTo(tank.x, y);
    ctx.lineTo(tank.x + tank.width, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(mark * 100)}%`, tank.x + 12, y - 10);
  }

  // Animated water body
  const waterSurfaceY = tank.y + tank.height * (1 - state.waterLevel);
  const waterGradient = ctx.createLinearGradient(0, waterSurfaceY, 0, tank.y + tank.height);
  waterGradient.addColorStop(0, colors.waterTop);
  waterGradient.addColorStop(0.28, colors.waterMid);
  waterGradient.addColorStop(1, colors.waterDeep);

  ctx.beginPath();
  ctx.moveTo(tank.x, tank.y + tank.height);
  for (let x = 0; x <= tank.width; x += 6) {
    const waveOffset =
      Math.sin(x * wave.frequency + state.waveTime) * wave.amplitude +
      Math.cos(x * wave.frequency * 0.55 - state.waveTime * 0.7) * (wave.amplitude * 0.45);
    ctx.lineTo(tank.x + x, waterSurfaceY + waveOffset);
  }
  ctx.lineTo(tank.x + tank.width, tank.y + tank.height);
  ctx.closePath();
  ctx.fillStyle = waterGradient;
  ctx.fill();

  // Crisp surface crest highlight
  ctx.beginPath();
  for (let x = 0; x <= tank.width; x += 6) {
    const waveOffset =
      Math.sin(x * wave.frequency + state.waveTime) * wave.amplitude +
      Math.cos(x * wave.frequency * 0.55 - state.waveTime * 0.7) * (wave.amplitude * 0.45);
    const px = tank.x + x;
    const py = waterSurfaceY + waveOffset;
    if (x === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = colors.waterHighlight;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Target level marker (used in upcoming gameplay phases)
  const targetY = tank.y + tank.height * (1 - state.targetWaterLevel);
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = colors.targetLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tank.x, targetY);
  ctx.lineTo(tank.x + tank.width, targetY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = colors.targetLine;
  ctx.textAlign = "right";
  ctx.fillText(
    `TARGET ${Math.round(state.targetWaterLevel * 100)}%`,
    tank.x + tank.width - 12,
    targetY - 12
  );

  ctx.restore();

  // Tank glass border
  drawRoundedRectPath(ctx, tank.x, tank.y, tank.width, tank.height, tank.borderRadius);
  ctx.strokeStyle = colors.tankBorder;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawOverlayText(ctx, state, config) {
  const { width, tank, colors } = config;

  // Top label above tank
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colors.textMuted;
  ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
  const topLabel =
    state.phase === "playing"
      ? `GAME RUNNING · ${state.elapsedTime.toFixed(1)}s`
      : "WATER LEVEL ARENA · READY";
  ctx.fillText(topLabel, width / 2, tank.y - 26);

  // Ready prompt badge centered in upper area of tank
  if (state.phase === "ready") {
    const centerX = width / 2;
    const centerY = tank.y + 115;

    ctx.fillStyle = "rgba(6, 24, 41, 0.72)";
    drawRoundedRectPath(ctx, centerX - 180, centerY - 38, 360, 76, 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = colors.textPrimary;
    ctx.font = '700 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Canvas Ready", centerX, centerY - 10);

    ctx.fillStyle = colors.textMuted;
    ctx.font = '500 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Press Space or click Start Game to initialize loop", centerX, centerY + 16);
  }
}

/**
 * Renders the current frame of the Water Level game.
 */
export function renderGame(ctx, state, config = GAME_CONFIG) {
  drawBackground(ctx, config);
  drawTankInterior(ctx, state, config);
  drawOverlayText(ctx, state, config);
}
