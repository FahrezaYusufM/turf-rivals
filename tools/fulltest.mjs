// Plays a whole match with scripted human input (pass, lob, tackle, shots) and checks that half-time and full-time arrive.
import { openPage, sleep } from './cdp.mjs';

const page = await openPage('http://localhost:8123/');
const snap = () => page.eval(`(() => { const m = window.__game.match; return JSON.stringify({ phase: m.phase, period: m.period, min: +m.minute.toFixed(1), score: m.score, st0: m.stats[0], dir: m.dir }); })()`);
await page.key('Enter');
let seenHalf = false;
let seenFull = false;
for (let i = 0; i < 400; i++) {
  const s = JSON.parse(await snap());
  if (s.phase === 'halftime' && !seenHalf) {
    seenHalf = true;
    console.log('HALF TIME', JSON.stringify(s));
    await page.screenshot('C:/Users/reza/AppData/Local/Temp/halftime.jpg');
  }
  if (s.phase === 'fulltime') {
    seenFull = true;
    console.log('FULL TIME', JSON.stringify(s));
    break;
  }
  // Scripted "human": run at the ball side, pass, tackle, lob and shoot at random intervals.
  const pick = ['KeyD', 'KeyA', 'KeyW', 'KeyS'][i % 4];
  await page.keyDown(pick);
  await page.keyDown('ShiftLeft');
  await sleep(300);
  await page.keyUp(pick);
  await page.keyUp('ShiftLeft');
  if (i % 3 === 0) await page.key('Space');
  if (i % 5 === 0) await page.key('KeyX');
  if (i % 7 === 0) await page.key('KeyC');
  if (i % 4 === 1) {
    await page.keyDown('KeyF');
    await sleep(400);
    await page.keyUp('KeyF');
  }
  if (i % 9 === 0) await page.key('KeyQ');
}
console.log('halftime seen', seenHalf, 'fulltime seen', seenFull);
await page.screenshot('C:/Users/reza/AppData/Local/Temp/fulltest-end.jpg');
if (page.errors.length) console.error('page errors:', page.errors);
page.close();
