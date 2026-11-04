# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

2026-11 滇西北徒步（昆明 → 丽江 → 虎跳峡 → 香格里拉 → 飞来寺 → 雨崩 → 南极洛 → 成都 → 杭州）的个人静态网站。无构建步骤、无 package.json、无测试：直接编辑 HTML，浏览器打开或任意静态服务器预览（如 `python3 -m http.server`）。部署目标是 Vercel（`.vercel/` 和 `tools/` 都被忽略，不会上线）。

## 结构

- `index.html`（单文件，CSS + JS 内联）：滚动叙事页。开场镂空大字 → 每站一个 `<section class="plate">`（南极洛是 `.summit`）→ 三维飞越 HUD → 账本 → 清单 → 来源。CDN 依赖（jsdelivr）：Lenis、字体。
- `plan.html`：公开版行程与预算，用 Tailwind browser + daisyUI（CDN）。**不含现金流**，别把现金流数据加进去。
- `assets/`：每站的背景图/视频（`assets/video/<站>.mp4` + 同名 `.jpg` 封面）、`assets/flight/{land,port}.{mp4,jpg}`（飞越视频，横/竖屏二选一）。
- `assets/credits.json`：素材署名（CC 协议）。新增 CC 素材要补署名，页面里也有对应的 `.credit` / `.fig-credit`。
- `photos/`：放自己的照片即可替换配图（目前为空）。

## 需要跨文件理解的点

- **自己的照片覆盖**：`.plate[data-own="photos/xxx.jpg"]` 在加载时探测该图是否存在；存在则换掉配图并删除 `.fig-credit`（背景是视频的站则停掉视频、换成封面并删 `.credit`）。文件名见各 section 的 `data-own`。
- **飞越视频与滚动同步**：`index.html` 里的 `STEPS`、`HOLD/MOVE/PER`、`frameAt` 必须和 `tools/flight/render.mjs` 里的 `UNITS/HOLD/MOVE/PER/frameAt` 保持一致（render.mjs 有 assert 自检）。增删站点要两边一起改并重渲染。
- **重新渲染飞越**（本地工具，需 `google-chrome`、`ffmpeg`、node 22+）：`node tools/flight/render.mjs <land|port> [起始帧] [结束帧]`（`--keys` 只渲染每站停留帧用来看构图）→ 帧存 `/tmp/flight/<方向>/` → `tools/flight/encode.sh <land|port>`（`CRF` 可调，默认 32）输出到 `assets/flight/`。
- 倒计时日期（出发 2026-11-07 20:50，返程 2026-11-21 10:40）和账本 `COST`（`[站, 低, 高]`，`MAX` 为图表满刻度）都硬编码在 `index.html` 的脚本里；`plan.html` 的预算需手动同步。
- 清单勾选存 `localStorage['yunnan2026-todo']`，沙盒 iframe 里会抛错，已用 try/catch 兜底。
- 动效尊重 `prefers-reduced-motion`；不支持 `animation-timeline: view()` 的浏览器走 JS 视差回退。

## 约定

- 文案是中文，commit message 用中文 `feat:/fix:/perf:` 前缀。
- 视频/图片体积敏感（手机流量）：封面缩到约 960 宽，视频重新编码后再入库。
