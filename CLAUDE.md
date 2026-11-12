# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

2026-11 滇西北徒步（昆明 → 丽江 → 虎跳峡 → 香格里拉 → 飞来寺 → 雨崩 → 香格里拉 → 成都 → 杭州；原计划里的南极洛 2026-11-08 去掉了）的个人静态网站。无构建步骤、无 package.json、无测试：直接编辑 HTML，浏览器打开或任意静态服务器预览（如 `python3 -m http.server`）。部署目标是 Vercel（`.vercel/` 和 `tools/` 都被忽略，不会上线）。

## 结构

- `index.html`（单文件，CSS + JS 内联）：浅灰仪表盘风格（版式参考 Dribbble 上的 TheTrail）。首屏是地图仪表盘（斜着看的卫星地形底图 + 洋红路线 + 立牌，版式参考网上一张西湖徒步线的航拍示意图；可在“滇西北”和“全程”两个视图间切换，每个视图一张横图、一张手机竖屏用的竖图 `assets/hero-{nw,nw-m,all,all-m}.webp`；滇西北图外的去向画成箭头，标“成都 约 530 km”；全程图往东北看，去程和回程的航线在地平线附近的杭州汇合；右侧站点详情卡、底部站点卡片）→ 序 → 海拔线（SVG 卡片，进入视野时画出来）→ 七站（每站一个 `<article class="stop">`）→ 账本 → 清单 → 来源。没有任何 CDN 依赖：拉丁字体 Outfit 自己托管在 `assets/fonts`（只含 latin 子集，SIL OFL），中文用系统字体。别再从 jsDelivr 之类的 CDN 引样式表或字体：国内常连不上，`<head>` 里的样式表一卡，整页都不显示。
- `plan.html`：公开版行程与预算，和 `index.html` 同一套浅灰风格（CSS 变量抄了一份，改配色要两边一起改），历史预算表由脚本里的 `ITEMS` 算出来；公开页仅说明已记录的部分实付合计和机票的范围，逐笔明细在首页。
- `assets/`：首屏底图 `hero-*.webp`（`tools/map` 渲染）；每站的大图（WebP，1400 宽）或视频（`assets/video/<站>.mp4`，不超过 1280 宽，+ 同名 `.webp` 封面），以及文字栏里的小图（WebP，800 宽；首屏卡片和详情卡也用它）。`hero-rizhao.jpg` 是旧版开场图，现在没用到。
- `assets/credits.json`：素材署名（CC 协议）。新增 CC 素材要补署名，页面里也有对应的 `.credit` / `.fig-credit`。
- `photos/`：放自己的照片即可替换配图（目前为空）。

## 需要跨文件理解的点

- **每站的数据只写一份**：首屏的标记、卡片、详情卡都从 `.stop` 读（`h3` 站名、`.coord`、`.when` 日期、`data-alt` 海拔、`data-lv` 强度 easy/mid/hard、`data-day`/`data-type` 详情卡上的字，`data-place`/`data-place-alt` 是首屏立牌上的地名和海拔，不写就用站名和 `data-alt`，“回家”一站在图上是成都 500 m），站点的历史预算取脚本里的 `COST`，所以 `COST` 前七项的顺序必须和 `.stop` 一致（有 `console.assert`）；不要将其标成实付。
- **自己的照片覆盖**：`.stop[data-own="photos/xxx.jpg"]` 在加载时探测该图是否存在；存在则换掉文字栏的小图并删除 `.fig-credit`（没有小图的站则停掉视频、换成封面并删 `.credit`），首屏卡片和详情卡跟着换。文件名见各站的 `data-own`。
- **海拔线**：数据在 `index.html` 脚本的 `ALT`（`[第几天, 海拔, 地名]`）。神瀑的海拔是按地形数据估的。
- **地图上的坐标**：`index.html` 脚本、`tools/map/places.mjs`、`tools/flight/render.html` 各有一份地名表 `P`（经纬度），改坐标三处一起改，再重新渲染底图。虎跳峡取高路上的中途客栈；雨崩取上、下村之间。核对方法：`node tools/map/render.mjs nw --ref` 用同一机位、同样的地形渲染一张带地名的标准地图（OpenFreeMap）到 `/tmp/map/nw-ref.png`，对照 `/tmp/map/nw.json` 里各点的位置（百分比）看是否落在对应城镇上；也可用地形瓦片核对海拔。页面里 `P` 只用来算图外去向的直线距离，图上的位置都来自渲染时导出的数据。
- **首屏底图**（本地工具，需 `google-chrome`、ImageMagick、ffmpeg、node 22+）：`node tools/map/render.mjs` 一条命令出四张图（也可只给名字渲染其中几张，名字见 `SHOTS`）。MapLibre 把 Sentinel-2 无云卫星图（EOX，CC BY-NC-SA 4.0，只能非商业用）铺在放大了的地形上斜着渲染，全程图用球面投影（地平线是弯的）；机位从 `SHOTS` 里的起点出发自动取景，让有标签的点落进 `box`。然后 `grade.sh` 顺着地平线加雾、整体提亮降饱和、把横图底下会被卡片盖住的地方模糊掉，压成 WebP。最后把各点在图上的位置（算上了地形高度）和每段路线投影到图上的 SVG path 写进 `index.html` 的 `<map-data>` 段（别手改），图片地址带内容哈希 `?v=`，换图后老访客不会拿缓存里的旧图配新坐标。路线不画进图里，由页面用 SVG 画（实线、飞机点线、箭头的样式都在 CSS 里），进页面和切换视图时按行程顺序描出来。路线是 `tools/map/route.mjs` 用 OSRM（开车）和 openstreetmap.de（步行）取的实际道路和步道，存在 `route.geojson`，路线变了才重跑。横图、竖图的 `box` 两个视图共用（全程横图的框往右上收了一点，让开左下角的切换按钮和图例），首屏 CSS 里 `.map` 的大小和位置按它算（横图 22%–70% × 38%–67%，竖图 26%–74% × 30%–78%），改 `box` 要同步改 CSS 里的这几个数。手机竖屏换竖图的条件写了两处：`<source>` 的 `media` 和脚本里的 `tall`，要一致。
- **立牌**：脚本 `place()` 摆。站按“选中的站 → `RANK`”的顺序一站站加进来，每加一站用回溯把已经加进来的重新排：候选是杆高四档 × 牌子居中、往左伸、往右伸，牌子不压牌子、不压别的站在地上的点，杆子不从别的牌子后面穿过，也不压顶栏、筛选条、详情卡、卡片；排不下的那站只留地上的点。之后再依次摆图外去向、雪山，没地方就藏起来。窄屏和矮于 820px 的屏幕用小号立牌（CSS 的媒体查询和脚本里的 `small` 是同一个条件）。图上的东西都能点：站和去向标签、杭州带 `data-i`（选中时跟着变黑；去向标签对应昆明、回家两站，杭州对应回家），雪山带 `data-go`，点了切到相关的那一站。
- **渲染地形背景视频**（本地工具，需 `google-chrome`、`ffmpeg`、node 22+）：片段定义在 `tools/flight/render.html` 的 `CLIPS`；`node tools/flight/render.mjs <片段> [帧数]`（`--keys` 只渲染首尾两帧看构图）→ 帧存 `/tmp/flight/<片段>/` → `tools/flight/encode.sh <片段>`（正放接倒放成循环，`CRF` 可调，默认 28）输出到 `assets/video/`。风格是按海拔上色 + 山影 + 等高线，河湖来自 OpenFreeMap，不用卫星图（这片山里卫星图糊、带云）。现在页面里没用到：原来只给南极洛渲染过一段（找不到 CC 照片），行程去掉南极洛后视频也删了，`CLIPS` 里留着那段当例子。
- 倒计时日期（出发 2026-11-07 20:50，返程 2026-11-21 10:40）和历史预算 `COST`（`[站, 低, 高]`，`MAX` 为图表满刻度）都硬编码在 `index.html` 的脚本里；`plan.html` 的历史预算需手动同步。首页 `ACTUAL` 按分记录本次提供的 15 笔实付，合计 416.62 元，不含原有已订的 520 元机票，也不是全程总支出。未提供的日期、地点和用途不推测；历史估算含重叠项目，不与实付相加。
- 清单勾选存 `localStorage['yunnan2026-todo']`，沙盒 iframe 里会抛错，已用 try/catch 兜底。
- **视频**：封面写在 `data-poster`，快到视野才设上（不然首屏就把四张封面全下了），同时开始加载、播放；减少动效、省流量模式、2G/3G 时只显示封面，不下视频。
- 动效尊重 `prefers-reduced-motion`（不自动播视频、海拔线和首屏路线不做描画动画、不平滑滚动）。
- `vercel.json` 给 `assets/` 一天缓存（过期后一周内先用旧的、后台更新），HTML 不缓存。替换同名素材后，老访客最多一天后看到新的（首屏底图的地址带哈希，不受影响）。

## 约定

- 文案是中文，commit message 用中文 `feat:/fix:/perf:` 前缀。
- 视频/图片体积敏感（手机流量，国内访问 Vercel 也慢）：新照片用 `tools/webp.sh <图> <最大宽> [质量]` 转成 WebP 再入库（这台机器上 ImageMagick 写 WebP 会忽略质量参数，所以用 ffmpeg）；视频不超过 1280 宽，重新编码后再入库。`photos/` 里自己的照片会原样加载，放进去之前先缩到 1600 宽以内。
