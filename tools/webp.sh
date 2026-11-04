#!/usr/bin/env bash
# 照片转 WebP：tools/webp.sh <图片> <最大宽度> [质量，默认 72] → 同目录同名 .webp
# 用 ffmpeg 的 libwebp：这台机器上 ImageMagick 写 WebP 会忽略 -quality
set -euo pipefail
in=$1 w=$2 q=${3:-72} out="${1%.*}.webp"
ffmpeg -hide_banner -loglevel error -y -i "$in" -vf "scale='min($w,iw)':-2" -c:v libwebp -quality "$q" -compression_level 6 "$out"
printf '%-34s %7s -> %6s\n' "$in" "$(stat -c%s "$in")" "$(stat -c%s "$out")"
