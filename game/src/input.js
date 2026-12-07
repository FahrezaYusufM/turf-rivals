// Keyboard and mouse state. `pressed` holds the keys that went down this frame, cleared by endFrame().

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, inside: false, lastMove: -10 };
    this.buttons = { left: false, right: false, leftPressed: false, rightPressed: false, leftReleased: false };
    this.clock = 0;
    const prevent = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
    window.addEventListener('keydown', (e) => {
      if (prevent.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => {
      this.down.clear();
      this.buttons.left = this.buttons.right = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousemove', (e) => this.moveMouse(canvas, e));
    canvas.addEventListener('mouseleave', () => (this.mouse.inside = false));
    canvas.addEventListener('mousedown', (e) => {
      this.moveMouse(canvas, e);
      if (e.button === 0) {
        this.buttons.left = true;
        this.buttons.leftPressed = true;
      }
      if (e.button === 2) {
        this.buttons.right = true;
        this.buttons.rightPressed = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        if (this.buttons.left) this.buttons.leftReleased = true;
        this.buttons.left = false;
      }
      if (e.button === 2) this.buttons.right = false;
    });
  }

  // Mouse position in the logical 1280x720 canvas space, whatever the window size.
  moveMouse(canvas, e) {
    const r = canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    this.mouse.y = ((e.clientY - r.top) / r.height) * 720;
    this.mouse.inside = true;
    this.mouse.lastMove = this.clock;
  }

  isDown(...codes) {
    return codes.some((c) => this.down.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  // True while the player has recently used the mouse, so aiming follows the pointer rather than the keys.
  get mouseAiming() {
    return this.mouse.inside && this.clock - this.mouse.lastMove < 4;
  }

  endFrame(dt) {
    this.clock += dt;
    this.pressed.clear();
    this.buttons.leftPressed = false;
    this.buttons.rightPressed = false;
    this.buttons.leftReleased = false;
  }
}
