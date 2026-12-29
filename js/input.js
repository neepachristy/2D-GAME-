/**
 * Keyboard input handler for compass rotation and inclinometer tilt.
 */
export class InputController {
  constructor() {
    this.keys = new Set();
    this.onAction = null;

    this._handleKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'Space' && typeof this.onAction === 'function') {
        this.onAction();
      }
    };

    this._handleKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
  }

  getHeadingInput() {
    let dir = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dir -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dir += 1;
    return dir;
  }

  getTiltInput() {
    let dir = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dir += 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dir -= 1;
    return dir;
  }

  destroy() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
  }
}
