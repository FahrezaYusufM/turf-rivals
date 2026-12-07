// Full-screen overlays: title, pause, half-time, extra-time notice and the full-time result card.

import { VIEW, DIFFICULTY } from './config.js';
import { TEAMS } from './teams.js';
import { text, panel } from './hud.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(6,8,18,${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawBadge(ctx, team, x, y, r) {
  ctx.fillStyle = team.kit.main;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = team.kit.alt;
  if (team.kit.pattern === 'hoops') {
    ctx.fillRect(x - r, y - r * 0.5, r * 2, r * 0.3);
    ctx.fillRect(x - r, y + r * 0.2, r * 2, r * 0.3);
  } else ctx.fillRect(x, y - r, r, r * 2);
  ctx.restore();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawTitle(ctx, state, time) {
  dim(ctx, 0.62);
  const cx = VIEW.w / 2;
  text(ctx, 'TURF RIVALS', cx + 4, 150 + 5, 112, 'rgba(0,0,0,0.5)', 'center', 900);
  const g = ctx.createLinearGradient(0, 100, 0, 200);
  g.addColorStop(0, '#fff6c9');
  g.addColorStop(1, '#ffb43a');
  text(ctx, 'TURF RIVALS', cx, 150, 112, g, 'center', 900);
  text(ctx, 'FIVE-A-SIDE STREET FOOTBALL · 2 HALVES · NO DRAWS (GOLDEN GOAL)', cx, 222, 18, 'rgba(255,255,255,0.75)', 'center', 700);
  drawBadge(ctx, TEAMS[0], cx - 330, 330, 46);
  drawBadge(ctx, TEAMS[1], cx + 330, 330, 46);
  text(ctx, TEAMS[0].name.toUpperCase(), cx - 330, 400, 18, '#fff');
  text(ctx, TEAMS[1].name.toUpperCase(), cx + 330, 400, 18, '#fff');
  text(ctx, 'YOU', cx - 330, 424, 13, '#ffe14d');

  text(ctx, 'DIFFICULTY  (← / → or 1 2 3)', cx, 292, 14, 'rgba(255,255,255,0.65)', 'center', 700);
  DIFFICULTY.forEach((d, i) => {
    const bx = cx - 150 + i * 100;
    const on = state.difficulty === i;
    panel(ctx, bx - 44, 312, 88, 36, 10, on ? '#ffd23f' : 'rgba(255,255,255,0.1)', on ? '#fff' : 'rgba(255,255,255,0.25)');
    text(ctx, d.name.toUpperCase(), bx, 331, 14, on ? '#201800' : '#fff');
  });

  panel(ctx, cx - 330, 452, 660, 134, 16, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.2)');
  const rows = [
    ['WASD / ARROWS', 'run', 'SHIFT', 'sprint (drains stamina)'],
    ['SPACE', 'pass to a teammate', 'C / RIGHT CLICK', 'lofted pass'],
    ['HOLD F / LEFT CLICK', 'charge a shot, release', 'MOUSE', 'aim the shot'],
    ['X', 'tackle / press', 'Q', 'switch player'],
  ];
  rows.forEach((r, i) => {
    const y = 478 + i * 28;
    text(ctx, r[0], cx - 310, y, 14, '#ffe14d', 'left');
    text(ctx, r[1], cx - 150, y, 14, 'rgba(255,255,255,0.85)', 'left', 600);
    text(ctx, r[2], cx + 40, y, 14, '#ffe14d', 'left');
    text(ctx, r[3], cx + 170, y, 14, 'rgba(255,255,255,0.85)', 'left', 600);
  });
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO KICK OFF', cx, 626, 30, '#fff');
  ctx.globalAlpha = 1;
  text(ctx, 'P pause · M mute', cx, 668, 14, 'rgba(255,255,255,0.55)', 'center', 700);
}

export function drawPause(ctx) {
  dim(ctx, 0.6);
  text(ctx, 'PAUSED', VIEW.w / 2, 320, 84, '#fff', 'center', 900);
  text(ctx, 'P or ESC to resume · T for title', VIEW.w / 2, 392, 22, 'rgba(255,255,255,0.8)', 'center', 700);
}

function statRow(ctx, y, label, a, b) {
  const cx = VIEW.w / 2;
  text(ctx, String(a), cx - 200, y, 24, '#fff', 'right');
  text(ctx, label, cx, y, 15, 'rgba(255,255,255,0.7)', 'center', 700);
  text(ctx, String(b), cx + 200, y, 24, '#fff', 'left');
}

function statsTable(ctx, match, top) {
  const s0 = match.stats[0];
  const s1 = match.stats[1];
  const total = s0.possession + s1.possession || 1;
  const p0 = Math.round((s0.possession / total) * 100);
  statRow(ctx, top, 'SHOTS', s0.shots, s1.shots);
  statRow(ctx, top + 38, 'ON TARGET', s0.onTarget, s1.onTarget);
  statRow(ctx, top + 76, 'POSSESSION', `${p0}%`, `${100 - p0}%`);
  statRow(ctx, top + 114, 'PASSES', s0.passes, s1.passes);
  statRow(ctx, top + 152, 'TACKLES WON', s0.tackles, s1.tackles);
  statRow(ctx, top + 190, 'SAVES', s0.saves, s1.saves);
}

export function drawHalftime(ctx, match) {
  dim(ctx, 0.72);
  const cx = VIEW.w / 2;
  text(ctx, 'HALF TIME', cx, 150, 76, '#fff', 'center', 900);
  text(ctx, `${TEAMS[0].short}  ${match.score[0]} - ${match.score[1]}  ${TEAMS[1].short}`, cx, 232, 52, '#ffe14d', 'center', 900);
  statsTable(ctx, match, 310);
  text(ctx, 'Teams switch ends · second half starting…', cx, 600, 20, 'rgba(255,255,255,0.8)', 'center', 700);
}

export function drawExtraTime(ctx, match) {
  dim(ctx, 0.72);
  const cx = VIEW.w / 2;
  text(ctx, 'LEVEL AT FULL TIME', cx, 220, 52, '#fff', 'center', 900);
  text(ctx, `${match.score[0]} - ${match.score[1]}`, cx, 320, 96, '#ffe14d', 'center', 900);
  text(ctx, 'GOLDEN GOAL: next goal wins', cx, 410, 30, '#fff', 'center', 800);
}

// Who scored and when, in two columns under the stats.
function goalList(ctx, match, top) {
  const cx = VIEW.w / 2;
  text(ctx, 'GOALS', cx, top - 22, 13, 'rgba(255,255,255,0.55)', 'center', 700);
  for (const t of [0, 1]) {
    const mine = match.goalLog.filter((g) => g.team === t).slice(0, 5);
    mine.forEach((g, i) => {
      const label = `${g.scorer}${g.own ? ' (og)' : ''} ${g.minute}'`;
      text(ctx, label, t === 0 ? cx - 200 : cx + 200, top + i * 20, 15, '#fff', t === 0 ? 'right' : 'left', 600);
    });
  }
}

export function drawFulltime(ctx, match, time) {
  dim(ctx, 0.78);
  const cx = VIEW.w / 2;
  const winner = match.result === 'draw' ? null : TEAMS[match.result === TEAMS[0].short ? 0 : 1];
  text(ctx, 'FULL TIME', cx, 84, 56, '#fff', 'center', 900);
  text(ctx, `${TEAMS[0].short}  ${match.score[0]} - ${match.score[1]}  ${TEAMS[1].short}`, cx, 160, 72, '#ffe14d', 'center', 900);
  const verdict = !winner ? 'A DRAW' : match.humanTeam < 0 ? `${winner.name.toUpperCase()} WIN` : winner.id === match.humanTeam ? 'YOU WIN!' : 'YOU LOSE';
  text(ctx, verdict, cx, 224, 36, winner ? '#ffffff' : '#c9d2ea', 'center', 900);
  drawBadge(ctx, TEAMS[0], cx - 330, 160, 36);
  drawBadge(ctx, TEAMS[1], cx + 330, 160, 36);
  statsTable(ctx, match, 282);
  goalList(ctx, match, 566);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  text(ctx, 'ENTER play again · T title screen', cx, 640, 26, '#fff');
  ctx.globalAlpha = 1;
}
