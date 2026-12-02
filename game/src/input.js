// Keyboard and pointer input for Prism Panic.
// Held keys and the pointer give a steering target; one-shot presses (rotate, confirm,
// pause, mute) are queued as flags the world consumes once per frame.

export const PRESS = {
  rotateCw: 1,
  rotateCcw: 2,
  confirm: 4,
  pause: 8,
  mute: 16,
};

const KEYMAP = {
  ArrowUp: PRESS.rotateCw,
  KeyW: PRESS.rotateCw,
  Space: PRESS.rotateCw,
  ArrowDown: PRESS.rotateCcw,
  KeyS: PRESS.rotateCcw,
  Enter: PRESS.confirm,
  KeyP: PRESS.pause,
  Escape: PRESS.pause,
  KeyM: PRESS.mute,
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.pointerX = null; // in view coordinates, or null while the pointer is away
    this.presses = 0;
    this._down = (event) => this._key(event, true);
    this._up = (event) => this._key(event, false);
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    canvas.addEventListener('pointermove', (event) => {
      this.pointerX = this._toViewX(event);
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.pointerX = this._toViewX(event);
      this.presses |= PRESS.confirm;
    });
    canvas.addEventListener('pointerleave', () => {
      this.pointerX = null;
    });
  }

  _toViewX(event) {
    const rect = this.canvas.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * 960;
  }

  _key(event, down) {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') this.left = down;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') this.right = down;
    const flag = KEYMAP[event.code];
    if (flag !== undefined) {
      if (down && !event.repeat) this.presses |= flag;
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    }
  }

  /** -1, 0 or 1 from the held keys. */
  axis() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  /** The one-shot presses since the last call; clears the queue. */
  takePresses() {
    const presses = this.presses;
    this.presses = 0;
    return presses;
  }
}
