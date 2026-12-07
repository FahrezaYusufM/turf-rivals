// Shared constants: pitch geometry, physics tuning, match timing and difficulty presets.
// World units are pixels of the logical 1280x720 canvas; the pitch sits inside VIEW with stands around it.

export const VIEW = { w: 1280, h: 720, ox: 140, oy: 96 };

export const PITCH = {
  w: 1000,
  h: 560,
  goalHalf: 78, // half the goal mouth, so the mouth is 156 wide
  goalDepth: 34, // how far the net reaches behind the goal line
  barHeight: 46, // ball height above which a shot sails over the bar
  boxW: 150,
  boxH: 300,
  sixW: 56,
  sixH: 170,
  spotX: 104,
  circleR: 72,
  cornerR: 14,
};
PITCH.cy = PITCH.h / 2;

export const PHYSICS = {
  gravity: 900,
  rollDrag: 0.9, // exponential slowdown of a rolling ball, per second
  airDrag: 0.12,
  bounce: 0.55,
  playerRadius: 15,
  ballRadius: 6.5,
  runSpeed: 150,
  sprintSpeed: 216,
  accel: 11,
  carrySlow: 0.93,
  pickupSpeed: 400, // fastest ball a field player can bring under control
  pickupHeight: 17,
};

export const MATCH = {
  halfSeconds: 75, // real seconds per half
  halfMinutes: 45, // what the clock shows at the end of a half
  extraSeconds: 30, // golden-goal extra time when the score is level
  kickoffCountdown: 2.6,
  goalPause: 3.2,
  restartHold: 0.9,
  kickoffHold: 1.8, // the kicking side may play the ball before rivals close in
};

export const STAMINA = {
  sprintDrain: 0.2,
  walkRegen: 0.07,
  idleRegen: 0.16,
  lockBelow: 0.12,
  unlockAbove: 0.3,
  shotCost: 0.05,
  tackleCost: 0.07,
};

export const DIFFICULTY = [
  { name: 'Rookie', speed: 0.86, react: 0.5, shootChance: 0.5, keeper: 0.6, tackle: 0.35, aim: 0.16 },
  { name: 'Pro', speed: 0.94, react: 0.75, shootChance: 0.8, keeper: 0.8, tackle: 0.5, aim: 0.1 },
  { name: 'Legend', speed: 1.0, react: 1.0, shootChance: 0.9, keeper: 1.0, tackle: 0.6, aim: 0.08 },
];
