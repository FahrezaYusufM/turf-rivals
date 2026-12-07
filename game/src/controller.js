// Turns the human's keys and mouse into intent and actions for the player they steer.
// Move: WASD or arrows. Sprint: Shift. Pass: Space. Lob: C or right click. Shoot: hold F or left click, release to
// strike. Tackle: X or right click without the ball. Switch player: Q (Space also switches when you are not on the ball).

import { VIEW, PITCH } from './config.js';
import { clamp } from './vec.js';
import { passBall, shootBall, startTackle } from './actions.js';

export const CHARGE_SECONDS = 0.85;

function aimPoint(match, input, p) {
  if (input.mouseAiming) {
    return { x: input.mouse.x - VIEW.ox, y: input.mouse.y - VIEW.oy };
  }
  // Keyboard aiming: toward the far-side corner of the goal if facing that way, otherwise along the facing line.
  const goalX = match.goalX(p.team);
  const toGoal = Math.atan2(PITCH.cy - p.y, goalX - p.x);
  const facing = Math.abs(Math.atan2(Math.sin(p.face - toGoal), Math.cos(p.face - toGoal)));
  if (facing < 1.1) {
    const side = Math.abs(p.iy) > 0.25 ? Math.sign(p.iy) : p.y < PITCH.cy ? 1 : -1;
    return { x: goalX, y: PITCH.cy + side * (PITCH.goalHalf - 18) };
  }
  return { x: p.x + Math.cos(p.face) * 300, y: p.y + Math.sin(p.face) * 300 };
}

export function applyHumanInput(match, input, dt) {
  const p = match.controlled;
  if (!p) return;
  let ix = 0;
  let iy = 0;
  if (input.isDown('KeyA', 'ArrowLeft')) ix -= 1;
  if (input.isDown('KeyD', 'ArrowRight')) ix += 1;
  if (input.isDown('KeyW', 'ArrowUp')) iy -= 1;
  if (input.isDown('KeyS', 'ArrowDown')) iy += 1;
  p.ix = ix;
  p.iy = iy;
  p.sprint = input.isDown('ShiftLeft', 'ShiftRight');
  if (input.wasPressed('KeyQ')) match.switchPlayer();

  const ball = match.ball;
  const carrying = ball.owner === p;
  const aim = aimPoint(match, input, p);
  const aimAngle = Math.atan2(aim.y - p.y, aim.x - p.x);

  if (carrying) {
    if (input.wasPressed('Space', 'KeyJ')) passBall(match, p, ix || iy ? Math.atan2(iy, ix) : input.mouseAiming ? aimAngle : p.face, false);
    else if (input.wasPressed('KeyC') || input.buttons.rightPressed) passBall(match, p, input.mouseAiming ? aimAngle : ix || iy ? Math.atan2(iy, ix) : p.face, true);
    if (input.buttons.leftPressed || input.wasPressed('KeyF')) match.charge = 0.001;
    if (match.charge > 0) {
      const held = input.buttons.left || input.isDown('KeyF');
      if (held) match.charge = clamp(match.charge + dt / CHARGE_SECONDS, 0, 1);
      else {
        shootBall(match, p, aim.x, aim.y, Math.max(0.25, match.charge));
        match.charge = 0;
      }
    }
  } else {
    match.charge = 0;
    if (input.wasPressed('KeyX') || input.buttons.rightPressed) startTackle(match, p);
    if (input.wasPressed('Space')) match.switchPlayer();
  }
  match.aim = aim;
}
