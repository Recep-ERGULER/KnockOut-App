#!/bin/bash
# encode.sh <frames_dir> <out_base> <fps> <poster_index>
set -e
d=$1; o=$2; fps=$3; p=$4
ffmpeg -y -loglevel error -framerate $fps -i "$d/f_%04d.png" -vf "scale=420:-1:flags=lanczos" -c:v libwebp_anim -lossless 0 -quality 72 -compression_level 6 -loop 0 -pix_fmt yuva420p "$o.webp"
ffmpeg -y -loglevel error -i "$d/$(printf 'f_%04d.png' $p)" -vf "scale=420:-1:flags=lanczos" -c:v libwebp -quality 80 -pix_fmt yuva420p "$o.poster.webp"
ls -l "$o.webp" "$o.poster.webp" | awk '{print $5, $9}'
