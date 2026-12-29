import { GAME_CONFIG } from "./config.js";
import { createInitialState } from "./state.js";
import { InputManager } from "./input.js";
import { renderGame, setupCanvas } from "./renderer.js";

export class Game {
  constructor(canvas, hudElements = {}, config = GAME_CONFIG, container = canvas.parentElement) {
    this.canvas = canvas;
    this.container = container;
    this.hud = hudElements;
    this.config = config;

    const { ctx, metrics } = setupCanvas(canvas, container, config);
    this.ctx = ctx;
    this.viewport = metrics;
    this.state = createInitialState(config);
    this.input = new InputManager(canvas, {
      config,
      onStart: () => {
        if (this.state.phase === "ready") {
          this.start();
        }
      },
      onReset: () => this.reset(),
    });

    this.rafId = null;
    this.resizeObserver = null;
    this.dprQuery = null;
    this.lastTimestamp = 0;

    this._tick = this._tick.bind(this);
    this._handleResize = this._handleResize.bind(this);
    this._handleDprChange = this._handleDprChange.bind(this);
  }

  init() {
    this.input.attach();
    this._bindViewportObservers();
    this._handleResize();
    this.syncHud();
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
    window.removeEventListener("orientationchange", this._handleResize);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.dprQuery) {
      this.dprQuery.removeEventListener("change", this._handleDprChange);
      this.dprQuery = null;
    }
  }

  update(dt) {
    const waveSpeed =
      this.state.phase === "playing" ? this.config.wave.speed : this.config.wave.speed * 0.45;
    this.state.waveTime += dt * waveSpeed;
    this.state.worldTime += dt;

    if (this.state.phase === "playing") {
      this.state.elapsedTime += dt;
    }
  }

  render() {
    renderGame(this.ctx, this.state, this.config, this.viewport);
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
    if (this.hud.canvasInfo && this.viewport) {
      const scalePercent = Math.round(this.viewport.scale * 100);
      this.hud.canvasInfo.textContent = `${this.viewport.logicalWidth}×${this.viewport.logicalHeight} · ${scalePercent}%`;
    }
  }

  _bindViewportObservers() {
    window.addEventListener("resize", this._handleResize);
    window.addEventListener("orientationchange", this._handleResize);

    if (typeof ResizeObserver !== "undefined" && this.container) {
      this.resizeObserver = new ResizeObserver(this._handleResize);
      this.resizeObserver.observe(this.container);
    }

    this._watchDpr();
  }

  _watchDpr() {
    if (typeof window.matchMedia !== "function") return;
    if (this.dprQuery) {
      this.dprQuery.removeEventListener("change", this._handleDprChange);
    }
    this.dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    this.dprQuery.addEventListener("change", this._handleDprChange);
  }

  _handleDprChange() {
    this._watchDpr();
    this._handleResize();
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
    const { ctx, metrics } = setupCanvas(this.canvas, this.container, this.config);
    this.ctx = ctx;
    this.viewport = metrics;
    this.syncHud();
    this.render();
  }
}
