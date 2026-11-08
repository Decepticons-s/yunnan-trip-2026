// 取每一段的实际道路和步道：node route.mjs → route.geojson（render.mjs 读它）。开车段用 OSRM 演示服务器，徒步段用 openstreetmap.de 的步行路由。
// 只在路线变了的时候跑；结果入库，重新渲染底图不用再联网取路线
import { writeFileSync } from 'node:fs';
import { P } from './places.mjs';

// [起, 止, 怎么走]。昆明到丽江是火车，按公路取，走向差不多
const LEGS = [
  ['kunming', 'lijiang', 'road'],
  ['lijiang', 'qiaotou', 'road'], ['qiaotou', 'hutiaoxia', 'foot'], ['hutiaoxia', 'tina', 'foot'], ['tina', 'xgll', 'road'],
  ['xgll', 'feilaisi', 'road'], ['feilaisi', 'xidang', 'road'], ['xidang', 'yubeng', 'foot'],
  ['yubeng', 'shenpu', 'foot'], ['yubeng', 'binghu', 'foot'],
  ['feilaisi', 'badi', 'road'], ['badi', 'nanjiluo', 'foot'], ['badi', 'xgll', 'road'],
];
const API = { road: 'https://router.project-osrm.org/route/v1/driving/', foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' };

// Douglas–Peucker 抽稀，tol 是度（0.0003° 约 30 m，底图上远小于一个像素）
const thin = (pts, tol) => {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (d > far) { far = d; at = i; } }
  return far > tol ? [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)] : [a, b];
};

const features = [];
for (const [a, b, mode] of LEGS) {
  const r = await (await fetch(`${API[mode]}${P[a]};${P[b]}?overview=full&geometries=geojson`)).json();
  if (r.code !== 'Ok') throw new Error(`${a}-${b}: ${r.code}`);
  // 路由会把起止点吸到最近的路上，首尾补上站点本身
  const line = thin([P[a], ...r.routes[0].geometry.coordinates, P[b]], 0.0003).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]);
  console.log(`${a}-${b}`, mode, (r.routes[0].distance / 1000).toFixed(1) + ' km', line.length, '点');
  features.push({ type: 'Feature', properties: { a, b, mode }, geometry: { type: 'LineString', coordinates: line } });
  await new Promise((res) => setTimeout(res, 1200));   // 演示服务器限速
}
writeFileSync(new URL('route.geojson', import.meta.url), JSON.stringify({ type: 'FeatureCollection', features }));
