import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import { createInitialState } from "../js/state.js";
import { computeLiveScore, computeScoreBreakdown, getHudViewModel, spendMove } from "../js/hud.js";

test("spendMove decrements remaining moves only while playing and clamps at 0", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  const startMoves = state.movesRemaining;

  assert.equal(spendMove(state), false, "does not spend moves while in menu");
  assert.equal(state.movesRemaining, startMoves);

  state.phase = "playing";
  assert.equal(spendMove(state), true);
  assert.equal(state.movesRemaining, startMoves - 1);

  state.movesRemaining = 0;
  assert.equal(spendMove(state), false);
  assert.equal(state.movesRemaining, 0);
});

test("computeLiveScore rewards accuracy, remaining moves, and target match", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  state.phase = "playing";

  const farScore = computeLiveScore(state);
  state.waterLevel = state.targetWaterLevel;
  state.waterStatus = "matched";
  const matchedScore = computeLiveScore(state);

  assert.ok(matchedScore > farScore, "matching target yields higher score");
});

test("getHudViewModel formats level, water, score, moves, and status tones", () => {
  const state = createInitialState(GAME_CONFIG, 2);
  let vm = getHudViewModel(state);
  assert.equal(vm.levelText, "2");
  assert.equal(vm.statusKey, "menu");
  assert.equal(vm.movesText, String(state.maxMoves));

  state.phase = "playing";
  state.movesRemaining = 2;
  state.waterStatus = "matched";
  vm = getHudViewModel(state);
  assert.equal(vm.statusText, "Matched ✓");
  assert.equal(vm.movesTone, "low");

  state.phase = "out_of_moves";
  state.movesRemaining = 0;
  vm = getHudViewModel(state);
  assert.equal(vm.statusText, "Out of Moves");
  assert.equal(vm.movesTone, "critical");

  state.phase = "won";
  vm = getHudViewModel(state);
  assert.equal(vm.statusText, "Won!");
});

test("computeScoreBreakdown returns detailed points and 1-3 star rating", () => {
  const state = createInitialState(GAME_CONFIG, 1);
  state.phase = "won";
  state.waterLevel = state.targetWaterLevel;
  state.waterStatus = "matched";
  state.movesRemaining = state.maxMoves;

  const b = computeScoreBreakdown(state);
  assert.equal(b.matchBonus, 500);
  assert.equal(b.accuracyPoints, 500);
  assert.equal(b.moveBonus, state.maxMoves * 100);
  assert.equal(b.stars, 3);
  assert.equal(b.total, (b.accuracyPoints + b.moveBonus + b.matchBonus + b.timeBonus) * b.levelMultiplier);
});
