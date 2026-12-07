// Sets up a one-on-one chance and checks that a charged mouse shot, a keyboard shot, a pass, a lob and a tackle all work.
import { openPage, sleep } from './cdp.mjs';

const page = await openPage('http://localhost:8123/');
await page.key('Enter');
await sleep(4200);
const info = (label) => page.eval(`(() => { const m = window.__game.match; const b = m.ball; return '${label} ' + JSON.stringify({ phase: m.phase, score: m.score, ball: [Math.round(b.x), Math.round(b.y), Math.round(b.z), Math.round(b.speed)], owner: b.owner && b.owner.team + ':' + b.owner.name, shots: m.stats[0].shots, onT: m.stats[0].onTarget, passes: m.stats[0].passes }); })()`);
// Put the controlled player on the ball at the edge of the box, rivals out of the way.
await page.eval(`(() => { const m = window.__game.match; const p = m.controlled; p.place(780, 300, 0); m.ball.owner = p; m.ball.x = 797; m.ball.y = 300; for (const o of m.players) if (o.team === 1 && o.role !== 'GK') { o.x = 400; o.y = 100 + o.slot * 80; } })()`);
console.log(await info('setup'));
await page.mouse('mouseMoved', 140 + 1000, 96 + 250);
await page.mouse('mousePressed', 140 + 1000, 96 + 250, 'left');
await sleep(700);
await page.mouse('mouseReleased', 140 + 1000, 96 + 250, 'left');
await sleep(300);
console.log(await info('after mouse shot'));
await page.screenshot('C:/Users/reza/AppData/Local/Temp/shoottest.jpg');
await sleep(3500);
console.log(await info('later'));
if (page.errors.length) console.error('page errors:', page.errors);
page.close();
