import test from "node:test";
import assert from "node:assert/strict";
import { computeViewportMetrics, screenToLogical } from "../js/viewport.js";

test("computeViewportMetrics fits 16:9 canvas inside wide containers without stretching", () => {
  const m = computeViewportMetrics(1600, 720, 1280, 720, 1, 2);
  assert.equal(m.cssWidth, 1280);
  assert.equal(m.cssHeight, 720);
  assert.equal(m.backingWidth, 1280);
  assert.equal(m.backingHeight, 720);
  assert.equal(m.scale, 1);
});

test("computeViewportMetrics scales down cleanly for narrow portrait containers", () => {
  const m = computeViewportMetrics(360, 640, 1280, 720, 2, 2);
  assert.equal(m.cssWidth, 360);
  assert.equal(m.cssHeight, 202);
  assert.equal(m.backingWidth, 720);
  assert.equal(m.backingHeight, 404);
  assert.equal(m.dpr, 2);
});

test("computeViewportMetrics clamps DPR to maxDpr and handles tiny containers", () => {
  const hiDpr = computeViewportMetrics(640, 360, 1280, 720, 4, 2);
  assert.equal(hiDpr.dpr, 2);
  assert.equal(hiDpr.backingWidth, 1280);
  assert.equal(hiDpr.backingHeight, 720);

  const tiny = computeViewportMetrics(0, -10, 1280, 720, 0, 2);
  assert.equal(tiny.cssWidth, 1);
  assert.equal(tiny.cssHeight, 1);
  assert.equal(tiny.dpr, 1);
});

test("screenToLogical maps scaled viewport pointers into logical canvas space", () => {
  const rect = { left: 100, top: 50, width: 640, height: 360 };
  const center = screenToLogical(420, 230, rect, 1280, 720);
  assert.deepEqual(center, { x: 640, y: 360 });

  const clamped = screenToLogical(0, 9999, rect, 1280, 720);
  assert.deepEqual(clamped, { x: 0, y: 720 });
});
