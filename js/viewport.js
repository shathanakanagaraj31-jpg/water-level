import { GAME_CONFIG } from "./config.js";

/**
 * Computes responsive contain-fit CSS dimensions, backing-store pixel size,
 * and logical-to-physical render scale factors for a 2D game canvas.
 */
export function computeViewportMetrics(
  containerWidth,
  containerHeight,
  logicalWidth = GAME_CONFIG.width,
  logicalHeight = GAME_CONFIG.height,
  rawDpr = 1,
  maxDpr = GAME_CONFIG.maxDpr
) {
  const safeContainerW = Math.max(1, Number.isFinite(containerWidth) ? containerWidth : logicalWidth);
  const safeContainerH = Math.max(1, Number.isFinite(containerHeight) ? containerHeight : logicalHeight);
  const safeLogicalW = Math.max(1, logicalWidth);
  const safeLogicalH = Math.max(1, logicalHeight);
  const dpr = Math.min(maxDpr, Math.max(1, Number.isFinite(rawDpr) ? rawDpr : 1));

  const scale = Math.min(safeContainerW / safeLogicalW, safeContainerH / safeLogicalH);
  const cssWidth = Math.max(1, Math.floor(safeLogicalW * scale));
  const cssHeight = Math.max(1, Math.floor(safeLogicalH * scale));

  const backingWidth = Math.max(1, Math.round(cssWidth * dpr));
  const backingHeight = Math.max(1, Math.round(cssHeight * dpr));

  return {
    logicalWidth: safeLogicalW,
    logicalHeight: safeLogicalH,
    cssWidth,
    cssHeight,
    backingWidth,
    backingHeight,
    scale: cssWidth / safeLogicalW,
    dpr,
    renderScaleX: backingWidth / safeLogicalW,
    renderScaleY: backingHeight / safeLogicalH,
  };
}

/**
 * Converts viewport pointer coordinates (clientX, clientY) into logical canvas coordinates.
 */
export function screenToLogical(
  clientX,
  clientY,
  rect,
  logicalWidth = GAME_CONFIG.width,
  logicalHeight = GAME_CONFIG.height
) {
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }

  const rawX = ((clientX - rect.left) / rect.width) * logicalWidth;
  const rawY = ((clientY - rect.top) / rect.height) * logicalHeight;

  return {
    x: Math.min(logicalWidth, Math.max(0, rawX)),
    y: Math.min(logicalHeight, Math.max(0, rawY)),
  };
}
