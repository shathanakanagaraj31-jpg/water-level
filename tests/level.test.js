import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import {
  LEVEL_DATA,
  LEVEL_PRESETS,
  TANK_PLATFORMS,
  TANK_WALLS,
  UNDERWATER_DECORATIONS,
  getLevelPreset,
} from "../js/level.js";

test("all platforms sit strictly inside the tank inner bounds", () => {
  const { x, y, right, bottom } = LEVEL_DATA.bounds;

  for (const p of TANK_PLATFORMS) {
    assert.ok(p.x > x, `platform ${p.id} overlaps left wall`);
    assert.ok(p.x + p.width < right, `platform ${p.id} overlaps right wall`);
    assert.ok(p.y > y, `platform ${p.id} exceeds top of tank`);
    assert.ok(p.y + p.height < bottom, `platform ${p.id} overlaps bottom floor`);
  }
});

test("tank walls enclose left, right, and bottom of logical tank area", () => {
  const ids = new Set(TANK_WALLS.map((w) => w.id));
  assert.deepEqual([...ids].sort(), ["bottom", "left", "right"]);

  for (const w of TANK_WALLS) {
    assert.ok(w.x >= 0, `wall ${w.id} extends past left canvas edge`);
    assert.ok(w.x + w.width <= GAME_CONFIG.width, `wall ${w.id} extends past right canvas edge`);
    assert.ok(w.y + w.height <= GAME_CONFIG.height, `wall ${w.id} extends past bottom canvas edge`);
  }
});

test("decorations are anchored inside the horizontal tank span", () => {
  const { x, right } = LEVEL_DATA.bounds;

  for (const s of UNDERWATER_DECORATIONS.seaweed) {
    assert.ok(s.x >= x && s.x <= right, "seaweed out of horizontal bounds");
  }
  for (const c of UNDERWATER_DECORATIONS.corals) {
    assert.ok(c.x >= x && c.x <= right, "coral out of horizontal bounds");
  }
  for (const b of UNDERWATER_DECORATIONS.bubbles) {
    assert.ok(b.x >= x && b.x <= right, "bubble out of horizontal bounds");
  }
});

test("level presets are unique and have valid water targets", () => {
  assert.ok(LEVEL_PRESETS.length >= 3);
  const ids = new Set();
  for (const preset of LEVEL_PRESETS) {
    assert.ok(!ids.has(preset.id), `duplicate preset id ${preset.id}`);
    ids.add(preset.id);
    assert.ok(preset.initialWaterLevel >= 0 && preset.initialWaterLevel < 1);
    assert.ok(preset.targetWaterLevel > preset.initialWaterLevel && preset.targetWaterLevel <= 1);
  }
  assert.equal(getLevelPreset(999).id, LEVEL_PRESETS[0].id);
});
