import { GAME_CONFIG } from "./config.js";
import { computeViewportMetrics } from "./viewport.js";
import { drawTankEnvironment } from "./background.js";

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

function drawOverlayText(ctx, state, config, metrics) {
  const { width, height, tank, colors } = config;

  // Top label above tank
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colors.textMuted;
  ctx.font = '700 15px system-ui, -apple-system, "Segoe UI", sans-serif';
  const topLabel =
    state.phase === "playing"
      ? `CORAL TANK · RUNNING ${state.elapsedTime.toFixed(1)}s`
      : "CORAL TANK · READY";
  ctx.fillText(topLabel, width / 2, tank.y - 34);

  // Ready prompt badge positioned neatly above the center platforms
  if (state.phase === "ready") {
    const centerX = width / 2;
    const centerY = tank.y + 82;

    ctx.fillStyle = "rgba(8, 36, 56, 0.8)";
    drawRoundedRectPath(ctx, centerX - 225, centerY - 40, 450, 80, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = colors.textPrimary;
    ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Tank Environment Ready", centerX, centerY - 10);

    ctx.fillStyle = colors.textMuted;
    ctx.font = '500 14px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText("Press Space or click Start Game to begin", centerX, centerY + 18);
  }

  // Subtle corner coordinate-space readout below tank bottom wall
  if (metrics) {
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(205, 238, 255, 0.65)";
    ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `LOGICAL ${metrics.logicalWidth}×${metrics.logicalHeight} · VIEW ${metrics.cssWidth}×${metrics.cssHeight} @ ${metrics.dpr.toFixed(1)}x`,
      tank.x + tank.width + tank.wallThickness,
      height - 12
    );
  }
}

/**
 * Renders the current frame of the Water Level game.
 */
export function renderGame(ctx, state, config = GAME_CONFIG, metrics = null) {
  drawTankEnvironment(ctx, state, config);
  drawOverlayText(ctx, state, config, metrics);
}
