#!/usr/bin/env bash
# 合成首屏底图：灰底 + 岛的投影 + 剪出来的彩色地形 → assets/map.webp
# 哪里算"岛"：海拔高于 T，且离路线越远门槛越高（远处的高原沉到灰里，只留路线附近的山）。
# T 门槛海拔，FAR 离路线最远处门槛再加多少米，REACH 路线影响范围（像素，越大岛越多），BLUR 越大岸线越圆、碎块越少
# 全程图：node render.mjs 'lon=102.4517&lat=27.0223&z=6.261' 后 KEYS='kunming lijiang … xgll chengdu' OUT=…/map-all.webp ./compose.sh
set -euo pipefail
HERE=$(dirname "$(realpath "$0")")
cd /tmp/map
T=${T:-3000} FAR=${FAR:-2500} REACH=${REACH:-260} BLUR=${BLUR:-5} Q=${Q:-75} OUT=${OUT:-$HERE/../../assets/map.webp}
read -r W H < <(identify -format '%w %h\n' elev.png)
# 路线按行程顺序连起来（KEYS，默认只取滇西北图内的点；全程图传整条），画成 2×REACH 宽的带子再模糊：带内是 1，往外渐变到 0
KEYS=${KEYS:-lijiang hutiaoxia xgll feilaisi yubeng shenpu yubeng binghu yubeng feilaisi badi nanjiluo badi xgll}
pts=$(node -e '
  const w = require("/tmp/map/where.json"), [W, H] = process.argv.slice(1, 3).map(Number);
  console.log(process.argv.slice(3).map(k => (w[k][0] * W / 100).toFixed(0) + "," + (w[k][1] * H / 100).toFixed(0)).join(" "))' "$W" "$H" $KEYS)
convert -size "${W}x${H}" xc:black -fill none -stroke white -strokewidth $((REACH * 2)) -draw "stroke-linecap round stroke-linejoin round polyline $pts" -blur 0x$((REACH / 2)) near.png
convert elev.png -colorspace gray -blur 0x2 near.png -fx "u - (1 - v) * $FAR / 3500 > ($T - 2000) / 3500" -blur 0x"$BLUR" -level 45%,55% m.png
convert m.png -blur 0x14 -level 0,140% \( +clone -fill '#3A3F33' -colorize 100 \) +swap -alpha off -compose copy-opacity -composite -channel A -evaluate multiply .45 +channel shadow.png
convert sea.png \( shadow.png -geometry +8+12 \) -compose over -composite \( land.png m.png -alpha off -compose copy-opacity -composite \) -compose over -composite final.png
# 用 ffmpeg 编 WebP：ImageMagick 写 WebP 会忽略 -quality
ffmpeg -hide_banner -loglevel error -y -i final.png -c:v libwebp -quality "$Q" -compression_level 6 "$OUT"
ls -la "$OUT"
