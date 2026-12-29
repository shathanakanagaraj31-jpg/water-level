import { Game } from "./game.js";

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Canvas element #game-canvas not found.");
  }

  const hud = {
    level: document.getElementById("hud-level"),
    water: document.getElementById("hud-water"),
    score: document.getElementById("hud-score"),
    status: document.getElementById("hud-status"),
  };

  const game = new Game(canvas, hud);
  game.init();

  const startBtn = document.getElementById("btn-start");
  const resetBtn = document.getElementById("btn-reset");

  if (startBtn) {
    startBtn.addEventListener("click", () => game.start());
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => game.reset());
  }

  // Expose instance for quick inspection during development
  window.__waterLevelGame = game;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
