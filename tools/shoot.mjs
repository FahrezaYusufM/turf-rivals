// Takes a screenshot of the running game: a real render of the game's own code at 1280x720, saved as a JPEG.
// usage: node tools/shoot.mjs <url> <out.jpg> [waitMs] [quality]

import { openPage, sleep } from './cdp.mjs';

const [url, out, waitMs = '1500', quality = '86'] = process.argv.slice(2);
const page = await openPage(url);
await sleep(Number(waitMs));
await page.screenshot(out, Number(quality));
if (page.errors.length) console.error('page errors:', page.errors);
page.close();
console.log('saved', out);
