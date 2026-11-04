#!/bin/bash
# 帧序列编码成能随滚动拖动的 mp4：关键帧间隔短、不用 B 帧，跳转时解码快。用法：encode.sh land|port
set -e
o=$1; out=$(cd "$(dirname "$0")/../.." && pwd)/assets/flight; mkdir -p "$out"
ffmpeg -hide_banner -loglevel error -framerate 24 -pattern_type glob -i "/tmp/flight/$o/*.jpg" \
  -c:v libx264 -preset slow -crf ${CRF:-32} -g 24 -bf 0 -pix_fmt yuv420p -movflags +faststart -an -y "$out/$o.mp4"
ffmpeg -hide_banner -loglevel error -i "/tmp/flight/$o/0000.jpg" -q:v 4 -y "$out/$o.jpg"
ls -la "$out/$o".*
