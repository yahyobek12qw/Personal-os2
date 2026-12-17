#!/bin/bash
# Montaj texnikalari muhiti: kutubxonalar, Mixkit musiqa/SFX va sintez SFX. Bir marta ishga tushiring.
# Foydalanish: MONTAJ_ISH=/ish/papka bash tayyorla.sh   (standart — shu papka)
set -e
D="$(cd "$(dirname "$0")" && pwd)"; ISH="${MONTAJ_ISH:-$D}"; mkdir -p "$ISH/aud" "$ISH/f" "$ISH/rasm" "$ISH/out"
pip install --break-system-packages -q opencv-python-headless numpy pillow rembg onnxruntime 2>/dev/null || pip install -q opencv-python-headless numpy pillow rembg onnxruntime
cd "$ISH/aud"
for i in 31 32 34 121 130 132 157 443 580 614 623 676 738; do [ -f mus_$i.mp3 ] || curl -s -f -o mus_$i.mp3 https://assets.mixkit.co/music/$i/$i.mp3 || echo "musiqa $i yo'q"; done
for i in 1490 3115 3220 772 2299 2350 1386; do [ -f sfx_$i.mp3 ] || curl -s -f -o sfx_$i.mp3 https://assets.mixkit.co/active_storage/sfx/$i/$i-preview.mp3 || echo "sfx $i yo'q"; done
[ -f driveby.mp3 ] || curl -s -f -o driveby.mp3 https://assets.mixkit.co/active_storage/sfx/1538/1538-preview.mp3
[ -f horn.mp3 ] || curl -s -f -o horn.mp3 https://assets.mixkit.co/active_storage/sfx/717/717-preview.mp3
[ -f amb.mp3 ] || curl -s -f -o amb.mp3 https://assets.mixkit.co/active_storage/sfx/2930/2930-preview.mp3
MONTAJ_ISH="$ISH" python3 - <<PY
import sys; sys.path.insert(0, "$D"); from kit import *
a = AUD
sfx_boom(a + 'boom.wav'); sfx_riser(a + 'riser.wav', 2.0); sfx_whoosh(a + 'whoosh_s.wav')
for s in range(4): sfx_glitch(a + f'glitch{s}.wav', 0.3 + 0.1 * s, s)
sfx_proyektor(a + 'proyektor.wav', 14); sfx_tear(a + 'tear.wav'); sfx_drone(a + 'drone.wav', 9); sfx_drone(a + 'drone2.wav', 10, 41)
sfx_bell(a + 'bell.wav'); sfx_tick(a + 'tick.wav'); sfx_tick(a + 'tock.wav', f=2400, seed=1); sfx_thunder(a + 'thunder.wav'); sfx_thunder(a + 'thunder2.wav', 5, 9)
print('SFX tayyor')
PY
echo "TAYYOR: $ISH (footage — README'dagi Pixabay ID'lar bo'yicha f/ ga)"
