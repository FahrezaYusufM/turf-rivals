// The ball: ground roll with drag, a height z with gravity and bounces, the posts and the net, and carrying
// (the ball stuck a step in front of a dribbler). Out-of-play and goals are judged by rules.js.

import { PHYSICS, PITCH } from './config.js';
import { clamp } from './vec.js';

export class Ball {
  constructor() {
    this.x = PITCH.w / 2;
    this.y = PITCH.cy;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.owner = null; // the player carrying it, if any
    this.lastTouch = null; // the last player to touch it
    this.spin = 0;
    this.netHit = 0; // seconds since the net last rippled
    this.netX = 0;
    this.netY = 0;
    this.trail = [];
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = this.vy = this.vz = 0;
    this.owner = null;
    this.trail.length = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // Send the ball off with a velocity; the kicker keeps the credit for the touch.
  launch(player, vx, vy, vz) {
    this.owner = null;
    this.lastTouch = player;
    this.vx = vx;
    this.vy = vy;
    this.vz = vz;
  }

  step(dt) {
    this.netHit += dt;
    if (this.owner) {
      const o = this.owner;
      const reach = PHYSICS.playerRadius + PHYSICS.ballRadius + 1;
      const tx = o.x + Math.cos(o.face) * reach;
      const ty = o.y + Math.sin(o.face) * reach;
      const k = 1 - Math.exp(-26 * dt);
      this.x += (tx - this.x) * k;
      this.y += (ty - this.y) * k;
      this.vx = o.vx;
      this.vy = o.vy;
      this.z = 0;
      this.vz = 0;
      this.spin += o.speed * dt * 0.08;
      this.lastTouch = o;
      return;
    }
    const grounded = this.z <= 0.01 && this.vz === 0;
    const drag = grounded ? PHYSICS.rollDrag : PHYSICS.airDrag;
    const f = Math.exp(-drag * dt);
    this.vx *= f;
    this.vy *= f;
    if (grounded && this.speed < 6) this.vx = this.vy = 0;
    if (!grounded || this.vz !== 0) {
      this.vz -= PHYSICS.gravity * dt;
      this.z += this.vz * dt;
      if (this.z < 0) {
        this.z = 0;
        if (Math.abs(this.vz) > 55) {
          this.vz = -this.vz * PHYSICS.bounce;
          this.vx *= 0.9;
          this.vy *= 0.9;
        } else this.vz = 0;
      }
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.spin += this.speed * dt * 0.06;
    this.collideWithGoalFrame();
  }

  // Posts, the back and sides of the net. The ball is "in the goal" once it is past the line between the posts.
  collideWithGoalFrame() {
    const top = PITCH.cy - PITCH.goalHalf;
    const bot = PITCH.cy + PITCH.goalHalf;
    for (const side of [-1, 1]) {
      const lineX = side < 0 ? 0 : PITCH.w;
      const inside = (this.x - lineX) * side > 0; // beyond the goal line
      if (!inside) {
        // posts as small circles
        for (const py of [top, bot]) {
          const dx = this.x - lineX;
          const dy = this.y - py;
          const d = Math.hypot(dx, dy);
          const r = PHYSICS.ballRadius + 3.5;
          if (d < r && this.z < PITCH.barHeight) {
            const nx = dx / d;
            const ny = dy / d;
            const dot = this.vx * nx + this.vy * ny;
            if (dot < 0) {
              this.vx -= 1.7 * dot * nx;
              this.vy -= 1.7 * dot * ny;
              this.x = lineX + nx * r;
              this.y = py + ny * r;
              this.hitPost = true;
            }
          }
        }
        continue;
      }
      if (this.y > top && this.y < bot && this.z < PITCH.barHeight) {
        const depth = (this.x - lineX) * side;
        if (depth > PITCH.goalDepth - PHYSICS.ballRadius) {
          this.x = lineX + side * (PITCH.goalDepth - PHYSICS.ballRadius);
          if (this.vx * side > 0) this.vx *= -0.18;
          this.netHit = 0;
          this.netX = this.x;
          this.netY = this.y;
        }
        if (this.y < top + 4 || this.y > bot - 4) {
          this.y = clamp(this.y, top + 4, bot - 4);
          this.vy *= -0.2;
        }
      }
    }
  }
}
