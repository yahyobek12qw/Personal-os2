> **2026-11-22 kech:** har video boshida egasi tanlaydi — 📷 real media (`17-kod-video-tizimi.md` 0-bo'lim) yoki 🎨 2D. Bu hujjat — **2D yo'li** uchun (buyruqda «VIZUAL: 2D (egasi tanlagan)»).

# Vizual uslublar — agent uchun ishlab chiqarish qo'llanmasi

Katalog: repo `lib/uslublar.ts` (18 uslub). Namuna rasmlar: `https://studiya-os.vercel.app/uslub/<id>.jpg`. Bir sahna barcha uslublarda: Project `kontent/uslub-namunalari-01.md`.
Buyruqdagi **Dvigatel** qatori qaysi asbob ishlatilishini aniq aytadi — shu qatorga amal qil.

| id | Uslub | Dvigatel | Format | Asbob |
|---|---|---|---|---|
| multfilm | 🎨 2D multfilm | 2d | Shorts | multijanr-short, janr turdan |
| detektiv | 🌙 Tungi detektiv | 2d | Shorts | multijanr-short `useGenre('mystery')` |
| stickman | 🕴 Stickman kino | stickman | Shorts + uzun | growkaz-stickman (9:16 yoki 16:9) |
| blender | 🧸 Blender 3D | blender | Shorts + uzun | `bilim/blender-sahna.py` yoki `shablon/studiya3d` |
| diorama | 🏠 Blender diorama | blender | Shorts + uzun | `bilim/blender-sahna.py --lowpoly` |
| qogoz | ✂️ Qog'oz kesma | 2d | Shorts | multijanr-short + `useUslub('qogoz')` |
| akvarel | 🖌 Akvarel + siyoh | 2d | Shorts | multijanr-short + `useUslub('akvarel')` |
| komiks | 💥 Komiks | 2d | Shorts | multijanr-short + `useUslub('komiks')` |
| siluet | 🏮 Siluet | 2d | Shorts | multijanr-short + `useUslub('siluet')` |
| piksel | 👾 Piksel-art | 2d | Shorts | multijanr-short + `useUslub('piksel')` |
| kinetik | 🔤 Kinetik tipografiya | motion | Shorts + uzun | `bilim/motion-kit.mjs` «kinetik» |
| xarita | 🗺 Xarita animatsiyasi | motion | Shorts + uzun | motion-kit «xarita» (d3-geo + Natural Earth) |
| infografika | 📊 Infografika | motion | Shorts + uzun | motion-kit «infografika» (faqat haqiqiy raqam + manba) |
| chat | 💬 Chat-hikoya | motion | Shorts | motion-kit «chat» |
| taxta | 📌 Tergov taxtasi | motion | Shorts + uzun | motion-kit «taxta» |
| demo | 📱 Mahsulot demo | motion | Shorts + uzun | motion-kit «demo» (ilovaning haqiqiy skrinshoti) |
| ilmiy3d | 🪐 Ilmiy 3D | blender | Shorts + uzun | bpy Cycles kadr → motion-kit «rasm» |
| loy | 🧱 Loy (claymation) | blender | Shorts + uzun | `blender-sahna.py --loy` → «rasm» / animatik 12 fps |

## 1. 2D uslublar (qogoz, akvarel, komiks, siluet, piksel)
1. multijanr-short skill bo'yicha loyiha yasaladi (odatdagidek).
2. `GET /api/bilim?f=uslub-kit.js` → loyihada `web/uslub.js`. `web/index.html`: `core.js → genres.js → uslub.js → timeline.js → scene.js`.
3. Komiks/piksel shrifti: `npm i @fontsource/bangers @fontsource/press-start-2p` (bo'lmasa oddiy shrift qoladi).
4. `scene.js`: `useGenre('<janr>'); useUslub('<uslub>');` — keyin STYLE'ga qo'shimcha o'zgartirish mumkin.
5. Qahramonlar (`char`) avtomatik moslanadi. Buyumlarni `uq(() => { … })` ichida chiz — qog'ozda soya oladi, siluetda qora bo'ladi.
6. Uslubga xos qoidalar:
   - **qogoz** — ranglar tekis (gradientsiz), konturlarsiz; har qatlam alohida `uq()` — soya qatlamlarni ajratadi. Kamera sekin, parallaks kuchli.
   - **akvarel** — och, iliq palitra; mayda detal kam; yozuvlar effektdan keyin aniq chiziladi. Render ~2× sekin — sinovni 3–4 kadrda qil.
   - **komiks** — `useGenre('comedy')` bilan; yorqin to'yingan ranglar; `bubble()` nutq pufaklari, `speedLines()`, `flash()`; matn katta harflar bilan.
   - **siluet** — fon: iliq gradient devor, yoritilgan eshik/deraza/chiroq (`uq()` dan TASHQARIDA chiz — rangli qoladi). Qahramon va buyumlar — qora. Yuz ifodasi ko'rinmaydi: his-tuyg'u — poza, harakat, ovoz.
   - **piksel** — ekran 135×240 ga tushirib, 6 darajali palitra bilan kattalashtiriladi; yozuvlar effektdan keyin. PS2P shrifti keng — matn o'lchami ~0.55×.
7. QA: 3 ta still (`render.mjs stills`) → ko'rib tekshir → keyin to'liq render.

## 2. Blender uslublari (blender, diorama)
**Qaysi yo'l:**
- Dialogli skit «Maktab ko'chasi» qahramonlari bilan (Bek, Mohira, Jasur) → `shablon/studiya3d` (epizod JSON, `yasash.sh`; egasi `s3d.zip` beradi). Bu to'liq animatsiya (lab, ko'z, kliplar).
- Boshqa har qanday 3D sahna (uy, dastarxon, mehmon, maslahat, fakt) → `bilim/blender-sahna.py`.

**blender-sahna.py ish tartibi:**
1. `uv venv -p 3.11 .venv && uv pip install -p .venv bpy==5.0.1` (bir marta).
2. `GET /api/bilim?f=blender-sahna.py` → `sahna3d.py`. Namuna: `.venv/bin/python sahna3d.py --misol --tez` (~1 daqiqa, 3 kadr + MP4).
3. `kadrlar.py` yoz: `sys.argv += ["--format", "shorts"]` (+ `"--lowpoly"` dioramada) → `from sahna3d import *` → `xona()`, `eshik()`, `deraza()`, `soat()`, `lagan()`, `qandil()`, `gilam()`, `korpacha()`, `xontaxta()` → `qahramon(...)` → `yoruglik("tun_xona"|"kun_xona"|"studiya")` → `kamera()`.
4. Ssenariy har satri = 1 kadr (8–14 ta, 2–4 s): `kadr("05", lambda: (poza(a, bosh=25, qol_o=20), kamera_joy(k, joy, a["bosh_markaz"], lens=40)))`.
5. Avval `--tez` bilan hammasi (≈20 s/kadr) → varaq qilib ko'r → keyin `--tez` siz (≈1–1,5 daqiqa/kadr, fon rejimida).
6. `animatik([("01", 3, "zoom_in"), ("02", 2.5, "ongga"), …], "ish/video.mp4", ovoz="ovoz.wav", musiqa="musiqa.mp3")` — harakatlar: zoom_in, zoom_out, chapga, ongga, tepaga, pastga, tinch, titrash.

**qahramon() parametrlari:** `poza` turish|otirish · `kiyim` palto|nimcha|koylak|kuylak · `bosh_kiyim` kepka|doppi|romol|None · `ifoda` xursand|charchagan|hayron|jahldor|xotirjam|qayguli · `qol_o`/`qol_ch` yon|silkitish|piyola|belda|korsatish · `rang`, `rang2`, `shim`, `teri`, `soch`, `moylov`, `sumka`, `yaw`, `boy`.
Ifoda kadrlar orasida o'zgarishi kerak bo'lsa — o'sha qahramonni ikki nusxada yarat va keraksizini kadrda `yashir(q)` bilan yashir (`yashir(q, False)` — qaytarish).

**Cheklovlar:** bulutda (2 CPU) uzluksiz animatsiya yo'q — harakat kamera siljishi va kadr almashinuvidan. Lab sinxroni yo'q: gapiruvchini yaqin kadrda ko'rsat, ovoz ustidan. To'liq animatsiya kerak bo'lsa — egasining kompyuterida (Blender MCP).

## 3. Stickman va 2D multfilm
- stickman — `growkaz-stickman:make-2d-video` (9:16 yoki 16:9; uzun video uchun yagona 2D yo'l).
- multfilm/detektiv — multijanr-short odatiy janrlari; `uslub.js` kerak emas.

## 4. Ssenariyga ta'siri
- Uslub ssenariy ritmini o'zgartiradi: siluet/akvarel — sekinroq, ertaksimon; komiks/piksel — tez, zarbli, qisqa so'zlar; Blender — kam kadr, har biri ma'noli poza.
- Variantlarda `"uslub":"<id>"` majburiy (uslub berilgan bo'lsa). Uslub tur bilan mos kelmasa (katalogdagi «Mos turlar»), boshqa mos uslub tanla va izohda yoz.

## 5. ARALASH video — standart (egasi qoidasi, 2026-11-21)
Auditoriya bir xillikdan tez zerikadi: **bitta videoda 3–5 uslub**, har sahnaga mazmuniga mos.
- Moslik: hook va yakun → kinetik; joy/yo'l/davlat → xarita; raqam/taqqoslash → infografika; sana va dalillar zanjiri → taxta; dialog → chat, multfilm yoki loy; inshoot/kosmos/qurilma → ilmiy3d; mahsulot → demo.
- Uslub har 4–10 s da almashadi; bir uslub ketma-ket ikki sahnada emas. Oxirgi videolar kombinatsiyasi takrorlanmaydi (buyruqda ro'yxat beriladi).
- Ssenariyda har sahna boshida `[uslub: id]`; natijada `"uslub":"aralash","uslublar":[...]`.
- Yig'ish — **motion-kit** (bitta `video.json`): umumiy ovoz, so'z-bo'lak subtitr, musiqa (ovoz ostida avtomatik pasayadi), SFX, «whip» o'tishlar. Boshqa dvigatel sahnalari oldindan yasaladi: 2D/stickman → MP4 → «klip» sahnasi; Blender → PNG → «rasm» sahnasi.
- Namuna: «The king who measured a year» (Ulug'bek, 40 s, ingliz) — kinetik → xarita → ilmiy3d → infografika → taxta → ilmiy3d → kinetik.

## 6. Motion-kit (`motion-kit.mjs`) — video.json
O'rnatish: `npm i playwright-core d3-geo topojson-client world-atlas @fontsource/montserrat @fontsource/inter @fontsource/playfair-display @fontsource/special-elite @fontsource/caveat`.
Buyruqlar: `node motion-kit.mjs video.json --varaq` (har sahnadan 3 kadr — QA) → `--kadr 12.5` (bitta kadr) → `node motion-kit.mjs video.json` (MP4; 40 s ≈ 4–6 daq).
```json
{"format":"shorts","fps":30,"davomiylik":40.6,"aksent":"#e8b23a","ovoz":"ovoz.wav","vaqt":"ovoz.vaqt.json",
 "musiqa":{"fayl":"m.mp3","bosh":36,"vol":0.2},"otish":"whip","sfx":[{"fayl":"whoosh.mp3","t":7.4,"vol":0.4}],
 "sahnalar":[
  {"tur":"kinetik","bosh":0,"oxir":7.5,"subtitr":false,"fon":"#f2e8d5","rang":"#1a1410","zarb":[6.35],
   "qatorlar":[{"g":0,"t":0.35,"matn":"IN 1437,","uslub":"outline","ket":5.1},{"g":1,"t":6.3,"matn":"{58}","uslub":"sariq","olcham":420,"kirish":"zarb"}]},
  {"tur":"xarita","bosh":7.5,"oxir":12.3,"markaz":[66,38],"aylanish":-42,"zoom":[1,1.6],"yol_vaqt":[0.2,3.6],"ajrat":["860"],"sarlavha":"Ulugh Beg",
   "yol":[[108.94,34.34,"Xi’an"],[66.96,39.65,"Samarkand",true],[64.42,39.77,"Bukhara",false,"chap"]]},
  {"tur":"rasm","bosh":12.3,"oxir":18.5,"fayl":"kadr.png","harakat":"zoom_in","belgilar":[{"t":1.1,"matn":"R = 40 m","izoh":"…","x":110,"y":820}],"hisob":{"t":4.1,"gacha":1018,"matn":"stars charted","y":250}},
  {"tur":"infografika","rejim":"taqqoslash","kartalar":[{"nom":"…","t":0.2,"qt":[0.6,1.9],"qism":[[365,"d"],[6,"h"]]}],"farq":{"t":5.9,"matn":"Δ 58 s"}},
  {"tur":"taxta","elementlar":[{"tur":"foto|eslatma|gazeta|muhr|qolyozma","x":120,"y":260,"w":520,"t":0}],"iplar":[[0,1,0.8]],"kamera":[{"t":0,"x":640,"y":700,"z":1.05}]},
  {"tur":"chat","nom":"Mehmon","xabarlar":[{"t":0.3,"kim":"l","matn":"…","vaqt":"21:40"}],"yozmoqda":[[1.2,2.0]]},
  {"tur":"demo","ekran":"ilova.png","lupa":{"t":1,"x":0.5,"y":0.5,"zoom":1.7},"bosish":[{"t":1.6,"x":0.5,"y":0.5}]},
  {"tur":"klip","fayl":"2d_sahna.mp4","dan":0}
 ]}
```
- Vaqtlar ovozdan: `ovoz.vaqt.json` (har satr bosh/oxir) — sahna chegaralari satr oralig'iga qo'yiladi. `subtitr:false` — kinetik va matnli sahnalarda.
- Inglizcha ovoz: Kokoro (`pip install kokoro-onnx`, model GitHub releases `thewh1teagle/kokoro-onnx` model-files-v1.0), ovoz `af_heart` (eng yuqori sifat) yoki `am_michael`; satr tezligi 0.85–1.05.
- QA: varaqni ko'r (matn chetga chiqmaydi, yozuvlar subtitr bilan ustma-ust emas), faktlar manbali, so'ng to'liq render.

## 7. Motion-kit v2 — sifat darajasi (2026-11-21 kech, egasi namunalari asosida)
Yuqoridagi v1 sahnalari ishlayveradi, lekin **yangi videolar v2 bilan**: `"mavzu"` (arxiv/neon/kolaj/editorial/kino), `"tur":"kompozitsiya"` qatlamli kadrlar, kinetik subtitr, kamera harakati, 8 xil o'tish, tekstura va yorug'lik ustqatlamlari. Kadr 1,5–3 s, matn iyerarxiyasi, «qo'l izi» bezaklari. To'liq qo'llanma va QA ro'yxati: **`video-sifat.md`**; namuna generator: `namuna-motion-v2.py`.
Qo'shimcha shriftlar: `npm i @fontsource/cinzel @fontsource/im-fell-english @fontsource/anton @fontsource/archivo-black @fontsource/permanent-marker @fontsource/courier-prime @fontsource/bebas-neue @fontsource/oswald`.


## Kutubxona uslublari (Studiya OS → Sinov maydoni → Laboratoriya, 2026-11-22)
Egasi 4 laboratoriyada (ovoz, vizual, matn, ssenariy) uslublarni sinaydi, har namunaga izoh va baho qoldiradi, yoqqanini loyihaga biriktiradi (har turdan 1–2 ta).
Buyruqda **«LOYIHA USLUBLARI»** qatori bo'lsa — shu uslublar majburiy: ovoz (dvigatel, ohang, miks), vizual (kod: `media-kit/uslublar/<papka>/video.html`), matn (ekrandagi yozuv, caption), ssenariy (tuzilma). Egasining izohi uslub tavsifidan ustun.
Laboratoriya buyrug'i (`LAB: …`) — faqat namuna yasash: hech qayerga joylanmaydi; natija `labNamuna` amali bilan uslub kartasiga qaytadi.
5-tur — **montaj** (2026-11-23): kamera harakati, o'tish, effekt texnikalari; loyihaga 6 tagacha biriktiriladi, har videoda mosi 1–3 tasi ishlatiladi. Retseptlar va loyihalar jadvali: `media-kit/montaj/README.md`. Egasi tasdiqlagan 16 ta texnika o'z loyihalariga biriktirilgan: Avtomobil (01, 10, 11, 15), Kino (02, 03, 04, 06, 07, 13, 16), Ingliz tili (05, 06, 12), Multik (07, 16), Qurilish Global (08, 14), Qurilish O'zbek (09, 14).
