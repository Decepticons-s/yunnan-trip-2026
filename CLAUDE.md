# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

2026-11 滇西北徒步（昆明 → 丽江 → 虎跳峡 → 香格里拉 → 飞来寺 → 雨崩 → 南极洛 → 成都 → 杭州）的个人静态网站。无构建步骤、无 package.json、无测试：直接编辑 HTML，浏览器打开或任意静态服务器预览（如 `python3 -m http.server`）。部署目标是 Vercel（`.vercel/` 和 `tools/` 都被忽略，不会上线）。

## 结构

- `index.html`（单文件，CSS + JS 内联）：滚动叙事页。开场镂空大字 → 序 → 海拔线（SVG，随滚动一天天画出来，右上角 HUD 显示海拔）→ 每站一个 `<section class="plate">`（南极洛是 `.summit`）→ 账本 → 清单 → 来源。CDN 依赖（jsdelivr）：Lenis、字体。
- `plan.html`：公开版行程与预算，用 Tailwind browser + daisyUI（CDN）。**不含现金流**，别把现金流数据加进去。
- `assets/`：每站的背景图（约 2000 宽）或视频（`assets/video/<站>.mp4` + 同名 `.jpg` 封面），右上角小相框的配图。南极洛找不到 CC 照片，背景是 `tools/flight` 渲染的地形视频。
- `assets/credits.json`：素材署名（CC 协议）。新增 CC 素材要补署名，页面里也有对应的 `.credit` / `.fig-credit`。
- `photos/`：放自己的照片即可替换配图（目前为空）。

## 需要跨文件理解的点

- **自己的照片覆盖**：`.plate[data-own="photos/xxx.jpg"]` 在加载时探测该图是否存在；存在则换掉配图并删除 `.fig-credit`（背景是视频的站则停掉视频、换成封面并删 `.credit`）。文件名见各 section 的 `data-own`。
- **海拔线**：数据在 `index.html` 脚本的 `ALT`（`[第几天, 海拔, 地名, HUD 说明]`），`STOP` 是每张 `.step` 卡片停在 `ALT` 的第几个点，卡片增删要同步改 `STOP`。神瀑、巴迪的海拔是按地形数据估的。
- **渲染地形背景视频**（本地工具，需 `google-chrome`、`ffmpeg`、node 22+）：片段定义在 `tools/flight/render.html` 的 `CLIPS`；`node tools/flight/render.mjs <片段> [帧数]`（`--keys` 只渲染首尾两帧看构图）→ 帧存 `/tmp/flight/<片段>/` → `tools/flight/encode.sh <片段>`（正放接倒放成循环，`CRF` 可调，默认 28）输出到 `assets/video/`。风格是按海拔上色 + 山影 + 等高线，河湖来自 OpenFreeMap，不用卫星图（这片山里卫星图糊、带云）。
- 倒计时日期（出发 2026-11-07 20:50，返程 2026-11-21 10:40）和账本 `COST`（`[站, 低, 高]`，`MAX` 为图表满刻度）都硬编码在 `index.html` 的脚本里；`plan.html` 的预算需手动同步。
- 清单勾选存 `localStorage['yunnan2026-todo']`，沙盒 iframe 里会抛错，已用 try/catch 兜底。
- 动效尊重 `prefers-reduced-motion`；不支持 `animation-timeline: view()` 的浏览器走 JS 视差回退。

## 约定

- 文案是中文，commit message 用中文 `feat:/fix:/perf:` 前缀。
- 视频/图片体积敏感（手机流量）：封面缩到约 960 宽，视频重新编码后再入库。
