// Draws one frame of the match: stands and crowd, pitch, nets, players and ball sorted by depth, goal frames,
// effects, then the HUD and any overlay for the current phase.

import { VIEW } from './config.js';
import { drawNets, drawGoalFrames } from './goals.js';
import { drawPlayer, drawBall, drawBallShadow } from './sprites.js';
import { drawScoreboard, drawControlsHint, drawMatchCaption } from './hud.js';
import { drawHalftime, drawExtraTime, drawFulltime } from './screens.js';

export function drawScene(ctx, stadium, crowd, effects, match, time, showHud = true) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  ctx.drawImage(stadium, 0, 0);
  crowd.draw(ctx);
  const shake = effects.shakeOffset();
  ctx.save();
  ctx.translate(VIEW.ox + shake.x, VIEW.oy + shake.y);
  drawNets(ctx, match.ball);
  drawBallShadow(ctx, match.ball);
  // Draw players and the ball back to front so overlaps look right.
  const things = match.players.map((p) => ({ y: p.y, draw: () => drawPlayer(ctx, p, { controlled: p === match.controlled && match.phase === 'play', time, charge: match.charge }) }));
  things.push({ y: match.ball.y + 4, draw: () => drawBall(ctx, match.ball) });
  things.sort((a, b) => a.y - b.y);
  for (const t of things) t.draw();
  if (match.controlled && match.phase === 'play' && match.aim && match.ball.owner === match.controlled) drawAimGuide(ctx, match);
  drawGoalFrames(ctx);
  effects.draw(ctx);
  ctx.restore();
  crowd.drawConfetti(ctx);
  if (!showHud) return;
  drawScoreboard(ctx, match);
  drawControlsHint(ctx, match);
  drawMatchCaption(ctx, match, effects);
  if (match.phase === 'halftime') drawHalftime(ctx, match);
  else if (match.phase === 'extra') drawExtraTime(ctx, match);
  else if (match.phase === 'fulltime') drawFulltime(ctx, match, time);
}

// A dotted line from the carrier toward where the next shot will go, lengthening as the shot charges.
function drawAimGuide(ctx, match) {
  const p = match.controlled;
  const a = Math.atan2(match.aim.y - p.y, match.aim.x - p.x);
  const reach = 40 + match.charge * 120 + 30;
  ctx.strokeStyle = match.charge > 0 ? 'rgba(255,225,77,0.9)' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24);
  ctx.lineTo(p.x + Math.cos(a) * reach, p.y + Math.sin(a) * reach);
  ctx.stroke();
  ctx.setLineDash([]);
  if (match.charge > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 22, p.y - 52, 44, 6);
    ctx.fillStyle = `hsl(${120 - match.charge * 120} 95% 55%)`;
    ctx.fillRect(p.x - 22, p.y - 52, 44 * match.charge, 6);
  }
}
