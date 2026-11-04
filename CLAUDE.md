# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

2026-11 滇西北徒步（昆明 → 丽江 → 虎跳峡 → 香格里拉 → 飞来寺 → 雨崩 → 南极洛 → 成都 → 杭州）的个人静态网站。无构建步骤、无 package.json、无测试：直接编辑 HTML，浏览器打开或任意静态服务器预览（如 `python3 -m http.server`）。部署目标是 Vercel（`.vercel/` 和 `tools/` 都被忽略，不会上线）。

## 结构

- `index.html`（单文件，CSS + JS 内联）：浅灰仪表盘风格（版式参考 Dribbble 上的 TheTrail）。首屏是地图仪表盘（底图 `assets/map.webp` + 荧光绿路线 + 标记、右侧站点详情卡、底部站点卡片）→ 序 → 海拔线（SVG 卡片，进入视野时画出来）→ 八站（每站一个 `<article class="stop">`）→ 账本 → 清单 → 来源。没有任何 CDN 依赖：拉丁字体 Outfit 自己托管在 `assets/fonts`（只含 latin 子集，SIL OFL），中文用系统字体。别再从 jsDelivr 之类的 CDN 引样式表或字体：国内常连不上，`<head>` 里的样式表一卡，整页都不显示。
- `plan.html`：公开版行程与预算，和 `index.html` 同一套浅灰风格（CSS 变量抄了一份，改配色要两边一起改），预算表由脚本里的 `ITEMS` 算出来。**不含现金流**，别把现金流数据加进去。
- `assets/`：首屏底图 `map.webp`（`tools/map` 渲染）；每站的大图（WebP，1400 宽）或视频（`assets/video/<站>.mp4`，不超过 1280 宽，+ 同名 `.webp` 封面），以及文字栏里的小图（WebP，800 宽；首屏卡片和详情卡也用它）。南极洛找不到 CC 照片，用的是 `tools/flight` 渲染的地形视频。`hero-rizhao.jpg` 是旧版开场图，现在没用到。
- `assets/credits.json`：素材署名（CC 协议）。新增 CC 素材要补署名，页面里也有对应的 `.credit` / `.fig-credit`。
- `photos/`：放自己的照片即可替换配图（目前为空）。

## 需要跨文件理解的点

- **每站的数据只写一份**：首屏的标记、卡片、详情卡都从 `.stop` 读（`h3` 站名、`.coord`、`.when` 日期、`data-alt` 海拔、`data-lv` 强度 easy/mid/hard、`data-day`/`data-type` 详情卡上的字），花费取脚本里的 `COST`，所以 `COST` 前八项的顺序必须和 `.stop` 一致（有 `console.assert`）。
- **自己的照片覆盖**：`.stop[data-own="photos/xxx.jpg"]` 在加载时探测该图是否存在；存在则换掉文字栏的小图并删除 `.fig-credit`（没有小图的站则停掉视频、换成封面并删 `.credit`），首屏卡片和详情卡跟着换。文件名见各站的 `data-own`。
- **海拔线**：数据在 `index.html` 脚本的 `ALT`（`[第几天, 海拔, 地名]`）。神瀑、巴迪的海拔是按地形数据估的。
- **地图上的坐标**：`tools/map/map.html` 和 `tools/flight/render.html` 各有一份地名表 `P`，改坐标两边一起改。南极洛取一到五号湖（OSM 里叫“南极洛”的点是东边山腰的村子，海拔才两千多）；虎跳峡取高路上的中途客栈。改完可用地形瓦片核对海拔。
- **首屏底图**（本地工具，需 `google-chrome`、ImageMagick、node 22+）：`node tools/map/render.mjs` 渲染三层（彩色地形、淡灰底、灰度海拔）和 `where.json` 到 `/tmp/map/` → `tools/map/compose.sh` 合成到 `assets/map.webp`：海拔 3000 m 以上、离路线越近越容易浮成绿色的“岛”，其余是灰色的“海”（`T`/`FAR`/`REACH`/`BLUR` 可调）。重新渲染后要把 `where.json` 抄进 `index.html` 的 `WHERE`，标记和路线按它的百分比坐标摆。首屏 CSS 里 `.map` 的大小和位置按路线在图上的范围（横向 33.5%–57%、竖向 19.8%–66%）和 `--band`（筛选条和底部卡片之间的高度）算：放不下就缩小地图、四边渐隐，路线变了要重算这些数。
- **渲染地形背景视频**（本地工具，需 `google-chrome`、`ffmpeg`、node 22+）：片段定义在 `tools/flight/render.html` 的 `CLIPS`；`node tools/flight/render.mjs <片段> [帧数]`（`--keys` 只渲染首尾两帧看构图）→ 帧存 `/tmp/flight/<片段>/` → `tools/flight/encode.sh <片段>`（正放接倒放成循环，`CRF` 可调，默认 28）输出到 `assets/video/`。风格是按海拔上色 + 山影 + 等高线，河湖来自 OpenFreeMap，不用卫星图（这片山里卫星图糊、带云）。
- 倒计时日期（出发 2026-11-07 20:50，返程 2026-11-21 10:40）和账本 `COST`（`[站, 低, 高]`，`MAX` 为图表满刻度）都硬编码在 `index.html` 的脚本里；`plan.html` 的预算需手动同步。
- 清单勾选存 `localStorage['yunnan2026-todo']`，沙盒 iframe 里会抛错，已用 try/catch 兜底。
- **视频**：封面写在 `data-poster`，快到视野才设上（不然首屏就把四张封面全下了），同时开始加载、播放；减少动效、省流量模式、2G/3G 时只显示封面，不下视频。
- 动效尊重 `prefers-reduced-motion`（不自动播视频、海拔线不做动画、不平滑滚动）。
- `vercel.json` 给 `assets/` 一天缓存（过期后一周内先用旧的、后台更新），HTML 不缓存。替换同名素材后，老访客最多一天后看到新的。

## 约定

- 文案是中文，commit message 用中文 `feat:/fix:/perf:` 前缀。
- 视频/图片体积敏感（手机流量，国内访问 Vercel 也慢）：新照片用 `tools/webp.sh <图> <最大宽> [质量]` 转成 WebP 再入库（这台机器上 ImageMagick 写 WebP 会忽略质量参数，所以用 ffmpeg）；视频不超过 1280 宽，重新编码后再入库。`photos/` 里自己的照片会原样加载，放进去之前先缩到 1600 宽以内。
