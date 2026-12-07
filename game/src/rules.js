// The referee: decides when the ball has crossed the line into a goal or out of play, and where play restarts.

import { PHYSICS, PITCH } from './config.js';

// Returns null while the ball is in play, otherwise { type: 'goal', team } or { type: 'out', restart, team, x, y }.
export function judgeBall(match) {
  const ball = match.ball;
  const r = PHYSICS.ballRadius;
  const top = PITCH.cy - PITCH.goalHalf;
  const bot = PITCH.cy + PITCH.goalHalf;
  const inMouth = ball.y > top && ball.y < bot && ball.z < PITCH.barHeight;
  const beyondLeft = ball.x < -r;
  const beyondRight = ball.x > PITCH.w + r;
  if (beyondLeft || beyondRight) {
    const attackSide = beyondRight ? 1 : -1; // the team attacking this end has dir === attackSide
    const attacker = match.dir[0] === attackSide ? 0 : 1;
    const defender = 1 - attacker;
    if (inMouth) return { type: 'goal', team: attacker };
    const touched = ball.lastTouch ? ball.lastTouch.team : attacker;
    if (touched === defender) {
      const cornerY = ball.y < PITCH.cy ? 14 : PITCH.h - 14;
      return { type: 'out', restart: 'corner', team: attacker, x: beyondRight ? PITCH.w - 14 : 14, y: cornerY };
    }
    return { type: 'out', restart: 'goalkick', team: defender, x: beyondRight ? PITCH.w - 52 : 52, y: PITCH.cy };
  }
  if (ball.y < -r || ball.y > PITCH.h + r) {
    const touched = ball.lastTouch ? ball.lastTouch.team : 0;
    return {
      type: 'out',
      restart: 'throwin',
      team: 1 - touched,
      x: Math.min(Math.max(ball.x, 30), PITCH.w - 30),
      y: ball.y < 0 ? 4 : PITCH.h - 4,
    };
  }
  return null;
}
