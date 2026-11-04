// 渲染首屏底图的三层：node render.mjs [查询串] → /tmp/map/{land,sea,elev}.png 和 where.json（各地名在图上的百分比位置），再跑 compose.sh 合成
// 查询串可调 lon、lat、z，例如 node render.mjs 'z=8.3'
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [query = ''] = process.argv.slice(2).filter((a) => a !== '--ref'), [W, H] = [2400, 1500], port = 9510;
mkdirSync('/tmp/map', { recursive: true });
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalP = async (expr) => { const d = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (!d.result || d.result.exceptionDetails) throw new Error(JSON.stringify(d.error || d.result.exceptionDetails)); return d.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
// 加 --ref 只渲染核对用的标准地图 /tmp/map/ref.png
const modes = process.argv.includes('--ref') ? ['ref'] : ['land', 'sea', 'elev'];
for (const mode of modes) {
  await send('Page.navigate', { url: new URL(`map.html?mode=${mode}&${query}`, import.meta.url).href });
  await sleep(500);
  for (let i = 0; i < 100 && !(await evalP('!!window.ready').catch(() => false)); i++) await sleep(200);
  await evalP('window.ready.then(() => 1)'); await sleep(1500);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`/tmp/map/${mode}.png`, Buffer.from(r.result.data, 'base64'));
}
writeFileSync('/tmp/map/where.json', JSON.stringify(await evalP('where()')));
chrome.kill(); console.log('ok /tmp/map/'); process.exit(0);
