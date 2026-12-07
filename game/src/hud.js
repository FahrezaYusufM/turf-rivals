// The heads-up display: scoreboard with clock and half, possession bar, a control reminder and the big in-match
// captions (kick-off countdown, GOAL banner, restart label).

import { VIEW, MATCH } from './config.js';
import { TEAMS } from './teams.js';
import { clamp } from './vec.js';

export function text(ctx, str, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function clockLabel(match) {
  const total = Math.floor(match.minute);
  const seconds = Math.floor((match.minute - total) * 60);
  const mm = String(total).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}`;
}

const periodLabel = (match) => (match.period === 0 ? '1ST HALF' : match.period === 1 ? '2ND HALF' : 'GOLDEN GOAL');

export function drawScoreboard(ctx, match) {
  const x = 360;
  const y = 10;
  const w = 560;
  const h = 70;
  panel(ctx, x, y, w, h, 16, 'rgba(10,13,26,0.92)', 'rgba(255,255,255,0.18)');
  for (const t of [0, 1]) {
    const team = TEAMS[t];
    const left = t === 0;
    const bx = left ? x + 14 : x + w - 14;
    const dir = left ? 1 : -1;
    // Kit chip showing the shirt colours.
    ctx.fillStyle = team.kit.main;
    ctx.beginPath();
    ctx.roundRect(left ? bx : bx - 26, y + 15, 26, 40, 6);
    ctx.fill();
    ctx.fillStyle = team.kit.alt;
    if (team.kit.pattern === 'hoops') {
      ctx.fillRect(left ? bx : bx - 26, y + 26, 26, 6);
      ctx.fillRect(left ? bx : bx - 26, y + 38, 26, 6);
    } else ctx.fillRect(left ? bx : bx - 13, y + 15, 13, 40);
    text(ctx, team.short, bx + dir * 38 + (left ? 0 : 0), y + 26, 22, '#fff', left ? 'left' : 'right');
    text(ctx, team.name.toUpperCase(), bx + dir * 38, y + 50, 10, 'rgba(255,255,255,0.6)', left ? 'left' : 'right', 700);
    if (match.humanTeam === t) text(ctx, 'YOU', left ? bx + 104 : bx - 104, y + 26, 11, '#ffe14d', 'center');
    text(ctx, String(match.score[t]), left ? x + 218 : x + w - 218, y + 36, 44, '#fff', 'center', 900);
  }
  panel(ctx, x + 252, y + 8, 56, 54, 10, 'rgba(255,255,255,0.08)');
  text(ctx, ':', x + 280, y + 36, 38, 'rgba(255,255,255,0.35)', 'center', 900);
  // Clock and half in a notch under the board.
  panel(ctx, x + 200, y + h - 2, 160, 28, 10, 'rgba(10,13,26,0.92)', 'rgba(255,255,255,0.18)');
  text(ctx, clockLabel(match), x + 252, y + h + 12, 18, '#ffe14d', 'center', 900);
  text(ctx, periodLabel(match), x + 322, y + h + 12, 9, 'rgba(255,255,255,0.65)', 'center', 800);
  // Possession bar.
  const a = match.stats[0].possession;
  const b = match.stats[1].possession;
  const share = a + b > 1 ? a / (a + b) : 0.5;
  ctx.fillStyle = TEAMS[1].kit.main;
  ctx.fillRect(x + 20, y + h + 38, w - 40, 5);
  ctx.fillStyle = TEAMS[0].kit.main;
  ctx.fillRect(x + 20, y + h + 38, (w - 40) * share, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillRect(x + 20 + (w - 40) * share - 1, y + h + 35, 2, 11);
}

export function drawControlsHint(ctx, match) {
  if (match.humanTeam < 0) return;
  const lines = 'WASD move · SHIFT sprint · SPACE pass · C lob · hold F or LEFT CLICK to shoot (aim with mouse) · X tackle · Q switch';
  panel(ctx, 250, 678, 780, 28, 14, 'rgba(8,10,20,0.72)');
  text(ctx, lines, 640, 692, 12, 'rgba(255,255,255,0.85)', 'center', 700);
}

export function drawMatchCaption(ctx, match, effects) {
  const cx = VIEW.w / 2;
  const cy = match.phase === 'goal' ? 200 : 330;
  if (match.phase === 'kickoff') {
    const n = Math.ceil(match.phaseTimer - 0.6);
    const label = n > 0 ? String(n) : 'KICK OFF';
    const pop = 1 + (match.phaseTimer % 1) * 0.35;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    text(ctx, label, 0, 0, n > 0 ? 120 : 78, 'rgba(0,0,0,0.5)', 'center', 900);
    text(ctx, label, -3, -3, n > 0 ? 120 : 78, '#fff', 'center', 900);
    ctx.restore();
    text(ctx, `${TEAMS[match.kickoffTeam].name.toUpperCase()} TO KICK OFF`, cx, cy + 92, 20, '#ffe14d', 'center', 800);
  } else if (match.phase === 'goal' && match.lastGoal) {
    const t = clamp(1 - match.phaseTimer / MATCH.goalPause, 0, 1);
    const slide = Math.min(1, t * 5);
    const team = TEAMS[match.lastGoal.team];
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, cy - 90, VIEW.w, 190);
    ctx.fillStyle = team.kit.main;
    ctx.fillRect(0, cy - 90, VIEW.w * slide, 8);
    ctx.fillRect(VIEW.w * (1 - slide), cy + 92, VIEW.w * slide, 8);
    const s = 1 + Math.sin(Math.min(1, t * 3) * Math.PI) * 0.18;
    ctx.save();
    ctx.translate(cx, cy - 20);
    ctx.scale(s, s);
    text(ctx, 'GOAL!', 3, 4, 120, 'rgba(0,0,0,0.55)', 'center', 900);
    text(ctx, 'GOAL!', 0, 0, 120, '#fff', 'center', 900);
    ctx.restore();
    const who = match.lastGoal.own ? `${match.lastGoal.scorer} (own goal)` : match.lastGoal.scorer;
    text(ctx, `${team.name.toUpperCase()} · ${who} ${match.lastGoal.minute}'`, cx, cy + 60, 24, '#ffe14d', 'center', 800);
  } else if (match.restartLock > 0.2 && match.restartKind) {
    const label = { throwin: 'THROW-IN', corner: 'CORNER', goalkick: 'GOAL KICK' }[match.restartKind];
    text(ctx, label, cx, 126, 22, 'rgba(255,255,255,0.9)', 'center', 900);
  }
  if (effects.banner && effects.banner.text !== 'GOAL!') text(ctx, effects.banner.text, cx, 150, 28, '#fff');
}
