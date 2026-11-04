// 逐帧渲染一段地形环绕镜头：node render.mjs <片段> [帧数]，帧存到 /tmp/flight/<片段>/，片段定义在 render.html 的 CLIPS
// 加 --keys 只渲染首尾两帧，用来先看构图
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2), keys = args.includes('--keys');
const [clip = 'nanjiluo', count = '120'] = args.filter((a) => a !== '--keys');
const [W, H] = [1280, 720];
const list = keys ? [0, +count - 1] : Array.from({ length: +count }, (_, i) => i);
const dir = `/tmp/flight/${clip}${keys ? '-keys' : ''}`; mkdirSync(dir, { recursive: true });

const port = 9500 + (keys ? 1 : 0);
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalP = (expr) => send('Runtime.evaluate', { expression: expr, awaitPromise: true });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: new URL(`render.html?clip=${clip}`, import.meta.url).href });
await sleep(3000); await evalP('window.ready');

const t0 = Date.now();
for (const [n, k] of list.entries()) {
  await evalP(`Promise.race([renderAt(${k / (+count - 1)}), new Promise(r => setTimeout(r, 30000))])`);
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  writeFileSync(`${dir}/${String(k).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
  if (n % 20 === 0) console.log(clip, k, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
chrome.kill(); console.log(clip, 'done', list.length, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's'); process.exit(0);
