/**
 * Consumes one remaining move when an active play action begins.
 * Never drops below 0.
 */
export function spendMove(state) {
  if (!state || state.phase !== "playing") return false;
  if (state.movesRemaining <= 0) return false;
  state.movesRemaining -= 1;
  return true;
}

/**
 * Computes a detailed score breakdown and 1-3 star rating for the victory screen,
 * factoring in completed objective, remaining moves, and time-based performance.
 */
export function computeScoreBreakdown(state) {
  if (!state) {
    return {
      accuracyPoints: 0,
      moveBonus: 0,
      matchBonus: 0,
      timeBonus: 0,
      levelMultiplier: 1,
      total: 0,
      stars: 1,
    };
  }
  const accuracy = Math.max(0, 1 - Math.abs(state.waterLevel - state.targetWaterLevel) / 0.5);
  const accuracyPoints = Math.round(accuracy * 100) * 5;
  const moveBonus = Math.max(0, state.movesRemaining || 0) * 100;
  const levelMultiplier = state.level || 1;
  const matchBonus = state.waterStatus === "matched" ? 500 : 0;
  const elapsed = Math.max(0, state.elapsedTime || 0);
  const timeBonus = matchBonus > 0 ? Math.max(0, Math.round((45 - elapsed) * 10)) : 0;
  const total = (accuracyPoints + moveBonus + matchBonus + timeBonus) * levelMultiplier;

  const moveRatio = state.maxMoves > 0 ? (state.movesRemaining || 0) / state.maxMoves : 0;
  let stars = 1;
  if (state.waterStatus === "matched") {
    if (moveRatio >= 0.4) stars = 3;
    else if (moveRatio >= 0.2) stars = 2;
  }

  return { accuracyPoints, moveBonus, matchBonus, timeBonus, levelMultiplier, total, stars };
}

/**
 * Computes score based on target match accuracy, remaining moves, and level multiplier.
 */
export function computeLiveScore(state) {
  return computeScoreBreakdown(state).total;
}

/**
 * Builds the display view-model for all HUD readouts.
 */
export function getHudViewModel(state) {
  const waterPercent = Math.round((state.waterLevel ?? 0) * 100);
  const targetPercent = Math.round((state.targetWaterLevel ?? 0) * 100);
  const moves = Math.max(0, state.movesRemaining ?? 0);
  const maxMoves = Math.max(1, state.maxMoves ?? 10);

  let statusText = "Menu";
  let statusKey = "menu";

  if (state.phase === "ready") {
    statusText = "Menu";
    statusKey = "menu";
  } else if (state.phase === "won") {
    statusText = "Won!";
    statusKey = "won";
  } else if (state.phase === "out_of_moves" || state.phase === "gameover") {
    statusText = "Out of Moves";
    statusKey = "lost";
  } else if (state.phase === "paused") {
    statusText = "Paused";
    statusKey = "paused";
  } else if (state.waterStatus === "matched") {
    statusText = "Matched ✓";
    statusKey = "matched";
  } else if (state.isFilling) {
    statusText = "Raising ▲";
    statusKey = "filling";
  } else if (state.isDraining) {
    statusText = "Lowering ▼";
    statusKey = "draining";
  } else {
    statusText = "Playing";
    statusKey = "playing";
  }

  let movesTone = "normal";
  if (moves <= 1) movesTone = "critical";
  else if (moves <= 3) movesTone = "low";

  return {
    levelText: `${state.level || 1}`,
    levelName: state.levelName || "Coral Bay",
    waterText: `${waterPercent}%`,
    waterSubtext: `Target ${targetPercent}%`,
    scoreText: String(state.score ?? 0),
    movesText: `${moves}`,
    movesSubtext: `/ ${maxMoves}`,
    movesTone,
    statusText,
    statusKey,
    isMatched: state.waterStatus === "matched",
  };
}
