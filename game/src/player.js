// A footballer: position, velocity, facing, stamina and the intent (ix, iy, sprint) that a human or the AI sets
// each frame. Movement, stamina and stun are resolved here; ball actions live in actions.js.

import { PHYSICS, STAMINA, PITCH } from './config.js';
import { clamp, turnToward } from './vec.js';

export class Player {
  constructor(team, slot, name, number, role) {
    this.team = team; // team id, 0 or 1
    this.slot = slot; // squad slot, 0 is the keeper
    this.name = name;
    this.number = number;
    this.role = role;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.face = 0;
    this.stamina = 1;
    this.winded = false;
    this.ix = 0;
    this.iy = 0;
    this.sprint = false;
    this.stun = 0;
    this.kickLock = 0; // after kicking, cannot pick the ball up again for a moment
    this.tackleCd = 0;
    this.lunge = 0; // time left in a tackle lunge
    this.holdTime = 0; // how long the carrier has had the ball
    this.think = 0; // AI decision timer
    this.runPhase = 0;
    this.kickAnim = 0;
    this.skill = 1;
  }

  place(x, y, face) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.face = face;
    this.ix = 0;
    this.iy = 0;
    this.sprint = false;
    this.stun = 0;
    this.lunge = 0;
    this.holdTime = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  step(dt, carrying) {
    this.kickLock = Math.max(0, this.kickLock - dt);
    this.tackleCd = Math.max(0, this.tackleCd - dt);
    this.kickAnim = Math.max(0, this.kickAnim - dt);
    let ix = this.ix;
    let iy = this.iy;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }
    let wantSprint = this.sprint && mag > 0.1;
    if (this.winded && this.stamina > STAMINA.unlockAbove) this.winded = false;
    if (this.stamina < STAMINA.lockBelow) this.winded = true;
    if (this.winded) wantSprint = false;
    let top = wantSprint ? PHYSICS.sprintSpeed : PHYSICS.runSpeed;
    top *= 0.78 + 0.22 * this.stamina;
    top *= this.skill;
    if (carrying) top *= PHYSICS.carrySlow;
    if (this.stun > 0) {
      this.stun -= dt;
      top *= 0.25;
    }
    let tx = ix * top;
    let ty = iy * top;
    if (this.lunge > 0) {
      this.lunge -= dt;
      tx = Math.cos(this.face) * PHYSICS.sprintSpeed * 1.5;
      ty = Math.sin(this.face) * PHYSICS.sprintSpeed * 1.5;
    }
    const k = 1 - Math.exp(-PHYSICS.accel * dt);
    this.vx += (tx - this.vx) * k;
    this.vy += (ty - this.vy) * k;
    this.x = clamp(this.x + this.vx * dt, -26, PITCH.w + 26);
    this.y = clamp(this.y + this.vy * dt, -20, PITCH.h + 20);
    const sp = this.speed;
    if (sp > 22 && this.lunge <= 0) this.face = turnToward(this.face, Math.atan2(this.vy, this.vx), 13 * dt);
    this.runPhase += sp * dt * 0.09;
    if (wantSprint && sp > 120) this.stamina -= STAMINA.sprintDrain * dt;
    else this.stamina += (sp < 25 ? STAMINA.idleRegen : STAMINA.walkRegen) * dt;
    this.stamina = clamp(this.stamina, 0, 1);
  }
}

// Keep players from standing inside each other: a soft push along the line between their centres.
export function separatePlayers(players) {
  const min = PHYSICS.playerRadius * 1.8;
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < min) {
        const push = (min - d) * 0.5;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
  }
}
