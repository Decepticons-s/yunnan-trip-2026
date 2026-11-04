// 逐帧渲染飞越：node render.mjs <land|port> [起始帧] [结束帧]，帧存到 /tmp/flight/<方向>/
// 加 --keys 只渲染每一站停留时的那一帧，用来先看构图
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert';

// 每两张卡片之间：停留 HOLD 帧、移动 MOVE 帧、再停留 HOLD 帧。改这里要同步 index.html
const UNITS = 9, HOLD = 4, MOVE = 36, PER = 2 * HOLD + MOVE, TOTAL = UNITS * PER + 1;
const frameAt = (s) => {
  const i = Math.min(Math.floor(s), UNITS - 1), u = s - i;
  return i * PER + (u < 0.3 ? u / 0.3 * HOLD : u < 0.7 ? HOLD + (u - 0.3) / 0.4 * MOVE : HOLD + MOVE + (u - 0.7) / 0.3 * HOLD);
};
const sOf = (k) => {
  const i = Math.floor(k / PER), r = k - i * PER;
  return i + (r <= HOLD ? r / HOLD * 0.3 : r <= HOLD + MOVE ? 0.3 + (r - HOLD) / MOVE * 0.4 : 0.7 + (r - HOLD - MOVE) / HOLD * 0.3);
};
for (let k = 0; k < TOTAL; k++) assert(Math.abs(frameAt(sOf(k)) - k) < 1e-9, `frame ${k}`);

const args = process.argv.slice(2), keys = args.includes('--keys');
const [orient = 'land', from = '0', to = String(TOTAL - 1)] = args.filter((a) => a !== '--keys');
const [W, H] = orient === 'port' ? [720, 1280] : [1280, 720];
const list = keys ? Array.from({ length: UNITS + 1 }, (_, i) => i * PER) : Array.from({ length: +to - +from + 1 }, (_, i) => +from + i);
const dir = `/tmp/flight/${orient}${keys ? '-keys' : ''}`; mkdirSync(dir, { recursive: true });

const port = 9500 + (orient === 'port' ? 1 : 0) + (keys ? 2 : 0) + (+from % 97) * 4;
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalP = (expr) => send('Runtime.evaluate', { expression: expr, awaitPromise: true });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: new URL(`render.html?o=${orient}`, import.meta.url).href });
await sleep(3000); await evalP('window.ready');

const t0 = Date.now();
for (const [n, k] of list.entries()) {
  await evalP(`Promise.race([renderAt(${sOf(k)}), new Promise(r => setTimeout(r, 30000))])`);
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  writeFileSync(`${dir}/${String(k).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
  if (n % 20 === 0) console.log(orient, k, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
chrome.kill(); console.log(orient, 'done', list.length, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's'); process.exit(0);
