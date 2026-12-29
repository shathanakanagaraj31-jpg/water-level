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

  // Objective & hold-steady progress bar inside top-left of tank while playing
  if (state.phase === "playing") {
    const targetPct = Math.round(state.targetWaterLevel * 100);
    const holdRatio = Math.min(1, Math.max(0, (state.holdMatchTime || 0) / 1.25));
    const boxX = tank.x + 18;
    const boxY = tank.y + 14;
    const boxW = 286;
    const boxH = 38;

    ctx.fillStyle = "rgba(7, 29, 48, 0.72)";
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.strokeStyle = state.waterStatus === "matched" ? "rgba(74, 222, 128, 0.85)" : "rgba(125, 211, 252, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = state.waterStatus === "matched" ? "#86efac" : "#e0f7ff";
    ctx.font = '700 12px system-ui, -apple-system, "Segoe UI", sans-serif';
    const label =
      state.waterStatus === "matched"
        ? `HOLD STEADY · ${Math.round(holdRatio * 100)}%`
        : `GOAL: REACH ${targetPct}% & HOLD STEADY`;
    ctx.fillText(label, boxX + 12, boxY + 13);

    // Thin progress bar underneath
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(boxX + 12, boxY + 25, boxW - 24, 6);
    ctx.fillStyle = state.waterStatus === "matched" ? "#4ade80" : "#38bdf8";
    ctx.fillRect(boxX + 12, boxY + 25, (boxW - 24) * holdRatio, 6);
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
