import { GAME_CONFIG } from "./config.js";
import { computeViewportMetrics } from "./viewport.js";

/**
 * Reads the inner content box size of a container element (excluding padding).
 */
function measureContainer(container, config) {
  if (!container) {
    return { width: config.width, height: config.height };
  }

  const style = window.getComputedStyle(container);
  const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);

  return {
    width: Math.max(1, container.clientWidth - padX),
    height: Math.max(1, container.clientHeight - padY),
  };
}

/**
 * Resizes and configures the HTML5 2D canvas to fit its container while preserving
 * the logical aspect ratio and sharp HiDPI rendering.
 */
export function setupCanvas(canvas, container = canvas.parentElement, config = GAME_CONFIG) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D canvas context.");
  }

  const { width: containerW, height: containerH } = measureContainer(container, config);
  const metrics = computeViewportMetrics(
    containerW,
    containerH,
    config.width,
    config.height,
    window.devicePixelRatio || 1,
    config.maxDpr
  );

  canvas.style.width = `${metrics.cssWidth}px`;
  canvas.style.height = `${metrics.cssHeight}px`;

  if (canvas.width !== metrics.backingWidth || canvas.height !== metrics.backingHeight) {
    canvas.width = metrics.backingWidth;
    canvas.height = metrics.backingHeight;
  }

  ctx.setTransform(metrics.renderScaleX, 0, 0, metrics.renderScaleY, 0, 0);
  ctx.imageSmoothingEnabled = true;

  return { ctx, metrics };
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
  ctx.lineWidth = 1.5;
  ctx.font = '600 15px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = colors.textMuted;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  for (const mark of [0.25, 0.5, 0.75]) {
    const y = tank.y + tank.height * (1 - mark);
    ctx.beginPath();
    ctx.moveTo(tank.x, y);
    ctx.lineTo(tank.x + tank.width, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(mark * 100)}%`, tank.x + 16, y - 14);
  }

  // Animated water body
  const waterSurfaceY = tank.y + tank.height * (1 - state.waterLevel);
  const waterGradient = ctx.createLinearGradient(0, waterSurfaceY, 0, tank.y + tank.height);
  waterGradient.addColorStop(0, colors.waterTop);
  waterGradient.addColorStop(0.28, colors.waterMid);
  waterGradient.addColorStop(1, colors.waterDeep);

  ctx.beginPath();
  ctx.moveTo(tank.x, tank.y + tank.height);
  for (let x = 0; x <= tank.width; x += 8) {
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
  for (let x = 0; x <= tank.width; x += 8) {
    const waveOffset =
      Math.sin(x * wave.frequency + state.waveTime) * wave.amplitude +
      Math.cos(x * wave.frequency * 0.55 - state.waveTime * 0.7) * (wave.amplitude * 0.45);
    const px = tank.x + x;
    const py = waterSurfaceY + waveOffset;
    if (x === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = colors.waterHighlight;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Target level marker (used in upcoming gameplay phases)
  const targetY = tank.y + tank.height * (1 - state.targetWaterLevel);
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = colors.targetLine;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(tank.x, targetY);
  ctx.lineTo(tank.x + tank.width, targetY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = colors.targetLine;
  ctx.textAlign = "right";
  ctx.fillText(
    `TARGET ${Math.round(state.targetWaterLevel * 100)}%`,
    tank.x + tank.width - 16,
    targetY - 16
  );

  ctx.restore();

  // Tank glass border
  drawRoundedRectPath(ctx, tank.x, tank.y, tank.width, tank.height, tank.borderRadius);
  ctx.strokeStyle = colors.tankBorder;
  ctx.lineWidth = 3.5;
  ctx.stroke();
}

function drawOverlayText(ctx, state, config, metrics) {
  const { width, height, tank, colors } = config;

  // Top label above tank
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colors.textMuted;
  ctx.font = '600 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  const topLabel =
    state.phase === "playing"
      ? `GAME RUNNING · ${state.elapsedTime.toFixed(1)}s`
      : "WATER LEVEL ARENA · READY";
  ctx.fillText(topLabel, width / 2, tank.y - 36);

  // Ready prompt badge centered in upper area of tank
  if (state.phase === "ready") {
    const centerX = width / 2;
    const centerY = tank.y + 130;

    ctx.fillStyle = "rgba(6, 24, 41, 0.74)";
    drawRoundedRectPath(ctx, centerX - 240, centerY - 50, 480, 100, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = colors.textPrimary;
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Canvas Ready", centerX, centerY - 12);

    ctx.fillStyle = colors.textMuted;
    ctx.font = '500 16px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Press Space or click Start Game to begin", centerX, centerY + 22);
  }

  // Subtle corner coordinate-space readout below tank
  if (metrics) {
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(147, 180, 208, 0.7)";
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `LOGICAL ${metrics.logicalWidth}×${metrics.logicalHeight} · VIEW ${metrics.cssWidth}×${metrics.cssHeight} @ ${metrics.dpr.toFixed(1)}x`,
      tank.x + tank.width,
      height - 44
    );
  }
}

/**
 * Renders the current frame of the Water Level game.
 */
export function renderGame(ctx, state, config = GAME_CONFIG, metrics = null) {
  drawBackground(ctx, config);
  drawTankInterior(ctx, state, config);
  drawOverlayText(ctx, state, config, metrics);
}
