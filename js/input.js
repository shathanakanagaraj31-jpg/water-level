import { GAME_CONFIG } from "./config.js";
import { screenToLogical } from "./viewport.js";

/**
 * Tracks keyboard and pointer input mapped into logical canvas coordinates.
 * Ready to be wired to player actions in upcoming gameplay phases.
 */
export class InputManager {
  constructor(targetElement, { onStart, onReset, onMenu, onSelectLevel, config = GAME_CONFIG } = {}) {
    this.targetElement = targetElement;
    this.onStart = onStart;
    this.onReset = onReset;
    this.onMenu = onMenu;
    this.onSelectLevel = onSelectLevel;
    this.config = config;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, isDown: false };

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
    this._handlePointerDown = this._handlePointerDown.bind(this);
    this._handlePointerMove = this._handlePointerMove.bind(this);
    this._handlePointerUp = this._handlePointerUp.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this._handleKeyDown);
    window.addEventListener("keyup", this._handleKeyUp);

    if (this.targetElement) {
      this.targetElement.addEventListener("pointerdown", this._handlePointerDown);
      this.targetElement.addEventListener("pointermove", this._handlePointerMove);
      window.addEventListener("pointerup", this._handlePointerUp);
    }
  }

  detach() {
    window.removeEventListener("keydown", this._handleKeyDown);
    window.removeEventListener("keyup", this._handleKeyUp);

    if (this.targetElement) {
      this.targetElement.removeEventListener("pointerdown", this._handlePointerDown);
      this.targetElement.removeEventListener("pointermove", this._handlePointerMove);
      window.removeEventListener("pointerup", this._handlePointerUp);
    }
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  _handleKeyDown(event) {
    this.keys.add(event.code);

    if (event.code === "Space" || event.code === "Enter") {
      // Avoid hijacking Enter/Space when a focused button handles its own click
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
  }

  _handlePointerMove(event) {
    this._updatePointerCoords(event);
  }

  _handlePointerUp() {
    this.pointer.isDown = false;
  }
}
