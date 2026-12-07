// Poses used to take the README/screenshot renders: ?shot=title | play | goal | end plays the real match code
// (computer vs computer, fixed seed) forward to an interesting moment and freezes the picture there.

const FPS_STEP = 1 / 60;

function simulate(match, seconds, crowd, effects, stopWhen) {
  const steps = Math.floor(seconds / FPS_STEP);
  for (let i = 0; i < steps; i++) {
    match.update(FPS_STEP, null);
    crowd.update(FPS_STEP, match, match.events);
    effects.onEvents(match.events, match.ball);
    effects.update(FPS_STEP, match.ball);
    if (stopWhen && stopWhen(match)) return true;
  }
  return false;
}

// After a computer-only pose, the person takes over the Foxes again.
function handBackToHuman(match) {
  match.humanTeam = 0;
  match.autoSwitch();
}

export function poseShot(name, state, { crowd, effects, Match, seed }) {
  const match = new Match({ humanTeam: -1, difficulty: 1, seed });
  state.match = match;
  state.screen = 'match';
  if (name === 'title') {
    state.match = new Match({ humanTeam: -1, difficulty: 1, seed });
    state.screen = 'title';
    simulate(state.match, 14, crowd, effects);
  } else if (name === 'play') {
    // Let the computer play both sides until the ball is in a lively attacking position.
    simulate(match, 400, crowd, effects, (m) => m.phase === 'play' && m.time > 20 && !m.ball.owner && m.ball.speed > 420 && m.ball.z > 14 && Math.min(m.ball.x, 1000 - m.ball.x) < 230 && m.players.filter((p) => Math.hypot(p.x - m.ball.x, p.y - m.ball.y) < 190).length >= 4);
    handBackToHuman(match);
  } else if (name === 'goal') {
    simulate(match, 200, crowd, effects, (m) => m.phase === 'goal' && m.phaseTimer < 2.7);
    handBackToHuman(match);
  } else if (name === 'end') {
    simulate(match, 400, crowd, effects, (m) => m.phase === 'fulltime');
    handBackToHuman(match);
  }
}
