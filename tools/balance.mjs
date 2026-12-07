// Runs computer-vs-computer matches across seeds and difficulties and prints the average goals and shots, to tune the AI.
import { Match } from '../game/src/match.js';

for (const diff of [0, 1, 2]) {
  let goals = 0;
  let shots = 0;
  let a = 0;
  let b = 0;
  const n = 12;
  for (let seed = 1; seed <= n; seed++) {
    const m = new Match({ humanTeam: -1, difficulty: diff, seed });
    for (let i = 0; i < 60 * 400 && m.phase !== 'fulltime'; i++) m.update(1 / 60, null);
    goals += m.score[0] + m.score[1];
    a += m.score[0];
    b += m.score[1];
    shots += m.stats[0].shots + m.stats[1].shots;
  }
  console.log(`difficulty ${diff}: goals/match ${(goals / n).toFixed(1)} (team0 ${(a / n).toFixed(1)} team1 ${(b / n).toFixed(1)}), shots/match ${(shots / n).toFixed(1)}`);
}
