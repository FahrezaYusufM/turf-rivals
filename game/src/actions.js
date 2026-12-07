// What a player can do with the ball or to a rival: pass along the grass, lob, shoot, tackle.
// Humans and the AI go through the same functions, so a pass travels and a shot rises the same way for both.

import { PHYSICS, PITCH, STAMINA, DIFFICULTY } from './config.js';
import { angleDiff, clamp, distToSegment } from './vec.js';

const REMAINING_SPEED = 190; // pace a ground pass should still have when it reaches the receiver
const GRAVITY = PHYSICS.gravity;

export function opponentsOf(match, team) {
  return match.players.filter((p) => p.team !== team);
}

export function teammatesOf(match, player) {
  return match.players.filter((p) => p.team === player.team && p !== player);
}

// Pick the best receiver inside a cone around the aim direction. Open lanes and forward progress score higher.
export function findPassTarget(match, passer, aimAngle, coneDeg = 55) {
  const dir = match.dir[passer.team];
  const rivals = opponentsOf(match, passer.team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammatesOf(match, passer)) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 30 || d > 640) continue;
    const off = Math.abs(angleDiff(aimAngle, Math.atan2(dy, dx)));
    if (off > (coneDeg * Math.PI) / 180) continue;
    let score = Math.cos(off) * 1.4 - d / 900;
    score += (dx * dir) / 900; // forward is worth more
    let blocked = 0;
    for (const r of rivals) {
      const gap = distToSegment(r.x, r.y, passer.x, passer.y, mate.x, mate.y);
      if (gap < 26) blocked += 1;
      else if (gap < 50) blocked += 0.35;
    }
    score -= blocked * 0.9;
    let marked = 0;
    for (const r of rivals) if (Math.hypot(r.x - mate.x, r.y - mate.y) < 42) marked += 1;
    score -= marked * 0.45;
    if (mate.role === 'GK') score -= 0.8;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best ? { mate: best, score: bestScore } : null;
}

function aimAhead(mate, from, speed, drag) {
  // Where the receiver will be when a ball hit now at `speed` arrives, using the ball's exponential slowdown.
  let tx = mate.x;
  let ty = mate.y;
  for (let i = 0; i < 3; i++) {
    const d = Math.hypot(tx - from.x, ty - from.y);
    const v0 = d * drag + REMAINING_SPEED;
    const t = Math.log(v0 / REMAINING_SPEED) / drag;
    tx = mate.x + mate.vx * t * 0.75;
    ty = mate.y + mate.vy * t * 0.75;
    speed = v0;
  }
  return { tx, ty, speed };
}

function noteKick(match, p, kind, power) {
  p.kickLock = 0.32;
  p.kickAnim = 0.28;
  p.holdTime = 0;
  match.ball.passTarget = null;
  match.events.push({ type: kind, team: p.team, power, x: match.ball.x, y: match.ball.y });
}

// A pass: along the ground, or lofted over the top (lofted = true) when the lane is crowded or the target far.
export function passBall(match, p, aimAngle, lofted = false) {
  const ball = match.ball;
  const pick = findPassTarget(match, p, aimAngle);
  let tx;
  let ty;
  let speed;
  if (pick) {
    const aim = aimAhead(pick.mate, p, 0, PHYSICS.rollDrag);
    tx = aim.tx;
    ty = aim.ty;
    speed = aim.speed;
    ball.passTarget = pick.mate;
  } else {
    tx = p.x + Math.cos(aimAngle) * 220;
    ty = p.y + Math.sin(aimAngle) * 220;
    speed = 330;
  }
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  let vz = 0;
  if (lofted) {
    const vh = clamp(260 + d * 0.9, 300, 620);
    const flight = (d / vh) * 1.04;
    vz = (GRAVITY * flight) / 2;
    speed = vh;
  }
  const noise = (match.rand() - 0.5) * 0.05 * (1 + d / 500);
  const ang = Math.atan2(dy, dx) + noise;
  const target = ball.passTarget;
  ball.launch(p, Math.cos(ang) * speed, Math.sin(ang) * speed, vz);
  ball.passTarget = target;
  noteKick(match, p, lofted ? 'lob' : 'pass', clamp(speed / 600, 0.2, 1));
  match.stats[p.team].passes += 1;
  if (match.humanTeam === p.team && target) match.setControlled(target);
  return target;
}

// A shot at (aimX, aimY). Power from 0 to 1: more pace and more lift, a little less accuracy at full power.
export function shootBall(match, p, aimX, aimY, power) {
  const ball = match.ball;
  const dx = aimX - ball.x;
  const dy = aimY - ball.y;
  const ai = match.humanTeam !== p.team;
  const accuracy = ai ? match.difficulty.aim : 0.045;
  const wobble = (match.rand() - 0.5) * 2 * (accuracy + power * 0.03);
  const ang = Math.atan2(dy, dx) + wobble;
  const speed = 360 + 360 * power;
  const lift = 25 + 330 * power * power + (match.rand() - 0.5) * 40;
  ball.launch(p, Math.cos(ang) * speed, Math.sin(ang) * speed, lift);
  p.stamina = Math.max(0, p.stamina - STAMINA.shotCost * (0.5 + power));
  noteKick(match, p, 'shot', power);
  const stat = match.stats[p.team];
  stat.shots += 1;
  const goalX = match.goalX(p.team);
  const along = (goalX - ball.x) / Math.cos(ang);
  const yAtGoal = ball.y + Math.sin(ang) * along;
  if (along > 0 && Math.abs(yAtGoal - PITCH.cy) < PITCH.goalHalf) stat.onTarget += 1;
  match.lastShot = { team: p.team, time: match.time };
}

// Tackle: a short lunge at the ball carrier. The result is decided by resolveTackle when the lunge connects.
export function startTackle(match, p) {
  if (p.tackleCd > 0 || p.stun > 0 || match.ball.owner === p) return false;
  const ball = match.ball;
  p.face = Math.atan2(ball.y - p.y, ball.x - p.x);
  p.lunge = 0.24;
  p.lungeSpent = false;
  p.tackleCd = 1.0;
  p.stamina = Math.max(0, p.stamina - STAMINA.tackleCost);
  match.events.push({ type: 'lunge', team: p.team });
  return true;
}

export function resolveTackle(match, tackler, carrier) {
  tackler.lungeSpent = true;
  const toTackler = Math.atan2(tackler.y - carrier.y, tackler.x - carrier.x);
  const behind = Math.abs(angleDiff(carrier.face, toTackler)) > Math.PI / 2 ? 0.2 : 0;
  const base = match.humanTeam === tackler.team ? 0.5 : match.difficulty.tackle - 0.06;
  let chance = base + behind + 0.15 * (tackler.stamina - carrier.stamina);
  if (carrier.speed > 150) chance -= 0.08;
  if (match.rand() < chance) {
    const ball = match.ball;
    ball.owner = null;
    ball.lastTouch = tackler;
    const pop = 150 + match.rand() * 60;
    ball.vx = Math.cos(tackler.face) * pop + (match.rand() - 0.5) * 80;
    ball.vy = Math.sin(tackler.face) * pop + (match.rand() - 0.5) * 80;
    carrier.stun = 0.45;
    carrier.kickLock = 0.35;
    match.events.push({ type: 'tackle', team: tackler.team, won: true });
    match.stats[tackler.team].tackles += 1;
  } else {
    tackler.stun = 0.6;
    match.events.push({ type: 'tackle', team: tackler.team, won: false });
  }
}

export const difficultyFor = (index) => DIFFICULTY[clamp(index, 0, DIFFICULTY.length - 1)];
