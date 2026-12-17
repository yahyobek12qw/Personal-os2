# Multik — 3D tushuntiruvchi kit (v1, 2026-11-24)

**Egasi qarori (2026-11-24 23:13):** Multik endi «Case File» tarixiy hikoyalar emas. Mavzu — **layfxaklar, kundalik narsalar qanday ishlaydi, odamlarga foydali bilim** (ingliz, global). Vizual — **shu 3D uslub** (Three.js). 2D varianti ham bor, lekin hozircha faqat 3D. Namuna video: «Why padlocks have a tiny hole» (qulf, yomg'ir, kesim).
Sifat darajasi va 7 ta trend namunaning tahlili: `loyihalar/multik/namuna-standart-2026-11.md`. Fayllarni olish: `curl -s -H "Authorization: Bearer agent:<KALIT>" "https://studiya-os.vercel.app/api/bilim?f=media-kit/multik-3d/<fayl>"` (javob JSON bo'lsa `matn` maydoni) — README, scene3d.html, overlay.js, overlay.css, story.js, render.js, mix.py, words.js. Birinchi joylangan video: YouTube/Instagram, 2026-11-24 23:37.

## 1. Format
- Ingliz tili, Shorts 1080×1920, 30 fps. Uzunlik: ovoz + 1,3 s (birinchi videolar 15–25 s; keyin 30–45 s gacha).
- Ovoz: Gemini TTS **Charon** (`/api/os` `ovozGemini`, uslub: «calm, wry documentary narrator; clear and confident, slightly playful»). Gaplar orasiga `<short pause>`.
- Fakt — 2 mustaqil manba; ba'zi turlarda boshqacha bo'lsa — «on many …».

## 2. Ssenariy formulasi (30–45 so'z ≈ 15 s; 80–110 so'z ≈ 35–45 s)
1. **0 s:** mavzu obyektining o'zi + savol («See this tiny hole under a padlock?»).
2. **Burilish:** «It's not a keyhole.» / «Rostmi?» turidagi paradoks.
3. **Gipotetik muammo:** «If it had no …» — nima buzilardi (zang, muz, qizish…).
4. **Yechim:** obyekt qanday ishlaydi (oqim strelkalari, tomchilar, issiqlik).
5. **Bonus — amaliy maslahat:** «Lock stuck? Oil goes right here.»
6. **Loop:** birinchi kadrga qaytadi + «Now check yours.» + izoh savoli.
Har gap = bitta vizual hodisa. Raqam, birlik, holat — kadrda (yorliq yoki HUD).

## 3. Vizual qoidalar (namunalardan)
- **Bitta dunyo** (masalan: yomg'irdagi eshik va ilgakdagi qulf) — butun video shu joyda, yorug'lik o'zgarmaydi. **Kesish yo'q**, o'tish — kamera harakati (dolly-out, kran, push-in, obyekt bo'ylab yurish).
- **Kesim-reveal:** obyektning old yarmi siljib ketadi, ichi ko'rinadi (pinlar, prujina, kanallar).
- **Oqim grafikasi:** ko'k strelka/tomchi — suv, to'q sariq — issiq/moy; termometr HUD.
- Matn: bob yorlig'i «01 · THE HOLE» (Mono, oltin), sarlavha Fraunces 900 + rangli kursiv, karaoke subtitr Inter 800 (y=1236, to'q plashka ustida), obyektga bog'langan yorliqlar (Mono pill). Brend: «INKFRAME» chap yuqorida xira.
- Ranglar: oltin #F2C14E (asosiy), qizil #FF5A4E (xavf), ko'k #7CC8FF (suv/muz). Fon — qorong'i, iliq kalit yorug'lik + sovuq rim.
- Kompozitsiya (9:16): obyekt 500–1400 px oralig'ida. **Xavfsiz zona (nazoratchi, 2026-11-24):** yuqori 288 px va pastki 480 px da matn yo'q — bob/chip/HUD y≥300, sarlavha y=345, subtitr y=1250. Yorliq kadrdan chiqmasin va subtitrga tegmasin (dx/dy ni obyekt joyiga qarab tanla).

## 4. Fayllar
| Fayl | Nima |
|---|---|
| `scene3d.html` | Namuna sahna (qulf). Yangi video: nusxa ol, `qulf` va `eshik` qismlarini yangi obyekt/dunyo bilan almashtir. `setT(t)` deterministik (vaqtdan boshqa holat yo'q), kamera — `K` (vaqt, pozitsiya, nishon), Hermite bilan silliq. |
| `overlay.js`, `overlay.css` | Matn qatlami (sarlavha, bob, chip, HUD termometr, yorliqlar, karaoke). O'zgartirmasdan ishlat. 2026-11-25 dan: subtitr va yakuniy savol to'q plashkada (y=1236); yorliq qutisi kadr ichiga avtomatik qisiladi (x 48–1032, y 665–1180) — sarlavha va subtitrga tegmaydi. Sarlavhani chip bilan bir vaqtda ko'rsatsang — title'ga `top: 392` ber. |
| `misollar/samolyot-oynasi/` | 2-namuna sahna (38,6 s, Charon): kabina devori + 3 qatlamli oyna, devor yonga siljib ketadi, qatlamlar ajraladi (exploded view), havo zarralari teshikdan bo'shliqqa oqadi, «teshik bo'lmasa» — ikkala oyna qizil, bonus — qirov eriydi, loop. Osmon — ichkaridan ko'rinadigan sfera (chok yo'q) + oy + bulut tekisliklari. Mustaqil nazorat: OK 8/10. |
| `story.js` | Shu videoning matn rejasi: titles, chapters, chips, temp, labels (anchor nomlari sahnadagi `anchors` bilan bir xil), endq. |
| `words.js` | `window.VO={words:[{w,s,e}],phrases:[[a,b],…]}` — ovoz so'z vaqtlari (faster-whisper, word_timestamps). |
| `render.js` | puppeteer-core (sahifa `http://127.0.0.1:8765/` dan ochiladi) + Chrome SwiftShader. `node render.js scene3d.html out stills 0,2.5,…` yoki `… frames 30 <dur> <worker> <n>`. `WARP=warp.json` — sahna vaqtini boshqa ovozga moslash. |
| `mix.py` | Miks namunasi (`SND`, `OVOZ`, `WARP`, `CHIQ`, `DUR` muhit o'zgaruvchilari; SFX fayllari — BigSoundBank `https://bigsoundbank.com/UPLOAD/mp3/<ID>.mp3`, Mixkit `https://assets.mixkit.co/active_storage/sfx/<ID>/<ID>-preview.mp3`, musiqa `https://assets.mixkit.co/music/121/121.mp3`): ovoz + Mixkit musiqa (−21 dB, sidechain) + yomg'ir + SFX (BigSoundBank CC0, Mixkit) → −14 LUFS. |

## 5. Qadamlar
1. `npm i three@0.170.0 puppeteer-core @fontsource/fraunces @fontsource/inter @fontsource/jetbrains-mono`; kit papkasida `python3 -m http.server 8765`.
2. Ovoz (Charon) → `silenceremove` + `loudnorm=I=-16` → so'z vaqtlari → `words.js` (+0,1 s siljish).
3. Sahna: oddiy geometriya (RoundedBox, Cylinder, Torus, Shape, Instanced zarralar), PBR metall/yog'och kanvas teksturasi, RoomEnvironment (PMREM), SpotLight soyasi, ACES, bloom 0.22. Kamera fov 36; 2 birlik obyektni to'liq ko'rsatish uchun masofa ≈ 8.
4. **Kadrlar varag'i** (12–14 still) → o'zing ko'r → kamida 2 marta tuzat (obyekt kadrdan chiqmasin, yorliqlar ichida, nur/emissive kuydirmasin, kameraga yaqin zarra yashirilsin).
5. Render: 2 jarayon (~1,2 s/kadr) → `ffmpeg -framerate 30 -i f_%05d.jpg -i mix.wav -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart`.
6. Miks: har hodisaga SFX (pop — yorliq, whoosh — kamera, tomchi, muz, metall). Musiqa ovozdan ≥ 11 dB past.
7. QA (nazoratchi): `namuna-standart` §7 mezonlari + `eshit.py --miks` + `korish.py`.

## 6. Saboqlar (1-sinov)
- 9:16 kadr tor: dastlab kamera juda yaqin edi — obyekt tanilmadi. Har bosqichda obyekt butunligicha tanilsin, keyin detalga kir.
- Muz — oq emissiv quti bo'lib kuydi: rangni och ko'k, emissive past qil.
- Moy nuri (sprite) yaqin kamerada kadrni yopdi — kichik masshtab.
- Yorliqlar 2D/3D da obyekt joylashuviga qarab kesildi — har versiyada still bilan tekshir.

- 1-sinovda nazoratchi «QAYTAR» berdi: subtitr pastki 25 % da, HUD va chip yuqori 15 % da edi; zang binafsha ko'rindi; «Stuck?» sarlavhasi gapdan oldin chiqdi. Hammasi tuzatildi (yuqoridagi pozitsiyalar).
- Ovoz Charon'da Kokoro'dan sekinroq — vizual vaqtlarini `WARP` (yangi→eski vaqt, ibora chegaralari bo'yicha) bilan moslang; SFX vaqtlari ham shu bilan ko'chiriladi (`mix.py`, `o2n`).

## 7. Saboqlar (2-video, samolyot oynasi, 2026-11-25)
Agent zanjirida #140/#161 ikki marta 6/10 bilan qaytdi; zaxira video shu saboqlar bilan 8/10 oldi:
- **Kulrang-xira kadr bo'lmasin:** kabina devori to'q (#77706a), hemisphere ≤ 0.35, environmentIntensity ≈ 0.3, shisha shaffofligi 0.07–0.09 (aks holda oyna sut rang bo'lib qoladi). Fon — tungi osmon sferasi, bulut va oy (qora bo'shliq ham, kulrang tuman ham emas).
- **Hook:** teshik kadr markazida (y≈900–1100), kattaligi ≥ 300 px, subtitr plashkasidan yuqorida, sarlavhaga tegmasin — kamera nishonini teshikdan sal yuqoriroq qo'y.
- **Subtitr o'qilishi:** faqat to'q plashkada (overlay.css). Whisper xatosini tuzat (masalan «pains» → «panes»).
- **Yorliq langari** kadrda ko'rinadigan nuqta bo'lsin (obyektning pastki/ichki qismi); langar kadr tashqarisida bo'lsa chiziq ekrandan chiqib ketadi.
- **Kameraga yaqin zarralar** (masofa < 1,3) yashirilsin — aks holda katta xira sharlar.
- **Tekislik osmonlar chok beradi** — `SphereGeometry(30)` + `BackSide` ishlat.
- Oxirgi 3 s ham kamera harakatda; oxirgi kadr = birinchi kadr (loop); oxirgi savol subtitr o'rnida, plashkada.
- Ovoz tasdiqlangan bo'lsa, video qaytganda **faqat vizualni** qayta yasa — ssenariy va ovozni saqla.
