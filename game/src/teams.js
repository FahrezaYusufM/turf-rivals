// The two clubs: names, kits and squads, plus the five-a-side formation each club lines up in.

export const TEAMS = [
  {
    id: 0,
    name: 'Harbor Foxes',
    short: 'FOX',
    kit: { main: '#f26a21', alt: '#fff1d6', shorts: '#16264a', socks: '#f26a21', keeper: '#7bd36a', pattern: 'hoops' },
    squad: [
      ['Brandt', 1],
      ['Kell', 4],
      ['Osei', 5],
      ['Marlow', 8],
      ['Vega', 9],
    ],
  },
  {
    id: 1,
    name: 'Vale Herons',
    short: 'HER',
    kit: { main: '#1498a8', alt: '#0b2f45', shorts: '#f4f7fb', socks: '#0b2f45', keeper: '#f2d13a', pattern: 'halves' },
    squad: [
      ['Ito', 1],
      ['Lund', 3],
      ['Moreau', 6],
      ['Rask', 10],
      ['Duarte', 11],
    ],
  },
];

// Roles by squad slot. Slot 0 is the keeper.
export const ROLES = ['GK', 'DEF', 'DEF', 'MID', 'FWD'];

// Home spots as fractions of the pitch from the team's own goal (x) and of the pitch height (y),
// when defending deep and when attacking high. Mid and forward y follow the ball in ai.js.
export const FORMATION = [
  { defend: { x: 0.04, y: 0.5 }, attack: { x: 0.05, y: 0.5 } },
  { defend: { x: 0.17, y: 0.3 }, attack: { x: 0.36, y: 0.27 } },
  { defend: { x: 0.17, y: 0.7 }, attack: { x: 0.36, y: 0.73 } },
  { defend: { x: 0.3, y: 0.5 }, attack: { x: 0.58, y: 0.5 } },
  { defend: { x: 0.46, y: 0.5 }, attack: { x: 0.8, y: 0.5 } },
];
