// The supporters: a few hundred bobbing spectators in four stands. Their excitement rises as the ball nears a goal,
// jumps on shots, saves and posts, and erupts on a goal with arms up, flags and confetti.

import { VIEW, PITCH } from './config.js';
import { STAND_BOUNDS } from './stadium.js';
import { TEAMS } from './teams.js';
import { makeRandom, clamp } from './vec.js';

export class Crowd {
  constructor() {
    this.excitement = 0.15;
    this.cheer = 0; // 0..1, decays: how loud the last big moment was
    this.leanSide = 0; // -1 left goal end, 1 right goal end: which stand reacts hardest
    this.time = 0;
    this.fans = [];
    this.confetti = [];
    const rand = makeRandom(99);
    const palette = [
      [TEAMS[0].kit.main, TEAMS[0].kit.alt, '#ffd6a8'],
      [TEAMS[1].kit.main, TEAMS[1].kit.alt, '#a8f0f5'],
      ['#c9ced9', '#7b8196', '#dfe3ee'],
    ];
    const fill = (b, stepX, stepY, jitter) => {
      let row = 0;
      for (let y = b.y0; y < b.y1; y += stepY, row++) {
        for (let x = b.x0 + (row % 2) * (stepX / 2); x < b.x1; x += stepX) {
          const side = (x - VIEW.w / 2) / (VIEW.w / 2);
          const pick = rand() < 0.2 ? 2 : rand() < 0.5 + side * 0.35 ? 1 : 0;
          this.fans.push({
            x: x + (rand() - 0.5) * jitter,
            y: y + (rand() - 0.5) * jitter,
            phase: rand() * 6.28,
            rate: 5 + rand() * 4,
            skin: rand() < 0.5 ? '#e8b894' : rand() < 0.5 ? '#c68a5f' : '#8a5a3b',
            colors: palette[pick],
            team: pick,
            flag: rand() < 0.05,
          });
        }
      }
    };
    fill(STAND_BOUNDS.top, 14, 14, 3);
    fill(STAND_BOUNDS.bottom, 14, 14, 3);
    fill(STAND_BOUNDS.left, 14, 15, 3);
    fill(STAND_BOUNDS.right, 14, 15, 3);
  }

  // Called each frame with the ball's pitch position and any match events.
  update(dt, match, events) {
    this.time += dt;
    const ball = match.ball;
    const nearEnd = Math.min(ball.x, PITCH.w - ball.x) / (PITCH.w / 2);
    let target = 0.14 + (1 - nearEnd) * 0.24 + (ball.speed > 420 ? 0.12 : 0);
    if (match.phase === 'goal') target = 1;
    this.excitement += (target - this.excitement) * Math.min(1, dt * 2);
    for (const e of events) {
      if (e.type === 'goal') {
        this.excitement = 1;
        this.cheer = 1;
        this.leanSide = e.x < PITCH.w / 2 ? -1 : 1;
        this.burstConfetti(e.team);
      } else if (e.type === 'shot') this.excitement = Math.max(this.excitement, 0.55 + e.power * 0.2);
      else if (e.type === 'save') this.excitement = Math.max(this.excitement, 0.75);
      else if (e.type === 'post') this.excitement = Math.max(this.excitement, 0.9);
      else if (e.type === 'restart') this.excitement = Math.max(this.excitement, 0.4);
      else if (e.type === 'tackle') this.excitement = Math.max(this.excitement, 0.5);
    }
    this.cheer = Math.max(0, this.cheer - dt * 0.3);
    for (const c of this.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 160 * dt;
      c.spin += dt * 9;
      c.life -= dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0);
  }

  burstConfetti(team) {
    const colors = [TEAMS[team].kit.main, TEAMS[team].kit.alt, '#ffe066', '#ffffff'];
    for (let i = 0; i < 130; i++) {
      const left = i % 2 === 0;
      this.confetti.push({
        x: left ? 40 : VIEW.w - 40,
        y: 360 + (Math.random() - 0.5) * 300,
        vx: (left ? 1 : -1) * (120 + Math.random() * 360),
        vy: -240 - Math.random() * 320,
        spin: Math.random() * 6,
        life: 1.6 + Math.random() * 1.6,
        color: colors[i % colors.length],
      });
    }
  }

  draw(ctx) {
    const exc = this.excitement;
    for (const f of this.fans) {
      const hype = clamp(exc + (f.team === 2 ? -0.1 : 0.05), 0, 1);
      const jump = Math.abs(Math.sin(this.time * f.rate + f.phase)) * hype * 5.5;
      const sway = Math.sin(this.time * 2 + f.phase) * (0.4 + hype);
      const x = f.x + sway * 0.4;
      const y = f.y - jump;
      ctx.fillStyle = f.colors[0];
      ctx.fillRect(x - 4, y - 1, 8, 7);
      ctx.fillStyle = f.colors[1];
      ctx.fillRect(x - 4, y + 2, 8, 1.5);
      ctx.fillStyle = f.skin;
      ctx.beginPath();
      ctx.arc(x, y - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (hype > 0.6) {
        ctx.strokeStyle = f.skin;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x - 6, y - 8 - jump * 0.3);
        ctx.moveTo(x + 4, y);
        ctx.lineTo(x + 6, y - 8 - jump * 0.3);
        ctx.stroke();
      }
      if (f.flag && hype > 0.35) {
        ctx.strokeStyle = '#d8dce8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 5, y);
        ctx.lineTo(x + 7, y - 15);
        ctx.stroke();
        ctx.fillStyle = f.colors[0];
        const wave = Math.sin(this.time * 9 + f.phase) * 2;
        ctx.fillRect(x + 7, y - 15, 9 + wave, 6);
      }
    }
  }

  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin);
      ctx.globalAlpha = clamp(c.life, 0, 1);
      ctx.fillStyle = c.color;
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
