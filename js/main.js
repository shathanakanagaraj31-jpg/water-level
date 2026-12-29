import { LEVEL_PRESETS } from "./level.js";
import { Game } from "./game.js";

/**
 * Binds a responsive hold button with pointer capture, quick-tap feedback,
 * and keyboard activation support.
 */
function bindHoldButton(button, onChange, onTap) {
  if (!button) return;

  let isHeld = false;
  let pointerId = null;

  const activate = (event) => {
    if (button.disabled) return;
    event.preventDefault();
    if (isHeld) return;
    isHeld = true;
    pointerId = event.pointerId;
    if (typeof button.setPointerCapture === "function" && pointerId !== undefined) {
      try {
        button.setPointerCapture(pointerId);
      } catch {
        // Ignore if pointer capture is unsupported for synthetic events
      }
    }
    if (onTap) onTap();
    onChange(true);
  };

  const deactivate = (event) => {
    if (!isHeld) return;
    if (pointerId !== null && event?.pointerId !== undefined && event.pointerId !== pointerId) {
      return;
    }
    isHeld = false;
    pointerId = null;
    onChange(false);
  };

  button.addEventListener("pointerdown", activate);
  button.addEventListener("pointerup", deactivate);
  button.addEventListener("pointercancel", deactivate);
  button.addEventListener("lostpointercapture", deactivate);
  window.addEventListener("blur", deactivate);
}

function buildLevelButtons(gridEl, onSelect) {
  if (!gridEl) return [];
  gridEl.innerHTML = "";

  return LEVEL_PRESETS.map((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "level-card";
    btn.dataset.levelId = String(preset.id);
    btn.dataset.difficulty = preset.difficulty;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", "false");
    btn.style.setProperty("--level-accent", preset.accent);

    btn.innerHTML = `
      <span class="level-card-top">
        <span class="level-num">Level ${preset.id}</span>
        <span class="level-diff">${preset.difficulty}</span>
      </span>
      <span class="level-name">${preset.name}</span>
      <span class="level-meta">${Math.round(preset.initialWaterLevel * 100)}% → ${Math.round(
      preset.targetWaterLevel * 100
    )}% target</span>
    `;

    btn.addEventListener("click", () => onSelect(preset.id));
    gridEl.appendChild(btn);
    return btn;
  });
}

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const stage = document.getElementById("canvas-stage");
  if (!canvas) {
    throw new Error("Canvas element #game-canvas not found.");
  }

  let game = null;
  const levelGrid = document.getElementById("level-grid");
  const levelButtons = buildLevelButtons(levelGrid, (levelId) => {
    if (game) game.selectLevel(levelId);
  });

  const fillBtn = document.getElementById("btn-fill");
  const drainBtn = document.getElementById("btn-drain");
  const waterSlider = document.getElementById("water-slider");

  const hud = {
    level: document.getElementById("hud-level"),
    levelSub: document.getElementById("hud-level-sub"),
    water: document.getElementById("hud-water"),
    waterSub: document.getElementById("hud-water-sub"),
    score: document.getElementById("hud-score"),
    moves: document.getElementById("hud-moves"),
    movesSub: document.getElementById("hud-moves-sub"),
    status: document.getElementById("hud-status"),
    canvasInfo: document.getElementById("hud-canvas-info"),
    menuOverlay: document.getElementById("start-menu"),
    pauseOverlay: document.getElementById("pause-overlay"),
    pauseBtn: document.getElementById("btn-pause"),
    resultOverlay: document.getElementById("result-overlay"),
    resultBadge: document.getElementById("result-badge"),
    resultStars: document.getElementById("result-stars"),
    resultTitle: document.getElementById("result-title"),
    resultSubtitle: document.getElementById("result-subtitle"),
    resultBreakdown: document.getElementById("result-breakdown"),
    resultScore: document.getElementById("result-score"),
    resultMoves: document.getElementById("result-moves"),
    resultWater: document.getElementById("result-water"),
    nextLevelBtn: document.getElementById("btn-next-level"),
    levelSummary: document.getElementById("selected-level-summary"),
    levelButtons,
    fillBtn,
    drainBtn,
    waterSlider,
    waterGaugeFill: document.getElementById("water-gauge-fill"),
    waterGaugeTarget: document.getElementById("water-gauge-target"),
  };

  game = new Game(canvas, hud, undefined, stage || canvas.parentElement);
  game.init();

  // Raise Water & Lower Water smooth hold + instant tap nudge controls
  bindHoldButton(
    fillBtn,
    (active) => game.setFillActive(active),
    () => game.adjustWaterLevel(0.015)
  );
  bindHoldButton(
    drainBtn,
    (active) => game.setDrainActive(active),
    () => game.adjustWaterLevel(-0.015)
  );

  if (waterSlider) {
    waterSlider.addEventListener("input", () => {
      game.setWaterLevel(Number(waterSlider.value) / 100);
    });
  }

  const playBtn = document.getElementById("btn-play");
  const startBtn = document.getElementById("btn-start");
  const menuBtn = document.getElementById("btn-menu");
  const muteBtn = document.getElementById("btn-mute");
  const resetBtn = document.getElementById("btn-reset");

  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      const muted = game.audio.toggleMute();
      muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    });
  }

  if (playBtn) {
    playBtn.addEventListener("click", () => game.start());
  }

  if (startBtn) {
    startBtn.addEventListener("click", () => game.start());
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", () => game.openMenu());
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => game.reset());
  }

  const nextLevelBtn = document.getElementById("btn-next-level");
  const replayBtn = document.getElementById("btn-replay");
  const resultMenuBtn = document.getElementById("btn-result-menu");

  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => game.nextLevel());
  }
  if (replayBtn) {
    replayBtn.addEventListener("click", () => game.replay());
  }
  const pauseBtn = document.getElementById("btn-pause");
  const resumeBtn = document.getElementById("btn-resume");
  const pauseRestartBtn = document.getElementById("btn-pause-restart");
  const pauseMenuBtn = document.getElementById("btn-pause-menu");

  if (pauseBtn) pauseBtn.addEventListener("click", () => game.togglePause());
  if (resumeBtn) resumeBtn.addEventListener("click", () => game.togglePause());
  if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", () => game.replay());
  if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", () => game.openMenu());

  window.addEventListener("keydown", (event) => {
    if (event.code === "KeyP") {
      game.togglePause();
    }
  });

  if (resultMenuBtn) {
    resultMenuBtn.addEventListener("click", () => game.openMenu());
  }

  // Expose instance for quick inspection during development
  window.__waterLevelGame = game;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
