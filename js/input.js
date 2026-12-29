/**
 * Keyboard input handler:
 * - W / S: Movement (heading rotation)
 * - Arrow Keys or A / D: Inclination (plumb-bob angle)
 * - Q / E: Lane selection (PORT / CENTER / STARBOARD)
 * - C: Path switching (DIRECT / ALT)
 * - F: Toggle Friction (HIGH / LOW)
 * - Space: Primary overlay action
 */
export class InputController {
  constructor() {
    this.keys = new Set();
    this.onAction = null;
    this.onLaneChange = null;
    this.onPathToggle = null;
    this.onFrictionToggle = null;

    this._handleKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      const isRepeat = e.repeat;
      this.keys.add(e.code);

      if (isRepeat) return;

      if (e.code === 'Space' && typeof this.onAction === 'function') {
        this.onAction();
      } else if (e.code === 'KeyQ' && typeof this.onLaneChange === 'function') {
        this.onLaneChange(-1);
      } else if (e.code === 'KeyE' && typeof this.onLaneChange === 'function') {
        this.onLaneChange(1);
      } else if (e.code === 'KeyC' && typeof this.onPathToggle === 'function') {
        this.onPathToggle();
      } else if (e.code === 'KeyF' && typeof this.onFrictionToggle === 'function') {
        this.onFrictionToggle();
      }
    };

    this._handleKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
  }

  /** W / S movement (adjusts azimuth heading) */
  getHeadingInput() {
    let dir = 0;
    if (this.keys.has('KeyS')) dir -= 1;
    if (this.keys.has('KeyW')) dir += 1;
    return dir;
  }

  /** Arrow Keys or A / D inclination */
  getTiltInput() {
    let dir = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.keys.has('ArrowDown')) dir -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.keys.has('ArrowUp')) dir += 1;
    return dir;
  }

  destroy() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
  }
}
