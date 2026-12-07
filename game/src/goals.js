// The two goals: net behind the line (it ripples when the ball lands in it), then posts and crossbar on top.

import { PITCH } from './config.js';

function goalRect(side) {
  const top = PITCH.cy - PITCH.goalHalf;
  const x0 = side < 0 ? -PITCH.goalDepth : PITCH.w;
  return { x0, top, w: PITCH.goalDepth, h: PITCH.goalHalf * 2 };
}

export function drawNets(ctx, ball) {
  for (const side of [-1, 1]) {
    const g = goalRect(side);
    ctx.fillStyle = 'rgba(8,12,20,0.38)';
    ctx.fillRect(g.x0, g.top, g.w, g.h);
    ctx.strokeStyle = 'rgba(235,240,250,0.55)';
    ctx.lineWidth = 1;
    const rippleActive = ball.netHit < 0.7 && Math.sign(ball.netX - PITCH.w / 2) === side;
    const amp = rippleActive ? (1 - ball.netHit / 0.7) * 7 : 0;
    ctx.beginPath();
    for (let y = 0; y <= g.h; y += 8) {
      ctx.moveTo(g.x0, g.top + y);
      for (let x = 0; x <= g.w; x += 6) {
        const near = Math.exp(-(((g.top + y - ball.netY) / 26) ** 2));
        const dx = amp * near * Math.sin(ball.netHit * 22 - x * 0.3) * side;
        ctx.lineTo(g.x0 + x + dx, g.top + y);
      }
    }
    for (let x = 0; x <= g.w; x += 8) {
      ctx.moveTo(g.x0 + x, g.top);
      for (let y = 0; y <= g.h; y += 6) {
        const near = Math.exp(-(((g.top + y - ball.netY) / 26) ** 2));
        const dx = amp * near * Math.sin(ball.netHit * 22 - x * 0.3) * side;
        ctx.lineTo(g.x0 + x + dx, g.top + y);
      }
    }
    ctx.stroke();
  }
}

export function drawGoalFrames(ctx) {
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const g = goalRect(side);
    const lineX = side < 0 ? 0 : PITCH.w;
    ctx.strokeStyle = '#f4f6fa';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lineX, g.top);
    ctx.lineTo(lineX + side * PITCH.goalDepth, g.top);
    ctx.moveTo(lineX, g.top + g.h);
    ctx.lineTo(lineX + side * PITCH.goalDepth, g.top + g.h);
    ctx.moveTo(lineX + side * PITCH.goalDepth, g.top);
    ctx.lineTo(lineX + side * PITCH.goalDepth, g.top + g.h);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const y of [g.top, g.top + g.h]) {
      ctx.beginPath();
      ctx.arc(lineX, y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
}
