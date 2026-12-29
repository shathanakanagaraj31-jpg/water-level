import { GAME_CONFIG } from "./config.js";
import { screenToLogical } from "./viewport.js";
import { getValveHit } from "./waterSystem.js";

/**
 * Tracks keyboard, pointer, and on-screen button controls mapped into logical canvas coordinates.
 */
export class InputManager {
  constructor(
    targetElement,
    {
      onStart,
      onReset,
      onMenu,
      onSelectLevel,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onMoveStart,
      config = GAME_CONFIG,
    } = {}
  ) {
    this.targetElement = targetElement;
    this.onStart = onStart;
    this.onReset = onReset;
    this.onMenu = onMenu;
    this.onSelectLevel = onSelectLevel;
    this.onPointerDown = onPointerDown;
    this.onPointerMove = onPointerMove;
    this.onPointerUp = onPointerUp;
    this.onMoveStart = onMoveStart;
    this.config = config;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, isDown: false };
    this.activeCanvasValve = null;
    this.virtualControls = { fill: false, drain: false };

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
    this._handlePointerDown = this._handlePointerDown.bind(this);
    this._handlePointerMove = this._handlePointerMove.bind(this);
    this._handlePointerUp = this._handlePointerUp.bind(this);
    this._handleBlur = this._handleBlur.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this._handleKeyDown);
    window.addEventListener("keyup", this._handleKeyUp);
    window.addEventListener("blur", this._handleBlur);

    if (this.targetElement) {
      this.targetElement.addEventListener("pointerdown", this._handlePointerDown);
      this.targetElement.addEventListener("pointermove", this._handlePointerMove);
      window.addEventListener("pointerup", this._handlePointerUp);
      window.addEventListener("pointercancel", this._handlePointerUp);
    }
  }

  detach() {
    window.removeEventListener("keydown", this._handleKeyDown);
    window.removeEventListener("keyup", this._handleKeyUp);
    window.removeEventListener("blur", this._handleBlur);

    if (this.targetElement) {
      this.targetElement.removeEventListener("pointerdown", this._handlePointerDown);
      this.targetElement.removeEventListener("pointermove", this._handlePointerMove);
      window.removeEventListener("pointerup", this._handlePointerUp);
      window.removeEventListener("pointercancel", this._handlePointerUp);
    }
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  setVirtualControl(action, active) {
    if (action === "fill" || action === "drain") {
      this.virtualControls[action] = Boolean(active);
    }
  }

  getWaterControls() {
    const fill =
      this.isKeyDown("ArrowUp") ||
      this.isKeyDown("KeyW") ||
      this.virtualControls.fill ||
      this.activeCanvasValve === "fill";
    const drain =
      this.isKeyDown("ArrowDown") ||
      this.isKeyDown("KeyS") ||
      this.virtualControls.drain ||
      this.activeCanvasValve === "drain";
    const precision = this.isKeyDown("ShiftLeft") || this.isKeyDown("ShiftRight");

    return { fill, drain, precision };
  }

  _handleBlur() {
    this.keys.clear();
    this.virtualControls.fill = false;
    this.virtualControls.drain = false;
    this.activeCanvasValve = null;
    this.pointer.isDown = false;
  }

  _handleKeyDown(event) {
    const wasDown = this.keys.has(event.code);
    this.keys.add(event.code);

    if (event.code === "ArrowUp" || event.code === "ArrowDown") {
      event.preventDefault();
    }

    if (
      !wasDown &&
      this.onMoveStart &&
      (event.code === "ArrowUp" ||
        event.code === "KeyW" ||
        event.code === "ArrowDown" ||
        event.code === "KeyS")
    ) {
      this.onMoveStart();
    }

    if (event.code === "Space" || event.code === "Enter") {
      const isButtonFocused = document.activeElement && document.activeElement.tagName === "BUTTON";
      if (isButtonFocused && event.code === "Enter") return;

      event.preventDefault();
      if (this.onStart) this.onStart();
    } else if (event.code === "KeyR") {
      if (this.onReset) this.onReset();
    } else if (event.code === "Escape") {
      if (this.onMenu) this.onMenu();
    } else if (this.onSelectLevel && /^Digit[1-9]$/.test(event.code)) {
      const levelId = Number(event.code.replace("Digit", ""));
      this.onSelectLevel(levelId);
    }
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _updatePointerCoords(event) {
    const rect = this.targetElement.getBoundingClientRect();
    const mapped = screenToLogical(
      event.clientX,
      event.clientY,
      rect,
      this.config.width,
      this.config.height
    );
    this.pointer.x = mapped.x;
    this.pointer.y = mapped.y;
  }

  _handlePointerDown(event) {
    this.pointer.isDown = true;
    this._updatePointerCoords(event);
    this.activeCanvasValve = getValveHit(this.pointer, this.config);
    if (this.activeCanvasValve && this.onMoveStart) {
      this.onMoveStart();
    }
    if (!this.activeCanvasValve && this.onPointerDown) {
      this.onPointerDown(this.pointer);
    }
  }

  _handlePointerMove(event) {
    this._updatePointerCoords(event);
    if (this.pointer.isDown && this.activeCanvasValve) {
      this.activeCanvasValve = getValveHit(this.pointer, this.config);
    } else if (this.onPointerMove) {
      this.onPointerMove(this.pointer);
    }
  }

  _handlePointerUp() {
    this.pointer.isDown = false;
    this.activeCanvasValve = null;
    if (this.onPointerUp) {
      this.onPointerUp(this.pointer);
    }
  }
}
