import { GAME_CONFIG } from "./config.js";
import { LEVEL_PRESETS, getLevelPlatforms, getLevelPreset } from "./level.js";
import { createInitialState } from "./state.js";
import { InputManager } from "./input.js";
import { renderGame, setupCanvas } from "./renderer.js";
import { nudgeWaterLevel, stepWaterSystem } from "./waterSystem.js";
import {
  disturbWaterSurface,
  spawnFlowParticles,
  stepWaterParticles,
  stepWaterSurface,
} from "./waterSimulation.js";
import { findObjectAtPoint, getHalfExtents, stepPhysics } from "./physics.js";
import { computeLiveScore, computeScoreBreakdown, getHudViewModel, spendMove } from "./hud.js";
import { AudioManager } from "./audio.js";

export class Game {
  constructor(canvas, hudElements = {}, config = GAME_CONFIG, container = canvas.parentElement) {
    this.canvas = canvas;
    this.container = container;
    this.hud = hudElements;
    this.config = config;
    this.selectedLevel = 1;
    this.unlockedLevel = this._loadUnlockedLevel();
    this.audio = new AudioManager();

    const { ctx, metrics } = setupCanvas(canvas, container, config);
    this.ctx = ctx;
    this.viewport = metrics;
    this.state = createInitialState(config, this.selectedLevel);
    this.draggedObject = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.lastDragX = 0;
    this.lastDragY = 0;
    this.input = new InputManager(canvas, {
      config,
      onStart: () => {
        if (this.state.phase === "ready") {
          this.start();
        }
      },
      onReset: () => this.reset(),
      onMenu: () => this.openMenu(),
      onSelectLevel: (levelId) => {
        if (this.state.phase === "ready" && LEVEL_PRESETS.some((l) => l.id === levelId)) {
          this.selectLevel(levelId);
        }
      },
      onPointerDown: (pointer) => this._handleDragStart(pointer),
      onPointerMove: (pointer) => this._handleDragMove(pointer),
      onPointerUp: () => this._handleDragEnd(),
      onMoveStart: () => this.consumeMove(),
    });

    this.rafId = null;
    this.resizeObserver = null;
    this.dprQuery = null;
    this.lastTimestamp = 0;
    this._lastHudWater = -1;
    this._lastHudFlow = "";
    this._lastHudScore = -1;
    this._lastHudMoves = -1;

    this._tick = this._tick.bind(this);
    this._handleResize = this._handleResize.bind(this);
    this._handleDprChange = this._handleDprChange.bind(this);
  }

  _loadUnlockedLevel() {
    try {
      const saved = Number(window.localStorage?.getItem("waterLevel.unlockedLevel"));
      if (Number.isFinite(saved) && saved >= 2) {
        return Math.min(LEVEL_PRESETS.length, Math.floor(saved));
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    return 2; // Levels 1 & 2 accessible; completing Level 2 unlocks Level 3
  }

  _saveUnlockedLevel() {
    try {
      window.localStorage?.setItem("waterLevel.unlockedLevel", String(this.unlockedLevel));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  isLevelUnlocked(levelId) {
    return Number(levelId) <= this.unlockedLevel;
  }

  unlockNextLevel() {
    if (this.state.level >= this.unlockedLevel && this.unlockedLevel < LEVEL_PRESETS.length) {
      this.unlockedLevel = Math.min(LEVEL_PRESETS.length, this.state.level + 1);
      this._saveUnlockedLevel();
      return true;
    }
    return false;
  }

  init() {
    this.input.attach();
    this._bindViewportObservers();
    this._handleResize();
    this.syncHud();
    this._startLoop();
  }

  _handleDragStart(pointer) {
    if (this.state.phase !== "playing") return;
    const hit = findObjectAtPoint(this.state.objects, pointer);
    if (!hit) return;

    this.draggedObject = hit;
    hit.isDragged = true;
    hit.vx = 0;
    hit.vy = 0;
    this.dragOffsetX = hit.x - pointer.x;
    this.dragOffsetY = hit.y - pointer.y;
    this.lastDragX = hit.x;
    this.lastDragY = hit.y;
  }

  _handleDragMove(pointer) {
    if (!this.draggedObject) return;
    const obj = this.draggedObject;
    const { halfW, halfH } = getHalfExtents(obj);
    const { tank } = this.config;

    this.lastDragX = obj.x;
    this.lastDragY = obj.y;

    obj.x = Math.min(tank.x + tank.width - halfW, Math.max(tank.x + halfW, pointer.x + this.dragOffsetX));
    obj.y = Math.min(tank.y + tank.height - halfH, Math.max(tank.y + halfH, pointer.y + this.dragOffsetY));
    obj.vx = Math.max(-420, Math.min(420, (obj.x - this.lastDragX) * 18));
    obj.vy = Math.max(-420, Math.min(420, (obj.y - this.lastDragY) * 18));
  }

  _handleDragEnd() {
    if (!this.draggedObject) return;
    this.draggedObject.isDragged = false;
    this.draggedObject = null;
  }

  selectLevel(levelId) {
    if (!this.isLevelUnlocked(levelId)) return;
    this._handleDragEnd();
    const preset = getLevelPreset(levelId);
    this.selectedLevel = preset.id;

    // Preview the selected level live on the tank behind the menu with smooth water transition
    const { worldTime, waveTime, displayWaterLevel, waterSurface, waterParticles } = this.state;
    const prevLevel = displayWaterLevel;
    this.state = createInitialState(this.config, preset.id);
    this.state.worldTime = worldTime;
    this.state.waveTime = waveTime;
    this.state.displayWaterLevel = Number.isFinite(prevLevel) ? prevLevel : this.state.waterLevel;
    if (waterSurface) this.state.waterSurface = waterSurface;
    if (Array.isArray(waterParticles)) this.state.waterParticles = waterParticles;
    disturbWaterSurface(
      this.state.waterSurface,
      0.5,
      (this.state.waterLevel - this.state.displayWaterLevel) * -280,
      5
    );

    this.syncHud();
    this.render();
  }

  start() {
    this.audio.unlock();
    this.audio.playButton();
    if (this.state.phase === "playing") return;
    this.state.phase = "playing";
    this.syncHud();
  }

  togglePause() {
    this.audio.playButton();
    if (this.state.phase === "playing") {
      this.state.phase = "paused";
      this.input.setVirtualControl("fill", false);
      this.input.setVirtualControl("drain", false);
      this.syncHud();
    } else if (this.state.phase === "paused") {
      this.state.phase = "playing";
      this.syncHud();
    }
  }

  openMenu() {
    this._handleDragEnd();
    const { worldTime, waveTime } = this.state;
    this.state = createInitialState(this.config, this.selectedLevel);
    this.state.worldTime = worldTime;
    this.state.waveTime = waveTime;
    this.input.setVirtualControl("fill", false);
    this.input.setVirtualControl("drain", false);
    this.syncHud();
    this.render();
  }

  nextLevel() {
    const nextId = Math.min(LEVEL_PRESETS.length, this.selectedLevel + 1);
    this.selectLevel(nextId);
    this.start();
  }

  replay() {
    this._handleDragEnd();
    const { worldTime, waveTime } = this.state;
    this.state = createInitialState(this.config, this.selectedLevel);
    this.state.worldTime = worldTime;
    this.state.waveTime = waveTime;
    this.state.phase = "playing";
    this.syncHud();
    this.render();
  }

  reset() {
    this._handleDragEnd();
    const wasPlaying = this.state.phase === "playing";
    const { worldTime, waveTime } = this.state;
    this.state = createInitialState(this.config, this.selectedLevel);
    this.state.worldTime = worldTime;
    this.state.waveTime = waveTime;
    if (wasPlaying) {
      this.state.phase = "playing";
    }
    this.syncHud();
    this.render();
  }

  consumeMove() {
    if (this.state.phase !== "playing") return false;
    const spent = spendMove(this.state);
    if (spent) {
      this.state.score = computeLiveScore(this.state);
      this.syncHud();
    }
    return spent;
  }

  setFillActive(active) {
    this.input.setVirtualControl("fill", active);
  }

  setDrainActive(active) {
    this.input.setVirtualControl("drain", active);
  }

  adjustWaterLevel(delta) {
    if (this.state.phase !== "playing") return;
    this.audio.unlock();
    this.audio.playWaterStep(delta);
    nudgeWaterLevel(this.state, delta, this.config);
    this.state.score = computeLiveScore(this.state);
    disturbWaterSurface(this.state.waterSurface, delta > 0 ? 0.08 : 0.92, delta > 0 ? 110 : -85, 3);
    this.syncWaterHud();
    this.render();
  }

  setWaterLevel(level, countMove = false) {
    if (this.state.phase !== "playing") return;
    if (countMove) {
      this.consumeMove();
    }
    const prev = this.state.waterLevel;
    const target = Math.min(1, Math.max(0, level));
    nudgeWaterLevel(this.state, target - prev, this.config);
    this.state.score = computeLiveScore(this.state);
    const delta = this.state.waterLevel - prev;
    if (Math.abs(delta) > 0.005) {
      disturbWaterSurface(this.state.waterSurface, delta > 0 ? 0.08 : 0.92, delta > 0 ? 85 : -65, 3);
    }
    this.syncWaterHud();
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
      this.state.phase === "playing"
        ? this.config.wave.speed * (1 + this.state.waveBoost * 0.9)
        : this.config.wave.speed * 0.55;
    this.state.waveTime += dt * waveSpeed;
    this.state.worldTime += dt;

    if (this.state.phase === "playing") {
      this.state.elapsedTime += dt;
      const controls = this.input.getWaterControls();
      stepWaterSystem(this.state, controls, dt, this.config);
      this.state.score = computeLiveScore(this.state);

      // Track target stability hold -> Win, or empty moves while unmatched -> Out of Moves
      if (this.state.waterStatus === "matched") {
        this.state.holdMatchTime = (this.state.holdMatchTime || 0) + dt;
        if (this.state.holdMatchTime >= 1.25 && !controls.fill && !controls.drain) {
          this.state.phase = "won";
          this.state.unlockedNext = this.unlockNextLevel();
          this._spawnVictoryBurst();
          this.audio.playVictory();
          this.input.setVirtualControl("fill", false);
          this.input.setVirtualControl("drain", false);
          this.syncHud();
        }
      } else {
        this.state.holdMatchTime = 0;
        if (
          this.state.movesRemaining <= 0 &&
          !controls.fill &&
          !controls.drain &&
          Math.abs(this.state.flowRate) < 0.002
        ) {
          this.state.phase = "out_of_moves";
          this.syncHud();
        }
      }

      // Update live HUD whenever displayed metrics change
      const displayWater = Math.round(this.state.waterLevel * 100);
      const flowKey = this._getFlowKey();
      if (
        displayWater !== this._lastHudWater ||
        flowKey !== this._lastHudFlow ||
        this.state.score !== this._lastHudScore ||
        this.state.movesRemaining !== this._lastHudMoves
      ) {
        this.syncWaterHud();
      }
    }

    // Smoothly ease rendered water level toward target level for fluid inertia
    const smoothing = this.config.water?.levelSmoothing || 11;
    const blend = Math.min(1, dt * smoothing);
    this.state.displayWaterLevel += (this.state.waterLevel - this.state.displayWaterLevel) * blend;
    if (Math.abs(this.state.waterLevel - this.state.displayWaterLevel) < 0.0005) {
      this.state.displayWaterLevel = this.state.waterLevel;
    }

    // Advance spring-column wave simulation & splash/bubble particle physics
    stepWaterSurface(this.state.waterSurface, dt, this.state.worldTime, {
      stiffness: this.config.wave.stiffness,
      damping: this.config.wave.damping,
      spread: this.config.wave.spread,
      inflowIntensity: this.state.inflowIntensity,
      outflowIntensity: this.state.outflowIntensity,
      waveBoost: this.state.waveBoost,
    });

    spawnFlowParticles(this.state.waterParticles, this.state, this.config);
    const surfaceY =
      this.config.tank.y + this.config.tank.height * (1 - this.state.displayWaterLevel);
    stepWaterParticles(this.state.waterParticles, dt, this.config, surfaceY);

    // Run gravity, Archimedes buoyancy, drag, splashes, and full collisions on all sprites
    const onImpact = (hit) => {
      this.audio.playCollision(Math.min(1, hit.impactSpeed / 260));
      if (this.state.impactEffects.length < 18) {
        this.state.impactEffects.push({
          x: hit.contactX,
          y: hit.contactY,
          kind: hit.kind,
          strength: Math.min(1, hit.impactSpeed / 260),
          life: 0,
          maxLife: 0.28,
        });
      }
    };
    stepPhysics(
      this.state.objects,
      this.state,
      dt,
      this.config,
      undefined,
      getLevelPlatforms(this.state.level, this.state.worldTime),
      onImpact
    );

    // Update fading collision impact rings
    const effects = this.state.impactEffects;
    let write = 0;
    for (let i = 0; i < effects.length; i++) {
      effects[i].life += dt;
      if (effects[i].life < effects[i].maxLife) {
        effects[write++] = effects[i];
      }
    }
    effects.length = write;

    // Update celebratory victory confetti particles
    if (Array.isArray(this.state.victoryParticles) && this.state.victoryParticles.length > 0) {
      const vp = this.state.victoryParticles;
      let vWrite = 0;
      for (let i = 0; i < vp.length; i++) {
        const p = vp[i];
        p.life += dt;
        if (p.life < p.maxLife) {
          p.vy += 260 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          vp[vWrite++] = p;
        }
      }
      vp.length = vWrite;
    }
  }

  render() {
    renderGame(this.ctx, this.state, this.config, this.viewport);
  }

  _getFlowKey() {
    if (this.state.isFilling) return "filling";
    if (this.state.isDraining) return "draining";
    if (this.state.waterStatus === "matched") return "matched";
    return "steady";
  }

  syncWaterHud() {
    const vm = getHudViewModel(this.state);
    const displayWater = Math.round(this.state.waterLevel * 100);
    const displayTarget = Math.round(this.state.targetWaterLevel * 100);
    const flowKey = this._getFlowKey();

    this._lastHudWater = displayWater;
    this._lastHudFlow = flowKey;
    this._lastHudScore = this.state.score;
    this._lastHudMoves = this.state.movesRemaining;

    if (this.hud.water) {
      this.hud.water.textContent = vm.waterText;
      this.hud.water.dataset.matched = String(vm.isMatched);
    }
    if (this.hud.waterSub) {
      this.hud.waterSub.textContent = vm.waterSubtext;
    }
    if (this.hud.score) {
      this.hud.score.textContent = vm.scoreText;
    }
    if (this.hud.moves) {
      this.hud.moves.textContent = vm.movesText;
      this.hud.moves.dataset.tone = vm.movesTone;
    }
    if (this.hud.movesSub) {
      this.hud.movesSub.textContent = vm.movesSubtext;
    }
    if (this.hud.status) {
      this.hud.status.textContent = vm.statusText;
      this.hud.status.dataset.status = vm.statusKey;
    }
    if (this.hud.fillBtn) {
      this.hud.fillBtn.classList.toggle("is-active", this.state.isFilling);
      this.hud.fillBtn.setAttribute("aria-pressed", String(this.state.isFilling));
    }
    if (this.hud.drainBtn) {
      this.hud.drainBtn.classList.toggle("is-active", this.state.isDraining);
      this.hud.drainBtn.setAttribute("aria-pressed", String(this.state.isDraining));
    }
    if (this.hud.waterSlider) {
      this.hud.waterSlider.value = String(displayWater);
    }
    if (this.hud.waterGaugeFill) {
      this.hud.waterGaugeFill.style.width = `${displayWater}%`;
      this.hud.waterGaugeFill.classList.toggle("is-matched", vm.isMatched);
    }
    if (this.hud.waterGaugeTarget) {
      this.hud.waterGaugeTarget.style.left = `${displayTarget}%`;
    }
  }

  syncHud() {
    const isPlaying = this.state.phase === "playing";
    const vm = getHudViewModel(this.state);

    if (this.hud.level) this.hud.level.textContent = vm.levelText;
    if (this.hud.levelSub) this.hud.levelSub.textContent = vm.levelName;
    if (this.hud.fillBtn) {
      this.hud.fillBtn.disabled = !isPlaying;
    }
    if (this.hud.drainBtn) {
      this.hud.drainBtn.disabled = !isPlaying;
    }
    if (this.hud.waterSlider) {
      this.hud.waterSlider.disabled = !isPlaying;
    }
    if (this.hud.canvasInfo && this.viewport) {
      const scalePercent = Math.round(this.viewport.scale * 100);
      this.hud.canvasInfo.textContent = `${this.viewport.logicalWidth}×${this.viewport.logicalHeight} · ${scalePercent}%`;
    }
    if (this.hud.menuOverlay) {
      this.hud.menuOverlay.classList.toggle("is-hidden", this.state.phase !== "ready");
    }
    if (this.hud.pauseOverlay) {
      this.hud.pauseOverlay.classList.toggle("is-hidden", this.state.phase !== "paused");
    }
    if (this.hud.pauseBtn) {
      this.hud.pauseBtn.disabled = this.state.phase !== "playing" && this.state.phase !== "paused";
      this.hud.pauseBtn.textContent = this.state.phase === "paused" ? "Resume" : "Pause";
    }
    if (this.hud.resultOverlay) {
      const isWon = this.state.phase === "won";
      const isLost = this.state.phase === "out_of_moves" || this.state.phase === "gameover";
      this.hud.resultOverlay.classList.toggle("is-hidden", !isWon && !isLost);
      if (isWon || isLost) {
        const isFinalWin = isWon && this.state.level >= 3;
        if (this.hud.resultBadge) {
          this.hud.resultBadge.textContent = isFinalWin
            ? "Game Complete!"
            : isWon
              ? "Level Complete"
              : "Try Again";
        }
        if (this.hud.resultTitle) {
          this.hud.resultTitle.textContent = isFinalWin
            ? "CHAMPION!"
            : isWon
              ? "WELL DONE!"
              : "OUT OF MOVES";
        }
        if (this.hud.resultSubtitle) {
          this.hud.resultSubtitle.textContent = isFinalWin
            ? "Congratulations! You conquered the Deep Trench and completed Water Level!"
            : isWon
              ? this.state.unlockedNext
                ? `Level ${this.state.level} cleared! Level ${this.state.level + 1} unlocked!`
                : `Level ${this.state.level} target reached and held steady.`
              : `Reach ${Math.round(this.state.targetWaterLevel * 100)}% before running out of moves.`;
        }
        if (this.hud.resultScore) this.hud.resultScore.textContent = String(this.state.score);
        if (this.hud.resultMoves) this.hud.resultMoves.textContent = String(this.state.movesRemaining);
        if (this.hud.resultWater) {
          this.hud.resultWater.textContent = `${Math.round(this.state.waterLevel * 100)}%`;
        }
        const breakdown = computeScoreBreakdown(this.state);
        if (this.hud.resultStars) {
          this.hud.resultStars.textContent = isWon
            ? "★".repeat(breakdown.stars) + "☆".repeat(3 - breakdown.stars)
            : "☆☆☆";
        }
        if (this.hud.resultBreakdown) {
          this.hud.resultBreakdown.textContent = isWon
            ? `Accuracy +${breakdown.accuracyPoints} · Moves +${breakdown.moveBonus} · Match +${breakdown.matchBonus} · Speed +${breakdown.timeBonus} (×${breakdown.levelMultiplier})`
            : `Try holding Shift for fine control when nearing ${Math.round(this.state.targetWaterLevel * 100)}%.`;
        }
        if (this.hud.nextLevelBtn) {
          const hasNext = isWon && this.selectedLevel < LEVEL_PRESETS.length;
          this.hud.nextLevelBtn.style.display = hasNext ? "" : "none";
        }
      }
    }
    if (this.hud.levelSummary) {
      const preset = getLevelPreset(this.selectedLevel);
      this.hud.levelSummary.textContent = `Level ${preset.id}: ${preset.name} · Start ${Math.round(
        preset.initialWaterLevel * 100
      )}% → Target ${Math.round(preset.targetWaterLevel * 100)}% · ${preset.maxMoves} moves`;
    }
    if (this.hud.levelButtons) {
      for (const btn of this.hud.levelButtons) {
        const id = Number(btn.dataset.levelId);
        const unlocked = this.isLevelUnlocked(id);
        const isSelected = id === this.selectedLevel;
        btn.disabled = !unlocked;
        btn.classList.toggle("is-locked", !unlocked);
        btn.classList.toggle("is-selected", isSelected);
        btn.setAttribute("aria-checked", String(isSelected));
        const diffEl = btn.querySelector(".level-diff");
        if (diffEl && btn.dataset.difficulty) {
          diffEl.textContent = unlocked ? btn.dataset.difficulty : "Locked";
        }
      }
    }

    this.syncWaterHud();
  }

  _spawnVictoryBurst() {
    const { tank } = this.config;
    const cx = tank.x + tank.width / 2;
    const cy = tank.y + tank.height * (1 - this.state.displayWaterLevel);
    const colors = ["#fbbf24", "#38bdf8", "#4ade80", "#f472b6", "#c084fc", "#ffffff"];
    this.state.victoryParticles = [];
    for (let i = 0; i < 60; i++) {
      const angle = (Math.PI * 2 * i) / 60 + (Math.random() - 0.5) * 0.2;
      const speed = 120 + Math.random() * 240;
      this.state.victoryParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 1.8 + Math.random() * 1.1,
      });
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
