// Plays the game like a person would, through real key and mouse events in headless Chrome, and prints what happened.
// usage: node tools/playtest.mjs [url]

import { openPage, sleep } from './cdp.mjs';

const page = await openPage(process.argv[2] ?? 'http://localhost:8123/');
const state = () => page.eval(`(() => { const g = window.__game, m = g.match; const c = m.controlled; return JSON.stringify({ screen: g.screen, phase: m.phase, score: m.score, t: +m.time.toFixed(1), me: c && { n: c.name, x: Math.round(c.x), y: Math.round(c.y), st: +c.stamina.toFixed(2) }, ball: { x: Math.round(m.ball.x), y: Math.round(m.ball.y), z: Math.round(m.ball.z), owner: m.ball.owner && m.ball.owner.team + ':' + m.ball.owner.name }, stats: m.stats[0] }); })()`);
console.log('title', await state());
await page.key('Enter');
await sleep(3300);
console.log('started', await state());
await page.keyDown('KeyD');
await page.keyDown('ShiftLeft');
await sleep(1200);
console.log('running', await state());
await page.key('Space');
await sleep(400);
console.log('passed', await state());
await page.keyUp('KeyD');
await page.keyUp('ShiftLeft');
await sleep(1500);
console.log('after pass', await state());
// Aim with the mouse at the right goal and shoot.
await page.mouse('mouseMoved', 1140 - 20, 376);
await page.mouse('mousePressed', 1120, 376, 'left');
await sleep(600);
await page.mouse('mouseReleased', 1120, 376, 'left');
await sleep(800);
console.log('after shot', await state());
await sleep(8000);
console.log('later', await state());
await page.screenshot('C:/Users/reza/AppData/Local/Temp/playtest.jpg');
if (page.errors.length) console.error('page errors:', page.errors);
page.close();
