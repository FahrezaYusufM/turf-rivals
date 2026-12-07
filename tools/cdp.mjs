// A minimal Chrome DevTools Protocol client (Node 22, no dependencies): opens headless Chrome at 1280x720,
// loads a page, and lets scripts evaluate code, send keys and mouse input, and capture JPEG screenshots.

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export { sleep };

export async function openPage(url) {
  const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const port = 9300 + Math.floor(Math.random() * 600);
  const profile = mkdtempSync(join(tmpdir(), 'cdp-'));
  const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,720', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 80 && !target; i++) {
    await sleep(250);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      target = list.find((t) => t.type === 'page');
    } catch {}
  }
  if (!target) throw new Error('Chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg);
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((res) => {
    const n = ++id;
    pending.set(n, res);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(800);
  const page = {
    errors,
    send,
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'eval failed');
      return r.result?.result?.value;
    },
    async key(code, holdMs = 60) {
      const keyName = code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code.replace('Shift', 'Shift');
      const common = { code, key: keyName, windowsVirtualKeyCode: code === 'Enter' ? 13 : code === 'Space' ? 32 : code.startsWith('Key') ? code.charCodeAt(3) : code.startsWith('Shift') ? 16 : 0 };
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...common });
      await sleep(holdMs);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...common });
    },
    async keyDown(code) {
      const keyName = code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: keyName, windowsVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : code.startsWith('Shift') ? 16 : 0 });
    },
    async keyUp(code) {
      const keyName = code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : code.startsWith('Shift') ? 16 : 0 });
    },
    async mouse(type, x, y, button = 'none') {
      await send('Input.dispatchMouseEvent', { type, x, y, button, buttons: type === 'mouseReleased' || button === 'none' ? 0 : button === 'left' ? 1 : 2, clickCount: type === 'mousePressed' ? 1 : 0 });
    },
    async screenshot(path, quality = 86) {
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality });
      writeFileSync(path, Buffer.from(shot.result.data, 'base64'));
    },
    close() {
      ws.close();
      proc.kill();
    },
  };
  return page;
}
