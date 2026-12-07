// Drawing the footballers and the ball, top-down with a soft shadow. Kits read at a glance: hoops for the Foxes,
// halves for the Herons, a different colour for each keeper. Coordinates are pitch coordinates (the scene translates).

import { PHYSICS } from './config.js';
import { TEAMS } from './teams.js';

const BODY_SCALE = 1.38; // sprites are drawn a little larger than the collision circle so they read when shrunk
const SKIN = ['#f0c7a0', '#d9a27a', '#a8724c', '#7a4e32', '#f4d3b4'];
const HAIR = ['#2b1d12', '#59391c', '#1d1d1d', '#a2742f', '#3a2a22'];

function paintShirt(ctx, kit, keeper) {
  const main = keeper ? kit.keeper : kit.main;
  const alt = keeper ? '#1b2330' : kit.alt;
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 12.5, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = alt;
  if (keeper) ctx.fillRect(-9, -2, 18, 4);
  else if (kit.pattern === 'hoops') {
    ctx.fillRect(-5, -14, 3.2, 28);
    ctx.fillRect(1.8, -14, 3.2, 28);
  } else ctx.fillRect(-9, -14, 18, 14); // halves: one side in the second colour
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 12.5, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawPlayer(ctx, p, opts = {}) {
  const kit = TEAMS[p.team].kit;
  const keeper = p.role === 'GK';
  const swing = Math.sin(p.runPhase) * Math.min(1, p.speed / 120);
  const skin = SKIN[(p.number * 7 + p.team) % SKIN.length];
  const hair = HAIR[(p.number * 3 + p.slot) % HAIR.length];
  const jump = p.celebrate ? Math.abs(Math.sin(p.celebrate * 9)) * 7 : 0;
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 4, 13, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y - jump);
  ctx.scale(BODY_SCALE, BODY_SCALE);
  if (p.lunge > 0) ctx.scale(1.12, 0.9);
  ctx.rotate(p.face);
  // Legs and boots swing front to back.
  const kick = p.kickAnim > 0 ? Math.sin((p.kickAnim / 0.28) * Math.PI) * 6 : 0;
  ctx.fillStyle = kit.shorts;
  ctx.fillRect(-4, -8, 8, 16);
  ctx.fillStyle = kit.socks;
  ctx.beginPath();
  ctx.ellipse(5 + swing * 5 + kick, -5.5, 4.4, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(5 - swing * 5, 5.5, 4.4, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d0f14';
  ctx.beginPath();
  ctx.ellipse(8.5 + swing * 5 + kick, -5.5, 2.4, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(8.5 - swing * 5, 5.5, 2.4, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  paintShirt(ctx, kit, keeper);
  // Arms
  ctx.fillStyle = skin;
  const armUp = p.celebrate ? 7 : 0;
  ctx.beginPath();
  ctx.arc(-swing * 3 + armUp * 0.4, -12.5, 2.8, 0, Math.PI * 2);
  ctx.arc(swing * 3 + armUp * 0.4, 12.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  // Head, hair on the back of it, and the nose pointing the way it faces.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(1.5, 0, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0.2, 0, 5.7, Math.PI * 0.55, Math.PI * 1.45);
  ctx.fill();
  ctx.restore();
  // Shirt number, upright, over the shoulders.
  ctx.font = '800 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(String(p.number), p.x, p.y - jump - 28);
  ctx.fillStyle = '#fff';
  ctx.fillText(String(p.number), p.x, p.y - jump - 28);

  if (opts.controlled) {
    const t = opts.time;
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, 17, 12.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    const bob = Math.sin(t * 6) * 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 31 + bob);
    ctx.lineTo(p.x - 6, p.y - 40 + bob);
    ctx.lineTo(p.x + 6, p.y - 40 + bob);
    ctx.closePath();
    ctx.fill();
    // Stamina bar, red when winded.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 15, p.y + 20, 30, 4);
    ctx.fillStyle = p.winded ? '#ff5a4d' : '#7dff8a';
    ctx.fillRect(p.x - 15, p.y + 20, 30 * p.stamina, 4);
    if (opts.charge > 0) {
      ctx.strokeStyle = `hsl(${120 - opts.charge * 120} 95% 58%)`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y + 2, 22, -Math.PI / 2, -Math.PI / 2 + opts.charge * Math.PI * 2);
      ctx.stroke();
    }
  }
}

function pentagon(ctx, cx, cy, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawBallShadow(ctx, ball) {
  const lift = ball.z;
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.32 - lift * 0.003)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x + 1 + lift * 0.3, ball.y + 2 + lift * 0.18, PHYSICS.ballRadius * (1 + lift * 0.004), PHYSICS.ballRadius * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
}

const BALL_SCALE = 1.45; // drawn larger than its collision radius so it stays readable at speed

export function drawBall(ctx, ball) {
  const r = PHYSICS.ballRadius * BALL_SCALE * (1 + ball.z * 0.006);
  const y = ball.y - ball.z * 0.7;
  // Speed streak: older positions fade behind a fast ball so it reads at pace.
  const trail = ball.trail;
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    ctx.fillStyle = `rgba(255,255,255,${(i / trail.length) * 0.28})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, r * (0.45 + (i / trail.length) * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(ball.x, y, r + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbfbf7';
  ctx.beginPath();
  ctx.arc(ball.x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1c24';
  pentagon(ctx, ball.x, y, r * 0.5, ball.spin);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}
