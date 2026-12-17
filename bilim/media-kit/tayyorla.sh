#!/usr/bin/env bash
# Real media quvuri uchun muhitni tayyorlash (bulut agenti, yangi sessiya).
# Namuna fayllar (kadr1.html, test-01/*) shu yo'llarni kutadi:
#   /home/claude/video1/node_modules  — playwright-core + @fontsource shriftlari
#   /usr/bin/google-chrome            — Chrome (yo'q bo'lsa Playwright Chromium ulanadi)
#   /home/claude/tts_en               — Kokoro (faqat inglizcha ovoz: `bash tayyorla.sh en`)
# Ishlatish: bash tayyorla.sh [en]
set -e
V=/home/claude/video1
mkdir -p "$V" && cd "$V"
[ -f package.json ] || npm init -y >/dev/null
npm i --no-audit --no-fund playwright-core \
  @fontsource/barlow-condensed @fontsource/bebas-neue @fontsource/caveat @fontsource/courier-prime \
  @fontsource/fraunces @fontsource/inter @fontsource/manrope @fontsource/nunito @fontsource/oswald \
  @fontsource/playfair-display @fontsource/roboto-slab @fontsource/special-elite >/dev/null
if [ ! -x /usr/bin/google-chrome ]; then
  npx -y playwright install chromium >/dev/null
  C=$(ls -d "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)
  [ -n "$C" ] && ln -sf "$C" /usr/bin/google-chrome && echo "Chrome: $C → /usr/bin/google-chrome"
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null)
if [ "$1" = "en" ]; then
  pip install -q --break-system-packages kokoro-onnx soundfile
  mkdir -p /home/claude/tts_en && cd /home/claude/tts_en
  R=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
  [ -f kokoro-v1.0.onnx ] || curl -sSLO $R/kokoro-v1.0.onnx
  [ -f voices-v1.0.bin ] || curl -sSLO $R/voices-v1.0.bin
fi
echo "TAYYOR: $V (playwright-core, shriftlar), chrome: $(ls /usr/bin/google-chrome 2>/dev/null || echo yo‘q), ffmpeg: $(command -v ffmpeg || echo yo‘q)"
