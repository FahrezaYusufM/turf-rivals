// Short-lived visual effects: dust puffs at kicks, grass flecks on tackles, the ball's speed trail and camera shake.

import { makeRandom } from './vec.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.shake = 0;
    this.rand = makeRandom(5);
    this.banner = null; // a transient caption such as "WHAT A SAVE"
  }

  puff(x, y, count, color, speed = 60) {
    for (let i = 0; i < count; i++) {
      const a = this.rand() * Math.PI * 2;
      const s = speed * (0.3 + this.rand());
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 12, life: 0.45 + this.rand() * 0.35, max: 0.8, size: 1.5 + this.rand() * 2.5, color });
    }
  }

  onEvents(events, ball) {
    for (const e of events) {
      if (e.type === 'shot') {
        this.puff(ball.x, ball.y, 9, 'rgba(235,245,220,0.7)', 80);
        this.shake = Math.max(this.shake, 2 + e.power * 3);
      } else if (e.type === 'pass' || e.type === 'lob') this.puff(ball.x, ball.y, 4, 'rgba(235,245,220,0.6)', 45);
      else if (e.type === 'tackle') this.puff(ball.x, ball.y, 12, 'rgba(120,200,90,0.9)', 90);
      else if (e.type === 'goal') {
        this.shake = 14;
        this.banner = { text: 'GOAL!', time: 0 };
      } else if (e.type === 'save') {
        this.shake = Math.max(this.shake, 5);
        this.puff(e.x, e.y, 10, 'rgba(255,255,255,0.8)', 70);
      } else if (e.type === 'post') {
        this.shake = Math.max(this.shake, 6);
        this.puff(e.x, e.y, 8, 'rgba(255,240,160,0.9)', 90);
      }
    }
  }

  update(dt, ball) {
    this.shake = Math.max(0, this.shake - dt * 28);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    // Trail for the ball while it moves fast.
    const t = ball.trail;
    if (ball.speed > 300 || ball.z > 8) t.push({ x: ball.x, y: ball.y - ball.z * 0.7 });
    else if (t.length) t.shift();
    while (t.length > 9) t.shift();
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  shakeOffset() {
    if (this.shake <= 0.05) return { x: 0, y: 0 };
    return { x: (this.rand() - 0.5) * this.shake, y: (this.rand() - 0.5) * this.shake };
  }
}
