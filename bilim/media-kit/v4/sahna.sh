#!/bin/bash
# Sahna loyihasini saqlash va qayta ochish (kadr darvozasi, 2026-11-26): kadrlar tasdiqlangach video AYNAN shu koddan
# render qilinadi — keyingi bosqich (kadr tuzatish, render) sahnani noldan yasamaydi (token tejaladi).
# Arxiv Studiya OS bazasida saqlanadi (Zernio faqat rasm/video qabul qiladi). Ingichka: faqat kod va kichik fayllar —
# oq ro'yxat: src/, *.html, render*.js, vo/, en2/ (stok surat), qoshimcha/ (yangi kichik fayllar shu yerga), build.sh.
# node_modules, dist, tekstura, audio, render kadrlari KIRMAYDI (ornat.sh va ovoz_url dan tiklanadi). Chegara — 3 MB.
#   bash sahna.sh joyla <vazifa_id> [brend_id]      → ./v4 → sahna_url (sahna:<id>) — NATIJAga shu qiymat yoziladi
#   bash sahna.sh och <sahna_url> <loyiha> [ovoz_url] → kit o'rnatiladi, sahna kodi ustidan ochiladi, ovoz.wav tiklanadi, qayta yig'iladi
# Muhit: STUDIYA_AGENT_KEY (agent kaliti), ixtiyoriy STUDIYA_URL.
set -e
U="${STUDIYA_URL:-https://studiya-os.vercel.app}"
api() { curl -sf -X POST "$U/api/os" -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" -H "Content-Type: application/json" --data-binary "@$1"; }
case "$1" in
  joyla)
    [ -d v4 ] || { echo "./v4 yo'q"; exit 1; }
    # Oq ro'yxat: faqat sahna kodi va kichik fayllar (render chiqish papkalari, node_modules, dist, audio kirmaydi)
    ( cd v4 && { ls -d src *.html *.js *.css *.json *.txt *.md build.sh vo en2 qoshimcha 2>/dev/null || true; } ) > _royxat.txt
    tar -C v4 --exclude='*.mp4' --exclude='*.wav' --exclude='*.mp3' --exclude='*.m4a' -czf sahna.tgz -T _royxat.txt; rm -f _royxat.txt
    H=$(stat -c %s sahna.tgz); echo "sahna.tgz: $H bayt"
    [ "$H" -le 3000000 ] || { echo "3 MB dan katta — qo'shimcha katta fayllarni chiqaring"; exit 1; }
    python3 - "$2" "${3:-}" <<'PY'
import base64, json, sys
json.dump({"action": "sahnaSaqla", "vazifa_id": sys.argv[1] or None, "brend_id": sys.argv[2] or None,
           "b64": base64.b64encode(open("sahna.tgz", "rb").read()).decode()}, open("_sahna.json", "w"))
PY
    R=$(api _sahna.json) || { echo "yuklanmadi"; exit 1; }; rm -f _sahna.json
    echo "$R" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('sahna_url') or ('XATO: ' + str(d)))" ;;
  och)
    [ -n "$2" ] || { echo "sahna_url kerak"; exit 1; }
    bash ornat.sh "${3:-multik}" >/dev/null
    case "$2" in
      sahna:*) printf '{"action":"sahnaOl","sahna_url":"%s"}' "$2" > _ol.json
               api _ol.json | python3 -c "import base64,json,sys; d=json.load(sys.stdin); assert d.get('b64'), d; open('sahna.tgz','wb').write(base64.b64decode(d['b64']))"; rm -f _ol.json ;;
      *) curl -sfL "$2" -o sahna.tgz ;;
    esac
    tar -xzf sahna.tgz -C v4
    if [ -n "$4" ] && [ ! -f v4/ovoz.wav ]; then curl -sfL "$4" -o _ovoz.mp4 && ffmpeg -y -v error -i _ovoz.mp4 -vn -ac 1 -ar 48000 v4/ovoz.wav && rm -f _ovoz.mp4; fi
    cd v4
    if [ -f build.sh ]; then bash build.sh || echo "build.sh xato — qo'lda yig'ing"
    else for f in src/*.js; do b=$(basename "$f" .js); [ -f "$b.html" ] || continue
      npx esbuild "$f" --bundle --format=esm --alias:xatlas-web=./src/stub.js "--banner:js=globalThis.process=globalThis.process||{env:{NODE_ENV:'production'},emitWarning(){}};" --outfile="dist/$b.js" --log-level=warning || echo "esbuild xato: $b — README bo'yicha yig'ing"; done; fi
    echo "sahna ochildi: $(pwd)" ;;
  *) echo "bash sahna.sh joyla <vazifa_id> [brend_id] | och <sahna_url> <loyiha> [ovoz_url]"; exit 1 ;;
esac
