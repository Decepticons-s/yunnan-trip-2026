# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

2026-11 滇西北徒步的个人静态网站。记到 11 月 18 日抵达成都朋友家为止，途经昆明、丽江、虎跳峡、香格里拉、飞来寺和明永村。直接打开 HTML 或用静态服务器预览，无构建步骤。部署目标是 Vercel。

## 结构

- `index.html`：浅灰仪表盘。首屏可切换滇西北和全程两个视图，使用 `assets/hero-{nw,nw-m,all,all-m}.webp`，叠加路线、立牌和站点卡片。往下是海拔线、六站和账本。Outfit 字体托管在 `assets/fonts`，中文使用系统字体。
- `plan.html`：公开版实际行程、可展开的逐日花费和分类合计，使用 `trip-expenses.js` 中的净支出汇总。原始账单和现金流明细存放在私有目录，`.orca/` 由部署配置排除。
- `assets/`：首屏底图 `hero-*.webp`（`tools/map` 渲染）；每站的大图（WebP，1400 宽）或视频（`assets/video/<站>.mp4`，不超过 1280 宽，+ 同名 `.webp` 封面），以及文字栏里的小图（WebP，800 宽；首屏卡片和详情卡也用它）。`hero-rizhao.jpg` 是旧版开场图，现在没用到。
- `assets/credits.json`：素材署名（CC 协议）。新增 CC 素材要补署名，页面里也有对应的 `.credit` / `.fig-credit`。
- `photos/`：放自己的照片即可替换配图（目前为空）。

## 需要跨文件理解的点

- **每站的数据只写一份**。首屏立牌、卡片和详情卡都从对应的 `.stop` 读取站名、坐标、日期、海拔和图片。可用 `data-place` 单独指定立牌地名。
- **自己的照片覆盖**：`.stop[data-own="photos/xxx.jpg"]` 在加载时探测该图是否存在；存在则换掉文字栏的小图并删除 `.fig-credit`（没有小图的站则停掉视频、换成封面并删 `.credit`），首屏卡片和详情卡跟着换。文件名见各站的 `data-own`。
- **海拔线**使用 `index.html` 中的 `ALT`，每项记录从 11 月 7 日零点算起的日期、已知地点的约数海拔和地名。梅里东坡实测海拔待补。
- **地图上的坐标**：`index.html` 脚本、`tools/map/places.mjs`、`tools/flight/render.html` 各有一份地名表 `P`（经纬度），改坐标三处一起改，再重新渲染底图。虎跳峡取高路上的中途客栈；雨崩取上、下村之间。核对方法：`node tools/map/render.mjs nw --ref` 用同一机位、同样的地形渲染一张带地名的标准地图（OpenFreeMap）到 `/tmp/map/nw-ref.png`，对照 `/tmp/map/nw.json` 里各点的位置（百分比）看是否落在对应城镇上；也可用地形瓦片核对海拔。页面里 `P` 只用来算图外去向的直线距离，图上的位置都来自渲染时导出的数据。
- **首屏底图**（本地工具，需 `google-chrome`、ImageMagick、ffmpeg、node 22+）：`node tools/map/render.mjs` 一条命令出四张图（也可只给名字渲染其中几张，名字见 `SHOTS`）。MapLibre 把 Sentinel-2 无云卫星图（EOX，CC BY-NC-SA 4.0，只能非商业用）铺在放大了的地形上斜着渲染，全程图用球面投影（地平线是弯的）；机位从 `SHOTS` 里的起点出发自动取景，让有标签的点落进 `box`。然后 `grade.sh` 顺着地平线加雾、整体提亮降饱和、把横图底下会被卡片盖住的地方模糊掉，压成 WebP。最后把各点在图上的位置（算上了地形高度）和每段路线投影到图上的 SVG path 写进 `index.html` 的 `<map-data>` 段（别手改），图片地址带内容哈希 `?v=`，换图后老访客不会拿缓存里的旧图配新坐标。路线不画进图里，由页面用 SVG 画（实线、飞机点线、箭头的样式都在 CSS 里），进页面和切换视图时按行程顺序描出来。路线是 `tools/map/route.mjs` 用 OSRM（开车）和 openstreetmap.de（步行）取的实际道路和步道，存在 `route.geojson`，路线变了才重跑。横图、竖图的 `box` 两个视图共用（全程横图的框往右上收了一点，让开左下角的切换按钮和图例），首屏 CSS 里 `.map` 的大小和位置按它算（横图 22%–70% × 38%–67%，竖图 26%–74% × 30%–78%），改 `box` 要同步改 CSS 里的这几个数。手机竖屏换竖图的条件写了两处：`<source>` 的 `media` 和脚本里的 `tall`，要一致。
- **立牌**：脚本 `place()` 摆。站按“选中的站 → `RANK`”的顺序一站站加进来，每加一站用回溯把已经加进来的重新排：候选是杆高四档 × 牌子居中、往左伸、往右伸，牌子不压牌子、不压别的站在地上的点，杆子不从别的牌子后面穿过，也不压顶栏、筛选条、详情卡、卡片；排不下的那站只留地上的点。之后再依次摆图外去向、雪山，没地方就藏起来。窄屏和矮于 820px 的屏幕用小号立牌（CSS 的媒体查询和脚本里的 `small` 是同一个条件）。图上的东西都能点：站和去向标签、杭州带 `data-i`（选中时跟着变黑；去向标签和杭州对应昆明），雪山带 `data-go`，点了切到相关的那一站。
- **渲染地形背景视频**（本地工具，需 `google-chrome`、`ffmpeg`、node 22+）：片段定义在 `tools/flight/render.html` 的 `CLIPS`；`node tools/flight/render.mjs <片段> [帧数]`（`--keys` 只渲染首尾两帧看构图）→ 帧存 `/tmp/flight/<片段>/` → `tools/flight/encode.sh <片段>`（正放接倒放成循环，`CRF` 可调，默认 28）输出到 `assets/video/`。风格是按海拔上色 + 山影 + 等高线，河湖来自 OpenFreeMap，不用卫星图（这片山里卫星图糊、带云）。现在页面里没用到：原来只给南极洛渲染过一段（找不到 CC 照片），行程去掉南极洛后视频也删了，`CLIPS` 里留着那段当例子。
- **账本**使用 `trip-expenses.js`。按日期和分类记录已核对的个人净支出，整数分为单位。两页共用分类和总额。
- **视频**：封面写在 `data-poster`，快到视野才设上（不然首屏就把四张封面全下了），同时开始加载、播放；减少动效、省流量模式、2G/3G 时只显示封面，不下视频。
- 动效尊重 `prefers-reduced-motion`（不自动播视频、海拔线和首屏路线不做描画动画、不平滑滚动）。
- `vercel.json` 给 `assets/` 一天缓存（过期后一周内先用旧的、后台更新），HTML 不缓存。替换同名素材后，老访客最多一天后看到新的（首屏底图的地址带哈希，不受影响）。

## 约定

- 文案是中文，commit message 用中文 `feat:/fix:/perf:` 前缀。
- 视频/图片体积敏感（手机流量，国内访问 Vercel 也慢）：新照片用 `tools/webp.sh <图> <最大宽> [质量]` 转成 WebP 再入库（这台机器上 ImageMagick 写 WebP 会忽略质量参数，所以用 ffmpeg）；视频不超过 1280 宽，重新编码后再入库。`photos/` 里自己的照片会原样加载，放进去之前先缩到 1600 宽以内。
