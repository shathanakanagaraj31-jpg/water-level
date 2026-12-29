import { GAME_CONFIG } from "./config.js";
import { createInitialState } from "./state.js";
import { InputManager } from "./input.js";
import { renderGame, setupCanvas } from "./renderer.js";

export class Game {
  constructor(canvas, hudElements = {}, config = GAME_CONFIG) {
    this.canvas = canvas;
    this.hud = hudElements;
    this.config = config;
    this.ctx = setupCanvas(canvas, config);
    this.state = createInitialState(config);
    this.input = new InputManager(canvas, {
      onStart: () => {
        if (this.state.phase === "ready") {
          this.start();
        }
      },
      onReset: () => this.reset(),
    });

    this.rafId = null;
    this.lastTimestamp = 0;
    this._tick = this._tick.bind(this);
    this._handleResize = this._handleResize.bind(this);
  }

  init() {
    this.input.attach();
    window.addEventListener("resize", this._handleResize);
    this.syncHud();
    this.render();
    this._startLoop();
  }

  start() {
    if (this.state.phase === "playing") return;
    this.state.phase = "playing";
    this.syncHud();
  }

  reset() {
    this.state = createInitialState(this.config);
    this.syncHud();
    this.render();
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.detach();
    window.removeEventListener("resize", this._handleResize);
  }

  update(dt) {
    const waveSpeed =
      this.state.phase === "playing" ? this.config.wave.speed : this.config.wave.speed * 0.45;
    this.state.waveTime += dt * waveSpeed;

    if (this.state.phase === "playing") {
      this.state.elapsedTime += dt;
    }
  }

  render() {
    renderGame(this.ctx, this.state, this.config);
  }

  syncHud() {
    const statusLabels = {
      ready: "Ready",
      playing: "Playing",
      paused: "Paused",
      gameover: "Game Over",
    };

    if (this.hud.level) this.hud.level.textContent = String(this.state.level);
    if (this.hud.water) {
      this.hud.water.textContent = `${Math.round(this.state.waterLevel * 100)}%`;
    }
    if (this.hud.score) this.hud.score.textContent = String(this.state.score);
    if (this.hud.status) {
      this.hud.status.textContent = statusLabels[this.state.phase] || this.state.phase;
    }
  }

  _startLoop() {
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  _tick(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), this.config.maxDeltaTime);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this._tick);
  }

  _handleResize() {
    this.ctx = setupCanvas(this.canvas, this.config);
    this.render();
  }
}
