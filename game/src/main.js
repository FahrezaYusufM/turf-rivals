// Entry point: owns the canvas, the game loop and the screen flow (title -> match -> full-time -> title).
// A computer-vs-computer demo plays behind the title screen. URL params: ?shot=... pose a screenshot, ?seed=N, ?demo=1.

import { VIEW } from './config.js';
import { Input } from './input.js';
import { Match } from './match.js';
import { buildStadium } from './stadium.js';
import { Crowd } from './crowd.js';
import { Effects } from './effects.js';
import { Sound } from './audio.js';
import { drawScene } from './scene.js';
import { drawTitle, drawPause } from './screens.js';
import { poseShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;

const stadium = buildStadium();
const input = new Input(canvas);
const sound = new Sound();
const crowd = new Crowd();
const effects = new Effects();

const state = {
  screen: 'title', // title | match | paused
  difficulty: 1,
  match: new Match({ humanTeam: -1, difficulty: 1, seed }),
  time: 0,
};

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.width = Math.round(VIEW.w * scale * dpr);
  canvas.height = Math.round(VIEW.h * scale * dpr);
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function startMatch() {
  state.match = new Match({ humanTeam: 0, difficulty: state.difficulty, seed: seed + Math.floor(performance.now()) % 1000 });
  state.screen = 'match';
  crowd.excitement = 0.2;
}

function backToTitle() {
  state.match = new Match({ humanTeam: -1, difficulty: state.difficulty, seed });
  state.screen = 'title';
}

function handleMenuKeys() {
  const wantsStart = input.wasPressed('Enter', 'NumpadEnter') || input.buttons.leftPressed;
  if (state.screen === 'title') {
    if (input.wasPressed('ArrowLeft')) state.difficulty = Math.max(0, state.difficulty - 1);
    if (input.wasPressed('ArrowRight')) state.difficulty = Math.min(2, state.difficulty + 1);
    for (const [i, key] of ['Digit1', 'Digit2', 'Digit3'].entries()) if (input.wasPressed(key)) state.difficulty = i;
    if (wantsStart) startMatch();
  } else if (state.screen === 'match') {
    if (input.wasPressed('KeyP', 'Escape')) state.screen = 'paused';
    if (state.match.phase === 'fulltime') {
      if (input.wasPressed('Enter', 'NumpadEnter')) startMatch();
      if (input.wasPressed('KeyT')) backToTitle();
    }
  } else if (state.screen === 'paused') {
    if (input.wasPressed('KeyP', 'Escape')) state.screen = 'match';
    if (input.wasPressed('KeyT')) backToTitle();
  }
  if (input.wasPressed('KeyM')) sound.toggleMute();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (input.down.size || input.buttons.left || input.pressed.size) sound.unlock();
  handleMenuKeys();
  const running = state.screen !== 'paused';
  const match = state.match;
  if (running) {
    // A fixed 1/120 s step keeps the physics steady however fast the display refreshes.
    let left = dt;
    while (left > 1e-6) {
      const step = Math.min(left, 1 / 120);
      match.update(step, state.screen === 'match' ? input : null);
      crowd.update(step, match, match.events);
      effects.onEvents(match.events, match.ball);
      effects.update(step, match.ball);
      sound.handle(match.events);
      left -= step;
    }
    sound.setCrowd(crowd.excitement, crowd.cheer);
  }
  drawScene(ctx, stadium, crowd, effects, match, state.time, state.screen !== 'title');
  if (state.screen === 'title') drawTitle(ctx, state, state.time);
  if (state.screen === 'paused') drawPause(ctx);
  input.endFrame(dt);
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) poseShot(shot, state, { crowd, effects, Match, seed });
requestAnimationFrame(frame);
window.__game = state; // handy for tests and screenshots
