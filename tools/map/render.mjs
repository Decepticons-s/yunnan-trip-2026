// 渲染首屏底图：卫星图铺在三维地形上、斜着看（像航拍），路线不画进图里，由页面按导出的坐标用 SVG 画。
// node render.mjs [名字…]      渲染 SHOTS 里的几张（默认全部）→ /tmp/map/<名字>.png 和 .json，再调 grade.sh 加雾、压成 assets/hero-<名字>.webp，
//                              最后把各点位置和路线坐标写进 index.html 里 <map-data> 那一段
// node render.mjs nw --ref     只渲染核对用的标准地图（同一机位、带地名）到 /tmp/map/nw-ref.png
// 需要 google-chrome、ImageMagick、ffmpeg、node 22+；地名表在 places.mjs，路线在 route.geojson（route.mjs 生成）
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { P } from './places.mjs';

const HERE = new URL('.', import.meta.url), ROOT = new URL('../../', import.meta.url);
// 每张图：视图、画布、起始机位，keys 这些点（有标签的）自动取景到 box（画面百分比 [左, 右, 上, 下]）里。
// 横图、竖图的 box 两个视图共用（全程横图的框在共用框里面，往右上收了一点），所以首屏 CSS 里 .map 的大小和位置不分视图；改 box 要同步改 CSS 里的这几个数
const NW = ['lijiang', 'hutiaoxia', 'xgll', 'feilaisi', 'yubeng', 'nanjiluo', 'badi', 'kawagebo', 'yulong', 'lijiang>kunming', 'xgll>chengdu'];
const ALL = ['hangzhou', 'kunming', 'lijiang', 'hutiaoxia', 'xgll', 'feilaisi', 'yubeng', 'nanjiluo', 'chengdu', 'kawagebo'];
const SHOTS = {
  // 宽屏：往北偏东 20° 看，路线从右下的丽江斜着走到左上的梅里雪山
  nw: { view: 'nw', size: [2400, 1500], cam: 'lon=99.81&lat=27.38&z=8.6&pitch=64&bearing=20&fov=50&ex=2.6', keys: NW, box: [22, 70, 38, 67], out: [2400, 55, 0.76] },
  // 手机竖屏：往西北看，路线从下往上走进雪山
  'nw-m': { view: 'nw', size: [1200, 1800], cam: 'lon=99.81&lat=27.47&z=9.04&pitch=64&bearing=325&fov=55&ex=2.6&ks=30&cs=30', keys: NW, box: [26, 74, 30, 78], out: [1080, 55] },
  // 全程：往东北看，杭州在地平线附近，去程、回程两条航线在那里汇合。云南这段落在框的下沿，框往右上收一点，让开左下角的切换按钮和图例
  all: { view: 'all', size: [2400, 1500], cam: 'lon=106.5&lat=27.6&z=5.9&pitch=62&bearing=60&fov=50&ex=4&globe=1', keys: ALL, box: [30, 70, 38, 62], out: [2400, 55, 0.76] },
  'all-m': { view: 'all', size: [1200, 1800], cam: 'lon=106.5&lat=28.0&z=5.6&pitch=62&bearing=65&fov=55&ex=4&globe=1', keys: ALL, box: [26, 74, 30, 78], out: [1080, 55] },
};
// 页面用到的点：站、巴迪、两座雪山、图外去向的末端和方向点
const KEEP = /^(hangzhou|kunming|lijiang|hutiaoxia|xgll|feilaisi|yubeng|nanjiluo|chengdu|badi|kawagebo|yulong)$|>/;

const args = process.argv.slice(2), ref = args.includes('--ref');
const names = args.filter((a) => !a.startsWith('--'));
const todo = names.length ? names : Object.keys(SHOTS);
mkdirSync('/tmp/map', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const route = readFileSync(new URL('route.geojson', HERE), 'utf8');

async function shot(name) {
  const S = SHOTS[name], [W, H] = S.size, port = 9530 + Object.keys(SHOTS).indexOf(name);
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
  const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evalP = async (expr) => { const d = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (!d.result || d.result.exceptionDetails) throw new Error(JSON.stringify(d.error || d.result.exceptionDetails).slice(0, 400)); return d.result.result.value; };
  try {
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: new URL(`map.html?view=${S.view}&${S.cam}${ref ? '&mode=ref' : ''}`, HERE).href });
    for (let i = 0; i < 100 && !(await evalP('!!window.go && !!window.maplibregl').catch(() => false)); i++) await sleep(200);
    await evalP(`go(${route}, ${JSON.stringify(P)}), 1`);
    await evalP('Promise.race([window.ready, new Promise(r => setTimeout(r, 120000))]).then(() => 1)');
    const cam = await evalP(`fit(${JSON.stringify(S.keys)}, ${JSON.stringify(S.box)})`);
    await sleep(2000);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`/tmp/map/${name}${ref ? '-ref' : ''}.png`, Buffer.from(r.result.data, 'base64'));
    const where = Object.fromEntries(Object.entries(await evalP('where()')).filter(([k]) => KEEP.test(k)));
    writeFileSync(`/tmp/map/${name}.json`, JSON.stringify({ cam, size: S.size, at: where, ...(await evalP('paths()')) }));
    console.log(name, JSON.stringify(cam));
  } finally { chrome.kill(); }
}

for (const name of todo) await shot(name);
if (ref) process.exit(0);

// 加雾、压缩，写进 index.html
const data = {};
for (const name of todo) {
  const [w, q, blur] = SHOTS[name].out, out = new URL(`assets/hero-${name}.webp`, ROOT).pathname;
  execFileSync(new URL('grade.sh', HERE).pathname, [`/tmp/map/${name}.png`, out, String(w), String(q), String(blur ?? '')], { stdio: 'inherit' });
}
for (const name of Object.keys(SHOTS)) {
  const d = JSON.parse(readFileSync(`/tmp/map/${name}.json`, 'utf8')), file = `assets/hero-${name}.webp`;
  const v = createHash('sha1').update(readFileSync(new URL(file, ROOT))).digest('hex').slice(0, 8);   // 换图后地址跟着变，老访客不会拿缓存里的旧图配新坐标
  (data[SHOTS[name].view] ??= {})[name.endsWith('-m') ? 'm' : 'd'] = { img: `${file}?v=${v}`, w: d.size[0], h: d.size[1], at: d.at, line: d.line, fly: d.fly, stub: d.stub, flystub: d.flystub };
}
const page = new URL('index.html', ROOT), html = readFileSync(page, 'utf8');
const block = `// <map-data> 由 tools/map/render.mjs 生成，别手改\n  const VIEWS = ${JSON.stringify(data)};\n  // </map-data>`;
let next = html.replace(/\/\/ <map-data>[\s\S]*?\/\/ <\/map-data>/, block);
next = next.replace(/src="assets\/hero-nw\.webp[^"]*"/, `src="${data.nw.d.img}"`).replace(/srcset="assets\/hero-nw-m\.webp[^"]*"/, `srcset="${data.nw.m.img}"`);
if (next === html) console.log('index.html 没有变化'); else { writeFileSync(page, next); console.log('已写入 index.html'); }
process.exit(0);
