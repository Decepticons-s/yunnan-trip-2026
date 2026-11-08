#!/usr/bin/env bash
# 渲染图的后期：grade.sh <输入 png> <输出 webp> <输出宽> <质量> [从图高几成往下模糊]
# 1. 远处加雾：天空（和页面同色的那块）往下晕开一层雾，顺着地平线走（全程图是球面，地平线是弯的）
# 2. 整体提亮一点、降一点饱和，接近航拍照片的灰调
# 3. 横图底下那块会被首屏卡片的毛玻璃盖住，先模糊掉，省体积
# 用 ffmpeg 编 WebP：这台机器上 ImageMagick 写 WebP 会忽略质量参数
set -euo pipefail
in=$1 out=$2 w=$3 q=$4 blur=${5:-} HAZE='#D9D9D9' REACH=${REACH:-0.3} TOP=${TOP:-0.92}
tmp=$(mktemp -d); trap 'rm -r "$tmp"' EXIT
read -r W H < <(identify -format '%w %h\n' "$in")
# 天空蒙版：从左上、右上角往里填和天空同色的区域（先把别处涂黑，免得雪山的纯白也算进来）
convert "$in" -alpha off -fuzz 1.5% -fill '#FF00FF' -draw 'color 0,0 floodfill' -draw "color $((W - 1)),0 floodfill" \
  -fill black +opaque '#FF00FF' -fill white -opaque '#FF00FF' -colorspace gray "$tmp/sky.png"
# 雾：天空蒙版往下拉长再模糊，成一条贴着地平线的雾带，延伸约 REACH 个图高
s=$(python3 -I -c "print(round($H * $REACH / 2.5))")
convert "$tmp/sky.png" -morphology Dilate "Rectangle:1x$((s / 2 * 2 + 1))+0+0" -blur 0x"$s" -evaluate multiply "$TOP" "$tmp/sky.png" -compose lighten -composite "$tmp/haze.png"
convert "$in" -modulate 103,86,100 -level 0%,100%,1.06 \( -size "${W}x${H}" xc:"$HAZE" "$tmp/haze.png" -alpha off -compose copy-opacity -composite \) -compose over -composite "$tmp/g.png"
if [ -n "$blur" ]; then
  # 模糊蒙版：从 blur 处开始，过渡 8% 图高
  python3 -I -c "
H, f = $H, $blur
print('P2\n1 %d\n255' % H)
for j in range(H): t = (j / H - f) / 0.08; print(round(255 * min(1, max(0, t))))" > "$tmp/b.pgm"
  convert "$tmp/g.png" \( +clone -blur 0x10 \) \( "$tmp/b.pgm" -resize "${W}x${H}!" \) -composite "$tmp/g.png"
fi
ffmpeg -hide_banner -loglevel error -y -i "$tmp/g.png" -vf "scale=$w:-2:flags=lanczos" -c:v libwebp -quality "$q" -compression_level 6 "$out"
printf '%-40s %7s\n' "$out" "$(stat -c%s "$out")"
