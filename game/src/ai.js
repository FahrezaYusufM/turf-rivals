// Computer players. Each frame every player the human is not steering gets an intent (ix, iy, sprint) from a role:
// the keeper guards the goal, the nearest rival presses the carrier, a second one covers goal-side, the rest hold a
// formation that slides up the pitch with the ball and makes support runs when their team has it.

import { FORMATION } from './teams.js';
import { PITCH } from './config.js';
import { clamp, lerp, dist } from './vec.js';
import { findPassTarget, passBall, shootBall, startTackle, opponentsOf } from './actions.js';

function moveToward(p, tx, ty, sprint, slack = 4) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < slack) {
    p.ix = 0;
    p.iy = 0;
    p.sprint = false;
    return;
  }
  const k = Math.min(1, d / 40); // ease off as the spot gets near
  p.ix = (dx / d) * k;
  p.iy = (dy / d) * k;
  p.sprint = sprint;
}

const fieldPlayers = (match, team) => match.players.filter((p) => p.team === team && p.role !== 'GK');

function nearestTo(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Where this player stands when it has no ball to chase: a blend of the defending and attacking formation.
export function formationSpot(match, p) {
  const dir = match.dir[p.team];
  const ownGoalX = dir > 0 ? 0 : PITCH.w;
  const ball = match.ball;
  const ballFrac = clamp(((ball.x - ownGoalX) * dir) / PITCH.w, 0, 1);
  const hasBall = match.teamInPossession === p.team;
  const attack = clamp(ballFrac * 0.85 + (hasBall ? 0.28 : -0.06), 0, 1);
  const slot = FORMATION[p.slot];
  let x = ownGoalX + dir * PITCH.w * lerp(slot.defend.x, slot.attack.x, attack);
  let y = PITCH.h * lerp(slot.defend.y, slot.attack.y, attack);
  const follow = p.role === 'DEF' ? 0.28 : p.role === 'MID' ? 0.42 : 0.3;
  y += (ball.y - y) * follow;
  if (hasBall && p.role !== 'GK') {
    // Support run: get ahead of the carrier on the far side so there is an angle to pass into.
    const carrier = ball.owner;
    const ahead = p.role === 'FWD' ? 70 : p.role === 'MID' ? 40 : 10;
    x += dir * ahead;
    if (carrier) {
      const side = carrier.y < PITCH.cy ? 1 : -1;
      y += side * (p.role === 'FWD' ? 60 : 30) * (p.slot % 2 ? 1 : -0.6);
    }
  }
  const limit = p.role === 'GK' ? 0 : 20;
  return { x: clamp(x, limit, PITCH.w - limit), y: clamp(y, 30, PITCH.h - 30) };
}

function thinkKeeper(match, p) {
  const dir = match.dir[p.team];
  const ownGoalX = dir > 0 ? 0 : PITCH.w;
  const ball = match.ball;
  const skill = p.team === match.humanTeam ? 0.85 : match.difficulty.keeper;
  const dx = Math.abs(ball.x - ownGoalX);
  let tx = ownGoalX + dir * (16 + clamp(dx * 0.07, 0, 34));
  let ty = PITCH.cy + clamp((ball.y - PITCH.cy) * 0.55, -PITCH.goalHalf + 10, PITCH.goalHalf - 10);
  let sprint = false;
  const incoming = !ball.owner && ball.speed > 150 && ball.vx * dir < 0 && match.teamInPossession !== p.team;
  if (incoming) {
    const t = Math.abs(p.x - ball.x) / Math.max(1, Math.abs(ball.vx));
    const predictedY = ball.y + ball.vy * t * 0.9;
    if (Math.abs(predictedY - PITCH.cy) < PITCH.goalHalf + 40) {
      ty = clamp(predictedY, PITCH.cy - PITCH.goalHalf + 4, PITCH.cy + PITCH.goalHalf - 4);
      sprint = true;
    }
  } else if (!ball.owner && ball.speed < 130 && dx < 190 && Math.abs(ball.y - PITCH.cy) < 130) {
    const rivalsNear = opponentsOf(match, p.team).some((o) => dist(o.x, o.y, ball.x, ball.y) < dist(p.x, p.y, ball.x, ball.y) - 6);
    if (!rivalsNear) {
      tx = ball.x;
      ty = ball.y;
      sprint = true;
    }
  }
  tx = clamp(tx, Math.min(ownGoalX, ownGoalX + dir * 150), Math.max(ownGoalX, ownGoalX + dir * 150));
  moveToward(p, tx, ty, sprint, 3);
  p.skill = 1.0 + 0.45 * skill;
}

function throwFromKeeper(match, p) {
  const dir = match.dir[p.team];
  const mates = fieldPlayers(match, p.team);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const open = Math.min(...opponentsOf(match, p.team).map((o) => dist(o.x, o.y, m.x, m.y)));
    const score = open - Math.abs(m.y - PITCH.cy) * 0.1 + (m.x - p.x) * dir * 0.05;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (best) passBall(match, p, Math.atan2(best.y - p.y, best.x - p.x), dist(p.x, p.y, best.x, best.y) > 260);
  else passBall(match, p, dir > 0 ? 0 : Math.PI, true);
}

// The AI's choice when it has the ball: shoot, pass, or run with it.
function thinkCarrier(match, p) {
  const dir = match.dir[p.team];
  const diff = match.difficulty;
  const goalX = match.goalX(p.team);
  const dGoal = dist(p.x, p.y, goalX, PITCH.cy);
  const rivals = opponentsOf(match, p.team);
  const keeper = rivals.find((r) => r.role === 'GK');
  const nearest = nearestTo(rivals.filter((r) => r.role !== 'GK'), p.x, p.y);
  const pressure = nearest ? dist(p.x, p.y, nearest.x, nearest.y) : 999;
  const aggro = p.team === match.humanTeam ? 0.9 : diff.shootChance;

  if (p.role === 'GK') {
    if (p.holdTime > 0.9) throwFromKeeper(match, p);
    return;
  }
  if (match.restartLock > 0) return;

  if (dGoal < 290 && Math.abs(p.x - goalX) < 280 && match.rand() < aggro * (pressure < 32 ? 0.5 : 0.85) * (dGoal < 170 ? 1.2 : 0.7)) {
    const away = keeper && keeper.y > PITCH.cy ? -1 : 1;
    const aimY = PITCH.cy + away * (PITCH.goalHalf - 16) * (0.6 + match.rand() * 0.5);
    shootBall(match, p, goalX, aimY, 0.62 + match.rand() * 0.35);
    return;
  }
  const aimAngle = Math.atan2(PITCH.cy - p.y, goalX - p.x);
  const pick = findPassTarget(match, p, aimAngle, 80);
  const squeezed = pressure < 54;
  if (pick && p.holdTime > 0.45 && (squeezed || match.rand() < 0.18) && pick.score > 0.1) {
    const far = dist(p.x, p.y, pick.mate.x, pick.mate.y);
    passBall(match, p, Math.atan2(pick.mate.y - p.y, pick.mate.x - p.x), far > 300 && squeezed);
    return;
  }
  if (squeezed && p.holdTime > 1.0) {
    passBall(match, p, aimAngle, true); // hoof it forward
  }
}

function carrierMovement(match, p) {
  const dir = match.dir[p.team];
  const goalX = match.goalX(p.team);
  let dx = goalX - p.x;
  let dy = PITCH.cy - p.y;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  // Steer around rivals that block the way.
  for (const r of opponentsOf(match, p.team)) {
    const rx = r.x - p.x;
    const ry = r.y - p.y;
    const rd = Math.hypot(rx, ry);
    if (rd < 90 && rd > 0 && rx * dir > -20) {
      const w = ((90 - rd) / 90) * 1.6;
      dx -= (rx / rd) * w;
      dy -= (ry / rd) * w;
    }
  }
  const m = Math.hypot(dx, dy) || 1;
  p.ix = dx / m;
  p.iy = dy / m;
  p.sprint = p.stamina > 0.45 && d > 180;
}

function thinkDefender(match, p, presser, cover) {
  const ball = match.ball;
  const carrier = ball.owner;
  if (p === presser) {
    const tx = ball.x + ball.vx * 0.12;
    const ty = ball.y + ball.vy * 0.12;
    const d = dist(p.x, p.y, ball.x, ball.y);
    moveToward(p, tx, ty, d > 70 && p.stamina > 0.3, 2);
    if (carrier && d < 32 && p.tackleCd === 0 && match.restartLock <= 0) {
      const ease = p.team === match.humanTeam ? 0.9 : match.difficulty.react;
      if (match.rand() < 0.045 * ease + 0.01) startTackle(match, p);
    }
    return;
  }
  if (p === cover && carrier) {
    const dir = match.dir[p.team];
    const ownGoalX = dir > 0 ? 0 : PITCH.w;
    const gx = lerp(carrier.x, ownGoalX, 0.28);
    const gy = lerp(carrier.y, PITCH.cy, 0.28);
    moveToward(p, gx, gy, false, 8);
    return;
  }
  const spot = formationSpot(match, p);
  moveToward(p, spot.x, spot.y, false, 6);
}

// One AI frame for every player not under human control.
export function runAI(match, dt) {
  const ball = match.ball;
  const carrier = ball.owner;
  for (const team of [0, 1]) {
    const mates = fieldPlayers(match, team);
    const presser = carrier && carrier.team !== team ? nearestTo(mates, ball.x, ball.y) : null;
    const chaser = !carrier ? nearestTo(mates, ball.x, ball.y) : null;
    const cover = presser ? nearestTo(mates.filter((m) => m !== presser), ball.x, ball.y) : null;
    for (const p of match.players) {
      if (p.team !== team || p === match.controlled) continue;
      p.skill = team === match.humanTeam ? 0.97 : match.difficulty.speed;
      p.think -= dt;
      const ready = p.think <= 0;
      if (ready) p.think = 0.16 / (team === match.humanTeam ? 0.9 : match.difficulty.react);
      if (p.role === 'GK') {
        if (carrier === p) {
          p.ix = p.iy = 0;
          if (ready) thinkCarrier(match, p);
        } else thinkKeeper(match, p);
        continue;
      }
      if (carrier === p) {
        carrierMovement(match, p);
        if (ready) thinkCarrier(match, p);
        continue;
      }
      if (!carrier) {
        const receiving = ball.passTarget === p;
        const claim = receiving || p === chaser;
        if (claim && ball.lastTouch !== p) {
          const lead = receiving ? 0.18 : 0.3;
          moveToward(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, dist(p.x, p.y, ball.x, ball.y) > 60 && p.stamina > 0.25, 3);
          continue;
        }
      }
      if (carrier && carrier.team === team) {
        const spot = formationSpot(match, p);
        moveToward(p, spot.x, spot.y, p.role === 'FWD' && dist(p.x, p.y, spot.x, spot.y) > 90 && p.stamina > 0.5, 6);
        continue;
      }
      thinkDefender(match, p, presser, cover);
    }
  }
}
