# media-kit/v4 — egasi tasdiqlagan uslublar kodi (2026-11-25)

Standart: `bilim/uslub-v4.md` (avval o‘sha o‘qiladi). Bu papkada har loyihaning **ishlaydigan namuna filmi**: dunyo va modellar tayyor, yangi video uchun faqat ssenariy qismi (hodisalar, kamera kalitlari, matn, gap vaqtlari) o‘zgartiriladi.

## O‘rnatish (har sessiyada bir marta)
```bash
export STUDIYA_AGENT_KEY=<agent kaliti>
curl -s -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" "https://studiya-os.vercel.app/api/bilim?f=media-kit/v4/ornat.sh" -o ornat.sh
bash ornat.sh qurilish        # yoki: multik | avtomobil | ingliz-tili
cd v4 && (nohup python3 -m http.server 8766 >/dev/null 2>&1 &)
```
Chrome: `/usr/bin/google-chrome` (bo‘lmasa `tayyorla.sh`). Render — puppeteer + SwiftShader, ~0,5–1 s/kadr, 2 jarayon parallel.

## Kadr darvozasi (2026-11-26 — egasi: «videoni 4–5 marta qayta yasash tokenni yeydi»)
Avtonom zanjirda video render qilinishidan OLDIN nazoratchi har soniyadan bitta kadrni ko‘radi:
1. **KADRLAR** (ishlab chiqaruvchi): sahna + ovoz → `python3 kadrlar.py yasa render<x>.js <davomiylik>` → `kadr30/varaq.jpg` (raqamli, matn zonasi chiziqlari) + `kNN.jpg` → `bash sahna.sh joyla <vazifa_id> <brend_id>` → `sahna:N` (sahna kodi Studiya OS bazasida saqlanadi; Zernio faqat rasm/video qabul qiladi — .tgz ni u yerga yuklamang).
2. **NAZORAT KADRLAR**: hamma kadr bir martada; qaytarsa — faqat kadr raqamlari va aniq tuzatish.
3. **KADR TUZATISH** (≤ 2 tur): `bash sahna.sh och <sahna:N> <loyiha> <ovoz_url>` → faqat o‘sha soniyalar kodi → `kadrlar.py … --faqat 3,7` → faqat shu kadrlar qayta.
4. **VIDEO** — sahnadan RENDER (dizayn o‘zgarmaydi) → **NAZORAT HARAKAT**: faqat kamera silliqligi, ketma-ketlik, qotish, ovoz–tasvir, miks (≤ 1 qayta). Qoida buzilmagan bo‘lsa urinishlar tugaganda ham joylanadi; yangi ssenariy zanjiri o‘zi boshlanmaydi.

## Ish tartibi (hamma loyiha)
1. Ovoz → gap vaqtlari `[[boshlanish, tugash], …]` → ssenariy faylidagi `S` massiviga. O‘zbekcha ovoz tezlashtirilmaydi (uslub-v4 §0.6).
2. Ssenariy faylini tahrirla → `npx esbuild src/<fayl>.js --bundle --format=esm --alias:xatlas-web=./src/stub.js "--banner:js=globalThis.process=globalThis.process||{env:{NODE_ENV:'production'},emitWarning(){}};" --outfile=dist/<fayl>.js` (banner — «process is not defined» xatosiga qarshi; `/api/bilim` 2026-11-26 dan .js ni asl ES modul holida beradi).
3. **Avval kadrlar:** `node render<x>.js chiq stills 0.5,3,7,…` → varaq → o‘zing ko‘r, tuzat. Keyin har 0,5 s dan zich varaq.
4. To‘liq render: `node render<x>.js kadr frames 30 <davomiylik> 0 2 &` va `… 1 2 &` (2 jarayon) → `ffmpeg -framerate 30 -i kadr/f_%05d.jpg -i miks.wav -c:v libx264 -crf 22 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart video.mp4`.
5. Miks: `media-kit/ovoz-miks.py` (musiqa −23 dB, SFX ≤ 6 ta, −14 LUFS).
6. **3D kod yozganda yoki tuzatganda** (yorug‘lik, soya, material, harakat, sekin render): `bilim/threejs/README.md` — qaysi faylning qaysi bo‘limi (faqat o‘sha bo‘limni o‘qi). Kitlar three 0.187 da: `PCFShadowMap` (Soft emas), `envMapIntensity` faqat materialning o‘z `envMap`i bo‘lsa ishlaydi — tasdiqlangan ko‘rinishni egasisiz o‘zgartirma.

## Loyihalar
| Loyiha | Fayllar | Yangi videoda nima o‘zgaradi |
|---|---|---|
| Qurilish Global / O‘zbek | `qurilish/qg2.js`, `qg2.html`, `renderq2.js`, `gen.py` (Kokoro) | `S` (gap vaqtlari), `K` (kamera kalitlari), `HL` (sarlavhalar), `labs` (yorliqlar), «animatsiya obyektlari» bo‘limi (mavzu hodisalari). Uy, hovli, kesib ochish (`pivot`), ob-havo, yorug‘lik, kompozer — o‘zgarmaydi. O‘zbek versiyasi: faqat `S`, `HL`, `labs` (metrik) — `K` vaqtlari yangi `S` ga moslanadi. |
| Avtomobil | `avtomobil/avto-kit.js` (dunyo: chorraha, `car(sedan|suv|damas, rang)`, bino, daraxt), `avto-film.js` (namuna ssenariy), `renderaf.js` | faqat `avto-film.js`: `window.TV` vaqtlari, mashinalar yo‘li, variantlar, qoida kartasi. |
| Multik | `multik/film.js` (qulf namunasi, B «iliq x-ray»), `overlayFilm.js`, `renderf.js` | obyekt modeli va hodisalar; `vo/vaqt.js` — `window.VT = [{t, s, e}, …]` (gap matni, boshlanish, tugash); teksturalar `tex/<ID>/…` — ambientCG CC0: `https://ambientcg.com/get?file=<ID>_1K-JPG.zip`. |
| Ingliz tili — «Dialog 3D» (egasi 2026-11-28) | `ingliz-tili/kafe3d.js` (3D kafe + Kenney Mini Characters CC0: `ROL`, kamera `KAM`), `kafe3d.html`, `core.js` (vaqt chizig‘i `T`, pufakchalar, karta), `style.css` (v5 Fredoka), `rendere.js` (`PAGE=kafe3d.html node rendere.js …`) | `ROL` (qahramon modeli, joyi, animatsiya bo‘laklari), `KAM` (shot-reverse kalitlari; qahramon almashganda kesish), kerak bo‘lsa sahna buyumlari; dialog matni, `T`. **Real/stok surat, `foto.html`, `tayyorla-foto.py`, `media.py` ISHLATILMAYDI** (eski yo‘l). |
| **Texnika** (v2, 2026-11-26 — buyum TANLASH) | **`texnika/vitrina.js`** (asosiy: studiya, podiumlar, buyumlar `muzlatgich` · `kir` · `konditsioner` · `televizor` · `plita` · `quti`; nom chipi + baho ✓/✕/!, narx yorlig'i, sm o'lcham chiziqlari, ochiladigan muzlatgich eshigi, xulosa paneli), `vitrina.html`, `renderv.js`, `namuna-vitrina-vaqt.js`. Xona kodi (faqat «buyum o'z joyida» sahnasi): `texnika.js`, `texnika.html`, `rendert.js` | faqat «SSENARIY QISMI»: `KICK`, `MAHSULOT` (≤ 3 variant: tur, o'lcham sm, nom, narx, baho), `SAHNA` (har bo'lak = ovoz gapi: sarlavha, faza, kamera fokus/burchak, ko'rinadigan chip/narx/baho/o'lcham/eshik/xira/panel), `MANBA`; ovoz vaqtlari `vo/vitrina-vaqt.js` (`window.VT`, `window.DUR`). Bir kadrda ≤ 3 raqam. TAQIQ: buyum o'z xonasidan tashqarida, tepadan qiyshiq reja, zigzag yo'l, ekranda formula. Ovoz: `ovoz-gapiring.py --ovoz f1 --rol assistant_formal --ohang warm`. |

**Matn zonasi (2026-11-26, egasi talabi — matn vizualni to‘smaydi):** `zona.js` — `kadrla()` asosiy obyekt qutisini 640–1430 px zonaga sig‘diradi (kamera tasviri `setViewOffset` bilan kichrayadi/suriladi), `markazla()` dunyo-sahnada kamera nishonini zona markaziga tushiradi, `aralash()` ikkisini sakrashsiz aralashtiradi, `yorliqJoy()` yorliqni obyekt yoniga qo‘yadi. Ingliz tili (Dialog 3D): pufakcha joyi `kafe3d.js` dagi `bosh()` — gapirayotgan qahramon boshining ekrandagi qutisi (`window.BGAT`) bo‘yicha avtomatik; foto/yuz aniqlash ishlatilmaydi. Sarlavha 288–620 px dan chiqmaydi (uzun bo‘lsa kichrayadi).

Sahna to‘g‘ri chiqishi uchun: obyekt kadrning pastki ⅔ qismida (sarlavha tepada), kamera nishoni obyektdan biroz yuqorida; kamera kalitlari orasida monoton interpolatsiya (`herm`) — «sakrash» bo‘lmaydi.
