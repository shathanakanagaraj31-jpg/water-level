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

function drawOverlayText(ctx, state, config, metrics) {
  const { width, height, tank, colors } = config;

  // Top label above tank
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colors.textMuted;
  ctx.font = '700 15px system-ui, -apple-system, "Segoe UI", sans-serif';
  const levelLabel = `LEVEL ${state.level}: ${(state.levelName || "Coral Bay").toUpperCase()}`;
  const topLabel =
    state.phase === "playing"
      ? `${levelLabel} · ${state.elapsedTime.toFixed(1)}s`
      : levelLabel;
  ctx.fillText(topLabel, width / 2, tank.y - 34);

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
