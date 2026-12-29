/**
 * Lightweight zero-dependency Web Audio API engine for Water Level.
 * Synthesizes button clicks, collision thuds, water splashes, victory chimes,
 * and a gentle ambient underwater music loop.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this._ensureContext();
    this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else {
      this.unlock();
    }
    return this.muted;
  }

  _playTone(freq, duration, type = "sine", gainValue = 0.08, endFreq = null) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playButton() {
    this._playTone(520, 0.08, "triangle", 0.06, 680);
  }

  playWaterStep(direction = 1) {
    if (direction > 0) {
      this._playTone(340, 0.14, "sine", 0.04, 540);
    } else {
      this._playTone(320, 0.14, "sine", 0.04, 190);
    }
  }

  playCollision(strength = 0.5) {
    const s = Math.min(1, Math.max(0.15, strength));
    this._playTone(110 + s * 70, 0.09, "triangle", 0.05 * s, 65);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.28, "triangle", 0.07), i * 110);
    });
  }

  startMusic() {
    if (this.muted || this.musicTimer || typeof window === "undefined") return;
    const chords = [220, 261.63, 293.66, 246.94];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const base = chords[this.musicStep % chords.length];
      this.musicStep += 1;
      this._playTone(base, 1.4, "sine", 0.016);
      this._playTone(base * 1.5, 1.2, "sine", 0.01);
    }, 1800);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
