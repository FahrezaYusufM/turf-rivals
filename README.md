# turf-rivals

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/FahrezaYusufM/turf-rivals/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/FahrezaYusufM/turf-rivals/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Turf Rivals** is an original five-a-side football game for the desktop browser: Harbor Foxes against Vale Herons on a floodlit pitch with a roaring crowd. Static files, no build step, no network.

- Two halves with a live clock, half-time and full-time cards with stats, and golden-goal extra time if it is level.
- Passes travel along the grass and lobs rise and drop; a shot charges (hold the button) and lifts with power; the keeper dives and parries; posts ring.
- Stamina matters: sprinting drains it, tired legs are slower. Press the carrier, cover goal-side, and make support runs.
- Throw-ins, corners and goal kicks, nets that ripple, a crowd that jumps with the ball, synthesised sound (no audio files).
- Three difficulties, and a computer-vs-computer demo behind the title screen.

## Controls

| Action | Keys |
| --- | --- |
| Run / sprint | WASD or arrows / Shift |
| Pass | Space |
| Lob | C or right click |
| Shoot | hold F or left click, release; aim with the mouse |
| Tackle / press | X |
| Switch player | Q |
| Pause / mute | P or Esc / M |

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # the make.fun hand-in
```

Source layout under `game/src/`: `match.js` (rules and phases), `ai.js`, `actions.js`, `controller.js`, `ball.js`, `player.js`, `rules.js`, `stadium.js`, `crowd.js`, `sprites.js`, `goals.js`, `effects.js`, `hud.js`, `screens.js`, `audio.js`, `scene.js`, `main.js`. `tools/` holds the Chrome-driven screenshot and playtest scripts.
