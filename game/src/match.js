// The match: players, ball, score, clock and the phase machine (kickoff, play, goal, half-time, full-time).
// It is a pure simulation: main.js feeds it time and input, and reads `events` to drive sound and the crowd.

import { PITCH, PHYSICS, MATCH, DIFFICULTY } from './config.js';
import { TEAMS, ROLES, FORMATION } from './teams.js';
import { Player, separatePlayers } from './player.js';
import { Ball } from './ball.js';
import { judgeBall } from './rules.js';
import { runAI } from './ai.js';
import { applyHumanInput } from './controller.js';
import { resolveTackle } from './actions.js';
import { clamp, dist, makeRandom } from './vec.js';

const emptyStats = () => ({ shots: 0, onTarget: 0, passes: 0, tackles: 0, saves: 0, possession: 0 });

export class Match {
  // humanTeam: 0 or 1 for the side the person plays, or -1 when both sides are computer-driven (the demo).
  constructor({ humanTeam = 0, difficulty = 1, seed = 7 } = {}) {
    this.humanTeam = humanTeam;
    this.difficulty = DIFFICULTY[difficulty];
    this.rand = makeRandom(seed);
    this.dir = [1, -1]; // team 0 attacks right, team 1 attacks left; swapped at half-time
    this.ball = new Ball();
    this.players = [];
    for (const team of TEAMS) {
      team.squad.forEach(([name, number], slot) => this.players.push(new Player(team.id, slot, name, number, ROLES[slot])));
    }
    this.score = [0, 0];
    this.stats = [emptyStats(), emptyStats()];
    this.events = [];
    this.period = 0; // 0 first half, 1 second half, 2 golden-goal extra time
    this.periodTime = 0;
    this.time = 0;
    this.phase = 'kickoff';
    this.phaseTimer = MATCH.kickoffCountdown;
    this.restartLock = 0;
    this.restartKind = null;
    this.teamInPossession = -1;
    this.controlled = null;
    this.switchLock = 0;
    this.charge = 0;
    this.aim = null;
    this.lastGoal = null;
    this.goalLog = [];
    this.result = null;
    this.kickoffTeam = 0;
    this.setupKickoff(0);
  }

  goalX(team) {
    return this.dir[team] > 0 ? PITCH.w : 0;
  }

  ownGoalX(team) {
    return this.dir[team] > 0 ? 0 : PITCH.w;
  }

  get periodLength() {
    return this.period === 2 ? MATCH.extraSeconds : MATCH.halfSeconds;
  }

  // The match clock as a football minute: 0 to 45 in the first half, 45 to 90 in the second, 90 to 105 in extra time.
  get minute() {
    const span = this.period === 2 ? 15 : MATCH.halfMinutes;
    const base = this.period * MATCH.halfMinutes;
    return base + clamp(this.periodTime / this.periodLength, 0, 1) * span;
  }

  setControlled(p) {
    if (this.humanTeam < 0) return;
    this.controlled = p;
    this.switchLock = 0.35;
  }

  // Move control to the human team's field player nearest the ball (other than the current one).
  switchPlayer() {
    if (this.humanTeam < 0) return;
    let best = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.team !== this.humanTeam || p.role === 'GK' || p === this.controlled) continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) this.setControlled(best);
  }

  setupKickoff(kickTeam) {
    this.kickoffTeam = kickTeam;
    this.ball.reset(PITCH.w / 2, PITCH.cy);
    for (const p of this.players) {
      const dir = this.dir[p.team];
      const slot = FORMATION[p.slot];
      let fx = slot.defend.x;
      if (p.role === 'FWD') fx = 0.4;
      if (p.role === 'MID') fx = 0.28;
      const x = this.ownGoalX(p.team) + dir * PITCH.w * fx;
      const y = PITCH.h * slot.defend.y + (p.role === 'MID' ? 0 : 0);
      p.place(x, y, dir > 0 ? 0 : Math.PI);
      p.stamina = Math.min(1, p.stamina + 0.35);
    }
    const kicker = this.players.find((p) => p.team === kickTeam && p.role === 'FWD');
    const dir = this.dir[kickTeam];
    kicker.place(PITCH.w / 2 - dir * 16, PITCH.cy, dir > 0 ? 0 : Math.PI);
    this.ball.owner = kicker;
    this.ball.lastTouch = kicker;
    this.ball.x = kicker.x + dir * 18;
    this.ball.y = kicker.y;
    this.teamInPossession = kickTeam;
    if (this.humanTeam >= 0) this.setControlled(kicker.team === this.humanTeam ? kicker : this.players.find((p) => p.team === this.humanTeam && p.role === 'FWD'));
    this.charge = 0;
  }

  // A throw-in, corner or goal kick: the nearest player of the restarting team takes it with the ball in hand.
  setupRestart(out) {
    const ball = this.ball;
    const mates = this.players.filter((p) => p.team === out.team && (out.restart === 'goalkick' ? p.role === 'GK' : p.role !== 'GK'));
    let taker = mates[0];
    let bestD = Infinity;
    for (const p of mates) {
      const d = dist(p.x, p.y, out.x, out.y);
      if (d < bestD) {
        bestD = d;
        taker = p;
      }
    }
    const inward = out.y < 8 ? 1 : out.y > PITCH.h - 8 ? -1 : 0;
    const face = out.restart === 'goalkick' ? (this.dir[out.team] > 0 ? 0 : Math.PI) : inward > 0 ? Math.PI / 2 : inward < 0 ? -Math.PI / 2 : this.dir[out.team] > 0 ? 0 : Math.PI;
    let px = out.x;
    let py = out.y;
    if (out.restart === 'throwin') py -= inward * 14;
    if (out.restart === 'corner') {
      px += out.x < PITCH.w / 2 ? -6 : 6;
      py += out.y < PITCH.cy ? -6 : 6;
    }
    taker.place(px, py, face);
    ball.reset(px + Math.cos(face) * 17, py + Math.sin(face) * 17);
    ball.owner = taker;
    ball.lastTouch = taker;
    this.teamInPossession = out.team;
    this.restartLock = MATCH.restartHold;
    this.restartKind = out.restart;
    this.restartSpot = { x: px, y: py, team: out.team };
    if (out.team === this.humanTeam) this.setControlled(taker);
    this.events.push({ type: 'whistle', short: true });
    this.events.push({ type: 'restart', kind: out.restart, team: out.team });
  }

  startGoal(scoringTeam) {
    this.score[scoringTeam] += 1;
    const scorer = this.ball.lastTouch;
    this.lastGoal = { team: scoringTeam, scorer: scorer ? scorer.name : '?', minute: Math.floor(this.minute) + 1, own: scorer ? scorer.team !== scoringTeam : false };
    this.goalLog.push(this.lastGoal);
    this.phase = 'goal';
    this.phaseTimer = MATCH.goalPause;
    this.events.push({ type: 'goal', team: scoringTeam, x: this.ball.x, y: this.ball.y });
    this.charge = 0;
  }

  endPeriod() {
    this.events.push({ type: 'whistle', long: true });
    if (this.period === 0) {
      this.phase = 'halftime';
      this.phaseTimer = 3.6;
    } else if (this.period === 1 && this.score[0] === this.score[1]) {
      this.phase = 'extra';
      this.phaseTimer = 3.2;
    } else this.finish();
  }

  finish() {
    this.phase = 'fulltime';
    const [a, b] = this.score;
    this.result = a === b ? 'draw' : a > b ? TEAMS[0].short : TEAMS[1].short;
    this.events.push({ type: 'fulltime' });
  }

  beginNextPeriod() {
    this.period += 1;
    this.periodTime = 0;
    if (this.period === 1) this.dir = [-1, 1];
    this.setupKickoff(this.period === 1 ? 1 : (this.kickoffTeam + 1) % 2);
    this.phase = 'kickoff';
    this.phaseTimer = MATCH.kickoffCountdown;
  }

  update(dt, input) {
    this.events.length = 0;
    this.time += dt;
    this.switchLock = Math.max(0, this.switchLock - dt);
    if (this.phase === 'halftime' || this.phase === 'extra') {
      this.phaseTimer -= dt;
      this.idlePlayers(dt);
      if (this.phaseTimer <= 0) this.beginNextPeriod();
      return;
    }
    if (this.phase === 'fulltime') {
      this.idlePlayers(dt);
      return;
    }
    if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      this.idlePlayers(dt);
      if (this.phaseTimer <= 0) {
        this.phase = 'play';
        this.restartLock = MATCH.kickoffHold;
        this.restartKind = null;
        this.restartSpot = { x: PITCH.w / 2, y: PITCH.cy, team: this.kickoffTeam };
        this.events.push({ type: 'whistle', short: false });
      }
      return;
    }
    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      this.ball.step(dt);
      this.idlePlayers(dt, true);
      if (this.phaseTimer <= 0) {
        if (this.period === 2) {
          this.finish();
          return;
        }
        this.setupKickoff(1 - this.lastGoal.team);
        this.phase = 'kickoff';
        this.phaseTimer = MATCH.kickoffCountdown;
      }
      return;
    }
    this.playFrame(dt, input);
  }

  idlePlayers(dt, celebrate = false) {
    for (const p of this.players) {
      p.ix = p.iy = 0;
      p.sprint = false;
      p.step(dt, false);
      if (celebrate && this.lastGoal && p.team === this.lastGoal.team) p.celebrate = (p.celebrate || 0) + dt;
      else p.celebrate = 0;
    }
    if (this.phase === 'kickoff') this.ball.step(dt);
  }

  playFrame(dt, input) {
    const ball = this.ball;
    this.periodTime += dt;
    this.restartLock = Math.max(0, this.restartLock - dt);
    if (this.humanTeam >= 0 && input) applyHumanInput(this, input, dt);
    runAI(this, dt);
    for (const p of this.players) p.step(dt, ball.owner === p);
    separatePlayers(this.players);
    this.keepKeepersOnPitch();
    this.keepRestartClear();
    this.resolveLunges();
    this.resolvePickups();
    ball.step(dt);
    this.updatePossession(dt);
    this.autoSwitch();
    if (ball.hitPost) {
      ball.hitPost = false;
      this.events.push({ type: 'post', x: ball.x, y: ball.y });
    }
    const verdict = judgeBall(this);
    if (verdict) {
      if (verdict.type === 'goal') this.startGoal(verdict.team);
      else this.setupRestart(verdict);
      return;
    }
    if (this.periodTime >= this.periodLength) this.endPeriod();
  }

  // A keeper never walks the ball over his own line: he stays a body-length in front of it and faces the field.
  keepKeepersOnPitch() {
    for (const p of this.players) {
      if (p.role !== 'GK') continue;
      const dir = this.dir[p.team];
      const line = this.ownGoalX(p.team);
      if ((p.x - line) * dir < 14) p.x = line + dir * 14;
      if (this.ball.owner === p) p.face = dir > 0 ? 0 : Math.PI;
    }
  }

  // While a restart is being taken, rivals stay back from the taker.
  keepRestartClear() {
    if (this.restartLock <= 0 || !this.restartSpot) return;
    const s = this.restartSpot;
    for (const p of this.players) {
      if (p.team === s.team) continue;
      const d = dist(p.x, p.y, s.x, s.y);
      if (d < 90 && d > 0) {
        p.x += ((p.x - s.x) / d) * (90 - d) * 0.2;
        p.y += ((p.y - s.y) / d) * (90 - d) * 0.2;
      }
    }
  }

  resolveLunges() {
    const carrier = this.ball.owner;
    if (!carrier || this.restartLock > 0) return;
    for (const p of this.players) {
      if (p.lunge > 0 && !p.lungeSpent && p.team !== carrier.team && dist(p.x, p.y, carrier.x, carrier.y) < PHYSICS.playerRadius * 2 + 7) {
        resolveTackle(this, p, carrier);
        break;
      }
    }
  }

  resolvePickups() {
    const ball = this.ball;
    if (ball.owner) return;
    const reach = PHYSICS.playerRadius + PHYSICS.ballRadius + 3;
    const speed = ball.speed;
    const candidates = this.players.filter((p) => p.kickLock <= 0 && p.stun <= 0 && dist(p.x, p.y, ball.x, ball.y) < (p.role === 'GK' ? reach + 10 : reach));
    candidates.sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    for (const p of candidates) {
      if (p.role === 'GK') {
        const skill = p.team === this.humanTeam ? 0.85 : this.difficulty.keeper;
        if (ball.z > 30) continue;
        if (speed < 330 + 300 * skill) {
          ball.owner = p;
          ball.passTarget = null;
          p.holdTime = 0;
          if (speed > 240) {
            this.stats[p.team].saves += 1;
            this.events.push({ type: 'save', team: p.team, x: ball.x, y: ball.y });
          }
          return;
        }
        const side = ball.y < p.y ? -1 : 1;
        ball.launch(p, -ball.vx * 0.3 + (this.rand() - 0.5) * 60, side * (120 + this.rand() * 120), 90);
        p.kickLock = 0.4;
        this.stats[p.team].saves += 1;
        this.events.push({ type: 'save', team: p.team, x: ball.x, y: ball.y });
        return;
      }
      if (ball.z > PHYSICS.pickupHeight) continue;
      if (speed < PHYSICS.pickupSpeed) {
        ball.owner = p;
        ball.passTarget = null;
        p.holdTime = 0;
        return;
      }
      // Too hot to handle: the ball ricochets off the player.
      ball.launch(p, -ball.vx * 0.35 + (this.rand() - 0.5) * 120, -ball.vy * 0.35 + (this.rand() - 0.5) * 120, 60);
      p.kickLock = 0.25;
      this.events.push({ type: 'block', x: ball.x, y: ball.y });
      return;
    }
  }

  updatePossession(dt) {
    const ball = this.ball;
    const owner = ball.owner || (ball.speed < 260 ? null : ball.lastTouch);
    if (ball.owner) this.teamInPossession = ball.owner.team;
    else if (ball.lastTouch && ball.speed > 80) this.teamInPossession = ball.lastTouch.team;
    if (owner) this.stats[owner.team].possession += dt;
    if (ball.owner) ball.owner.holdTime += dt;
  }

  // The human's marker follows the ball: onto the carrier when their side has it, otherwise onto the nearest player.
  autoSwitch() {
    if (this.humanTeam < 0) return;
    const ball = this.ball;
    if (ball.owner && ball.owner.team === this.humanTeam) {
      if (this.controlled !== ball.owner) this.setControlled(ball.owner);
      return;
    }
    if (this.switchLock > 0) return;
    const cur = this.controlled;
    let best = cur;
    let bestD = cur ? dist(cur.x, cur.y, ball.x, ball.y) - 26 : Infinity;
    for (const p of this.players) {
      if (p.team !== this.humanTeam || p.role === 'GK') continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best !== cur) this.setControlled(best);
  }
}
