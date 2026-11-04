#!/bin/bash
# 帧序列编码成背景循环视频：正放接倒放，首尾相接不跳。用法：encode.sh nanjiluo
set -e
c=$1; out=$(cd "$(dirname "$0")/../.." && pwd)/assets/video
ffmpeg -hide_banner -loglevel error -framerate 24 -pattern_type glob -i "/tmp/flight/$c/*.jpg" \
  -filter_complex "[0]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1" \
  -c:v libx264 -preset slow -crf ${CRF:-28} -pix_fmt yuv420p -movflags +faststart -an -y "$out/$c.mp4"
ffmpeg -hide_banner -loglevel error -i "/tmp/flight/$c/0000.jpg" -vf scale=960:-2 -c:v libwebp -quality 72 -compression_level 6 -y "$out/$c.webp"
ls -la "$out/$c".*
