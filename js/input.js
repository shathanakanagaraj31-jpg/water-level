/**
 * Tracks keyboard and pointer input for the game loop.
 * Ready to be wired to player actions in Phase 2.
 */
export class InputManager {
  constructor(targetElement, { onStart, onReset } = {}) {
    this.targetElement = targetElement;
    this.onStart = onStart;
    this.onReset = onReset;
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

    if (event.code === "Space") {
      event.preventDefault();
      if (this.onStart) this.onStart();
    } else if (event.code === "KeyR") {
      if (this.onReset) this.onReset();
    }
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _updatePointerCoords(event) {
    const rect = this.targetElement.getBoundingClientRect();
    this.pointer.x = event.clientX - rect.left;
    this.pointer.y = event.clientY - rect.top;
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
