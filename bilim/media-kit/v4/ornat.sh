#!/bin/bash
# v4 kitini (+ v5 kamera namunalarini) ish papkasiga o'rnatadi:  bash ornat.sh <multik|avtomobil|ingliz-tili|qurilish|texnika>
# 2026-12-13: avtomobil — HAYOTIY HIKOYA namunasi avto-hikoya.html (src/avto-hikoya.js) — yangi videolar shundan boshlanadi.
# 2026-12-01: avtomobil — GLB mashina modellari (v4/models/, media-kit/avto-modellar) + namuna avto-glb.html (src/avto-glb.js, esbuild'siz: importmap).
# 2026-11-28: muqova5.js + muqova5.css — yangi muqova tizimi (Multik andozasi).
# 2026-11-26: zona.js — «matn vizualni to'smaydi» qoidasi (har 3D kit kadrlashni shu orqali qiladi); texnika — «Buyum vitrina 3D» (vitrina.js, asosiy) + xona kodi (texnika.js).
# Muhit: STUDIYA_AGENT_KEY (agent kaliti), ixtiyoriy STUDIYA_URL. Natija: ./v4/ (src/, dist/, node_modules/, *.html, render*.js)
set -e
P="$1"; U="${STUDIYA_URL:-https://studiya-os.vercel.app}"
ol() { curl -sf -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" "$U/api/bilim?f=media-kit/v4/$1" -o "$2" || { echo "yuklanmadi: $1"; exit 1; }; }
mkdir -p v4/src v4/dist v4/en2 && cd v4
[ -d node_modules/three ] || npm i --no-audit --no-fund --legacy-peer-deps three@0.187.0 postprocessing n8ao three-bvh-csg three-mesh-bvh @pmndrs/assets puppeteer-core esbuild \
  @fontsource/fraunces @fontsource/inter @fontsource/jetbrains-mono @fontsource/fredoka @fontsource/oswald @fontsource/manrope @fontsource/dm-serif-display @fontsource/inter-tight
[ -d node_modules/@fontsource/inter-tight ] || npm i --no-audit --no-fund @fontsource/dm-serif-display @fontsource/inter-tight
ol stub.js src/stub.js; ol zona.js src/zona.js
ol muqova5.js muqova5.js; ol muqova5.css muqova5.css   # muqova v5 (2026-11-28): node muqova5.js --loyiha … — README «Muqova»
case "$P" in
  multik)      ol multik/film.js src/film.js; ol multik/overlayFilm.js src/overlayFilm.js; ol multik/film.html film.html; ol multik/renderf.js renderf.js; E=film ;;
  avtomobil)   ol avtomobil/avto-kit.js src/avto-kit.js; ol avtomobil/avto-film.js src/avto-film.js; ol avtomobil/avto-film.html avto-film.html; ol avtomobil/renderaf.js renderaf.js; E=avto-film ;;
  qurilish)    ol qurilish/qg2.js src/qg2.js; ol qurilish/qg2.html qg2.html; ol qurilish/renderq2.js renderq2.js; ol qurilish/gen.py gen.py; E=qg2 ;;
  ingliz-tili) ol ingliz-tili/core.js en2/core.js; ol ingliz-tili/style.css en2/style.css; ol ingliz-tili/rendere.js rendere.js
               # DIALOG 3D (egasi 2026-11-28): 3D kafe sahnasi + Kenney Mini Characters (CC0) — real foto ISHLATILMAYDI
               ol ingliz-tili/kafe3d.js src/kafe3d.js; ol ingliz-tili/kafe3d.html en2/kafe3d.html; mkdir -p assets/kenney/Textures
               for q in female-a female-b female-c female-d female-e female-f male-a male-b male-c male-d male-e male-f; do [ -s assets/kenney/character-$q.glb ] || curl -sf "$U/3d/kenney/character-$q.glb" -o assets/kenney/character-$q.glb || { echo "yuklanmadi: $q"; exit 1; }; done
               [ -s assets/kenney/Textures/colormap.png ] || curl -sf "$U/3d/kenney/Textures/colormap.png" -o assets/kenney/Textures/colormap.png; E=kafe3d ;;
  texnika)     ol texnika/vitrina.js src/vitrina.js; ol texnika/vitrina.html vitrina.html; ol texnika/renderv.js renderv.js; mkdir -p vo; ol texnika/namuna-vitrina-vaqt.js vo/vitrina-vaqt.js
               ol texnika/texnika.js src/texnika.js; ol texnika/texnika.html texnika.html; ol texnika/rendert.js rendert.js; E=vitrina ;;
  *) echo "loyiha: multik | avtomobil | ingliz-tili | qurilish | texnika"; exit 1 ;;
esac
# v5 KAMERA NAMUNALARI (2026-11-30, egasi: «vizual tomoni hammasi — qo'llash mumkin»): yangi video shu fayllardan boshlanadi.
o5() { curl -sf -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" "$U/api/bilim?f=media-kit/v5/$1" -o "$2" || { echo "yuklanmadi: v5/$1"; exit 1; }; }
o5 render5.js render5.js; mkdir -p vo
case "$P" in
  texnika)   o5 texnika/t1v5.js src/t1v5.js; o5 texnika/t1v5.html t1v5.html ;;
  qurilish)  o5 qurilish/qh.js src/qh.js; o5 qurilish/qh.html qh.html ;;
  avtomobil) ol avtomobil/avto-kit.js src/avto-kit.js; o5 avtomobil/avto5.js src/avto5.js; o5 avtomobil/avto5.html avto5.html; o5 avtomobil/avto6.js src/avto6.js; o5 avtomobil/avto6.html avto6.html
             # GLB MASHINALAR (egasi 2026-12-01): haqiqiy modellar + namuna; modellar bir marta yuklanadi (bor bo'lsa o'tkaziladi)
             [ -d node_modules/@fontsource/anton ] || npm i --no-audit --no-fund @fontsource/anton
             o5 avtomobil/glb/avto-glb.js src/avto-glb.js; o5 avtomobil/glb/avto-glb.html avto-glb.html; mkdir -p models
             # HAYOTIY HIKOYA namunasi (egasi 2026-12-13, ASOSIY): trassa, Sky.js osmon, HDRI (@pmndrs/assets, CC0), kuzatuvchi kamera, «agar…» avariya + orqaga o'rash
             [ -d node_modules/@pmndrs/assets ] || npm i --no-audit --no-fund @pmndrs/assets
             o5 avtomobil/hikoya/avto-hikoya.js src/avto-hikoya.js; o5 avtomobil/hikoya/avto-hikoya.html avto-hikoya.html
             for m in nexia.glb cobalt.glb onix.glb trax.glb spark.glb malibu.glb politsiya.glb tezyordam.glb yongin.glb; do [ -s models/$m ] || curl -sf -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" "$U/api/bilim?f=media-kit/avto-modellar/$m" -o models/$m || { echo "yuklanmadi: $m"; exit 1; }; done ;;
  multik)    o5 multik/mk.js src/mk.js; o5 multik/mk.html mk.html ;;
esac
# process shimi: kit fayli CommonJS ko'rinishida kelsa ham (require("three") → three.cjs) brauzerda ishlaydi
SHIM="globalThis.process=globalThis.process||{env:{NODE_ENV:'production'},emitWarning(){}};"
[ -z "$E" ] || npx esbuild "src/$E.js" --bundle --format=esm --alias:xatlas-web=./src/stub.js "--banner:js=$SHIM" --outfile="dist/$E.js" --log-level=warning
echo "tayyor: $(pwd). Server: (nohup python3 -m http.server 8766 >/dev/null 2>&1 &)"
