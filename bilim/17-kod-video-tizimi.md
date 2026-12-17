# 17. Video tizimi — ikki yo'l: 📷 REAL MEDIA (0-bo'lim) va 🎨 2D (1–8 bo'limlar)

**Qaror (egasi, 2026-11-22 kech):** har video boshida chat egasidan so'raydi — **📷 Real media** yoki **🎨 2D**. Tanlov buyruqda yoziladi va shu bo'yicha ishlanadi:
- **«Dvigatel: real»** (yoki «VIZUAL: REAL MEDIA») → shu **0-bo'lim**: haqiqiy surat va video, har loyiha o'z uslubida (`loyihalar/<loyiha>/brendbuk.md` §4). 2D skillari va chizilgan qahramon ishlatilmaydi.
- **«VIZUAL: 2D (egasi tanlagan)»** → **1–8 bo'limlar** va `uslublar.md`: buyruqdagi «Dvigatel:» qatori bo'yicha `multijanr-short`, `growkaz-stickman`, `uslub-kit.js`, `blender-sahna.py`, `motion-kit.mjs`. Real media qoidalari bu videoga tegishli emas.
- Buyruqda vizual belgisi umuman yo'q (eski/avtomatik) — real media.
Ovoz, musiqa va QA qoidalari ikkala yo'lda ham amalda.

## Tabiiy ovoz va miks — «B» uslubi (egasi tasdiqlagan 2026-11-22, BARCHA loyihalar, real va 2D)
Egasi: «oldingi ovozlarga qaraganda bu yaxshiroq — hozircha shunda qolamiz». Namuna: Sinov maydoni → Uslublar kutubxonasi → «Tabiiy hikoyachi (B)».
1. **Matn gapirish uchun:** qisqa gaplar, «Xo‘sh», «…», savollar; raqam va qisqartmalar so'z bilan (`aytilishi`).
2. **Har gapga o'z hissiyoti** (`satrlar.json`): hook — hayratda/qiziqtiruvchi, tushuntirish — xotirjam, savol — kinoyali, yakun — mehribon. Hammasi bir xil «xotirjam» bo'lmaydi.
3. **Tezlik 0.97–1.03** gapga qarab; **pauzalar turlicha 0.2–0.65 s** (hook'dan keyin uzunroq, savoldan oldin qisqa). Hammasi 0.3 s emas.
4. **Miks — faqat `media-kit/ovoz-miks.py`:** ovozga ishlov (HPF 85 Hz, 300 Hz −2.5 dB, 3.8 kHz +2 dB, de-esser, kompressor 2.5:1, kichik xona akustikasi); musiqa −23 dB + yumshoq ducking 2.5:1 (40/600 ms); atmosfera foni −27 dB (loyihaga mos: Avtomobil — ko'cha, Kino — kinozal, Qurilish — qurilish maydoni yoki xona, Ingliz tili — kafe/ko'cha, Multik — arxiv xonasi yoki proyektor); SFX 2–4 ta, haqiqiy, −17 dB; yakun loudnorm −14 LUFS, TP −1.5, qattiq limiter YO'Q.
5. **Taqiqlangan:** musiqa −15 dB va 6:1 sidechain («nafas oladigan» musiqa), multfilm whoosh/pop/boing (2D komediyadan tashqari), hamma gapga bir xil hissiyot va pauza.
6. Ingliz ovozi (Kokoro): xuddi shu miks; gapga qarab `speed` 0.95–1.02.

## Montaj texnikalari kutubxonasi (egasi tasdiqlagan 2026-11-23, 16 ta)
- Retseptlar: `media-kit/montaj/` (README, `kit.py`, 16 skript, shriftlar, `tayyorla.sh`). Har biri real footage (Pixabay) bilan ishlaydi: OpenCV, rembg, optik oqim, ffmpeg.
- Kutubxona turlari: «montaj» (01–04, 06, 13–15: speed ramp, crash zoom, dolly zoom, parallaks, match cut, kino opener, split-screen, border break), «matn» (05 masked text, 10 text behind subject, 11 so'zma-so'z subtitr, 12 kinetik tipografiya), «vizual» (07 retro film, 08 glitch, 09 kollaj, 16 komiks).
- Buyruqdagi «LOYIHA USLUBLARI» qatorida MONTAJ bo'lsa — har videoda mavzu va sahnaga mos **1–3 tasini** ishlat (hammasini bir videoga tiqma) va natijada qaysilarini ishlatganingni yoz. `parametr.kod` — tayyor retsept: footage, matn va rangni mavzuga almashtir, texnikani saqla.
- Matn har doim platforma tugmalaridan tashqarida turadi (yuqori 15%, pastki 25%). Text behind subject faqat toza fon plastinasi + farq niqobi bilan qilinadi (10-retsept), aks holda matn odam oldiga chiqib qoladi.

## 0. Real media quvuri (asosiy)

### 0.1 Avval o'qi (`/api/bilim?f=…`)
1. `loyihalar/<loyiha>/brendbuk.md` (§4), `loyihalar/<loyiha>/vizual-tadqiqot-2026-11.md`, `loyihalar/<loyiha>/README.md`.
2. `loyihalar/ishlab-chiqish-tartibi.md` §6–7 (kadr, montaj, QA).
3. `media-kit/README.md` — manbalar xaritasi va litsenziyalar.
4. Namuna (ishlaydigan quvur — noldan yozma, nusxa olib moslashtir): `media-kit/<papka>/kadr1.html` va `media-kit/<papka>/test-01/` (`video.html`, `kadrlar.mjs`, `miks.py`, `satrlar.json`, `manbalar.md`).

| Loyiha | Papka | Uslub (qisqa) | Namuna video |
|---|---|---|---|
| Avtomobil | `avtomobil` | real yo'l kadri + YHQ belgilari, sariq/qizil aksent | test-01 (YHQ test №1) |
| Multik (Inkframe) | `multik` | arxiv ishi: eski foto/film + qog'oz yorliqlar | test-01 (Corrigan 1938) |
| Ingliz tili | `ingliz-tili` | real vaziyat (kafe, ko'cha) + ikki tilli subtitr | test-01 (`yig.py` — ikki tilli ovoz) |
| Qurilish Global | `qurilish-global` | Home Check: real uy kadri + inspektor belgilari | test-01 (tarnov; `en.py` — inglizcha ovoz) |
| Kino | `kino` | Kadr siri: film kadri + tahlil grafikasi (`kino/huquq.md`) | test-01 («Steamboat Bill, Jr.», 1928) |
| Qurilish (O'zbek) | `qurilish-uz` | Uy tekshiruvi: real o'zbek uyi kadri | yo'q → `qurilish-global/test-01` quvuri + `qurilish-uz/kadr1.html` uslubi |

### 0.2 Muhit (har yangi sessiyada bir marta)
`media-kit/tayyorla.sh` ni yukla va `bash tayyorla.sh` (inglizcha ovoz kerak bo'lsa `bash tayyorla.sh en`) — `/home/claude/video1/node_modules` (playwright-core + shriftlar), Chrome, ffmpeg. Namunadagi `/home/claude/vNN/...` ish papkasi yo'llarini o'z papkangga almashtir.

### 0.3 Bosqichlar
1. **Ovoz:** o'zbek — Navoiy TTS (`ovoz-navoiy.py --satrlar satrlar.json --chiqish ovoz.wav`; har satr alohida wav — `avtomobil/test-01/bolak.py`); ingliz — Kokoro (`qurilish-global/test-01/en.py`); ikki tilli — `ingliz-tili/yig.py`. Edge TTS yo'q. **«Tabiiy ovoz — B» qoidalari (yuqorida) majburiy.**
2. **Media:** har sahnaga bitta real kadr (2–4 s). `STUDIYA_LOYIHA="<loyiha nomi>" STUDIYA_AGENT_KEY=<agent kaliti> python3 media.py stok pixabay "so'rov" video vertikal` → `python3 media.py sget N chiq.mp4`; foto — `stok unsplash|pixabay … foto`; arxiv — `commons`/`cget`, `prelinger`/`aget`, `nasa`/`nget`; musiqa/SFX — `mixkit`/`mget`. Har yuklash `manbalar.json` ga va Studiya OS «Tahlil → Resurslar»ga yoziladi. Qidiruv inglizcha so'zlar bilan.
3. **Tayyorlash:** video → `tay.py v kir.mp4 chiq.mp4 …` yoki `ffmpeg -ss … -t … -vf fps=30,scale=…,crop=1080:1920 -q:v 3 papka/%04d.jpg`; foto → Ken Burns (zoom/siljish `video.html` da).
4. **Kadr:** `video.html` — `window.kadr(t)`: real kadr + brend grafikasi (sarlavha, belgilar/strelkalar, subtitr 2–3 so'z, yakun kartasi). Chizma faqat real kadr USTIDA yoki kichik inset.
5. **Tekshiruv:** `node kadrlar.mjs png 1.5,4,9,… prefix` → kontakt varaq; o'zing ko'r va kamida 1 marta tuzat (subtitr o'rta 60 % da, matn chetdan chiqmaydi, kadr mavzuga mos).
6. **Render:** `node kadrlar.mjs mp4 30 video_jim.mp4` (Shorts 1080×1920; uzun — 1920×1080, `video.html` o'lchamini moslashtir).
7. **Tovush:** `media-kit/ovoz-miks.py` (tabiiy B miks) — `--ovoz ovoz.wav --musiqa … --atmosfera … --sfx fayl:soniya[:dB]`. Namunalardagi eski `test-01/miks.py` (musiqa −15 dB, 6:1) — ISHLATILMAYDI.
8. **QA:** `ishlab-chiqish-tartibi.md` §7 + `studiya-qa.md`. O'tmasa — tuzat.
9. **Yuklash:** Zernio `media_get_media_presigned_url` → `curl PUT` → publicUrl (`media_url` ≤ 20 MB, `toliq_url`).
10. **Natija matnida:** «Manbalar:» — har foto/video muallifi, sayt va litsenziya (`manbalar.json` dan, 3–6 qator).

### 0.4 Cheklovlar
- Chizilgan qahramon, 2D multfilm, stickman, Blender, AI yaratgan klip/rasm — yo'q (Coverr AI kliplari `media.py` da chiqarib tashlanadi).
- Odamlar yopiq kiyimda; tanilgan shaxs yuzini reklama yoki hazil uchun ishlatma.
- Kino: `loyihalar/kino/huquq.md` — yangi filmdan parcha ≤ 5–8 s, jami ≤ 30 %, ustida sharh; to'liq film va piratlik yo'q. Jamoat mulki filmlar (archive.org, Commons) — afzal.
- Media topilmasa (limit, blok) — `media-kit/README.md` xaritasidagi boshqa manba. Umuman bo'lmasa — `holat=xato` + aniq sabab; o'zingcha 2D ga o'tma (vizualni egasi tanlaydi).

---

## 🎨 2D yo'li: 2D multfilm / stickman / Blender / motion (buyruqda «VIZUAL: 2D»)
## 1. Ikki dvigatel
Kod egasining akkaunt skillarida turadi, Project'da emas. Yasash paytida skill `Skill` vositasi bilan yuklanadi; uning SKILL.md'si — yasash bosqichlari bo'yicha asosiy qo'llanma. Kod Project'ga ko'chirilmaydi.

| | **2D multfilm** | **Stickman** |
|---|---|---|
| Skill | `multijanr-short` | `growkaz-stickman:make-2d-video` |
| Ko'rinish | yuzli, mimikali 2D qahramonlar; uslub janrga qarab | qora tayoqcha odamlar, rim yorug'lik, kinematik 2.5D, raqam va chizmalar, 3D kadrlar |
| O'lcham | 1080×1920, 30 fps, ko'pi bilan 60 s | 9:16 yoki 16:9, 24 fps, uzunlik cheklanmagan |
| Qachon | kundalik skit: kulgili holat, POV, maishiy sahna (20–40 s) | ijtimoiy muammo, raqamli yoki tushuntiruvchi hikoya, 45 s dan uzun, YouTube |
| Janr / uslub | asosan `comedy`; mavzuga qarab `facts`, `parable`, `mystery` | 5 uslub (emerald, ember, arctic, sakura, retro) — birinchi videoda egasi tanlaydi |
| Agent yozadi | `PLAN.md` + `web/scene.js` | `story/bible.md`, `story/shots.json`, sahna fayllari |
| Render (sandbox) | taxminan 5–8 kadr/s | 720p ≈ 2 kadr/s (47 s ≈ 11 daqiqa), 1080p ≈ 2 baravar sekin |

Skill ro'yxatda ko'rinmasa — egasiga aytiladi, o'rniga boshqa dvigatel yozilmaydi.

## 2. Oqim (bir video)
1. **G'oya:** 10 ta → egasi raqam tanlaydi.
2. **Ssenariy:** `studiya-komediya-ssenariy` → egasi tasdiqlaydi. Tasdiq ovozdan **oldin**: matn o'zgarsa ovoz qayta yasaladi.
3. **Ovoz:** Navoiy TTS → `ovoz.wav` + `ovoz.vaqt.json` (`studiya-ovoz`).
4. **Dvigatel:** skill yuklanadi. Uning «10 g'oya», «ssenariy» va «ovozingizni yuklang» bosqichlari o'tkazib yuboriladi — ular shu qoidalar bilan bajarilgan; ovoz o'rniga `ovoz.wav` beriladi.
5. **Kadrlar varag'i** → o'zing ko'r, tuzat. Keyin render.
6. **Tovush:** musiqa — haqiqiy trek (4-bo'lim), SFX, miks.
7. **QA** (`studiya-qa`) → MP4. Post chiqarish — faqat egasi «ha» degandan keyin.

## 3. TTS ni dvigatelga ulash
- **2D:** `voice.wav` = `ovoz.wav`; `script.txt` = satrlar matni (har satr — alohida gap). `timing.py` vaqtni sukutlardan oladi; gap boshlarini `ovoz.vaqt.json` bilan solishtir (±0.1 s). Farq bo'lsa `ovoz.vaqt.json` to'g'ri.
- **Stickman:** `ovoz.vaqt.json` dan vaqtli skript (SRT) yasab, `parse_script.py` ga beriladi. Whisper ishlatilmaydi (o'zbekchada aniqligi past).
- Dvigatel ovozni o'zgartirmaydi. Tezlik, pauza va ishlov TTS bosqichida hal qilinadi.

## 4. Musiqa va SFX
> 2026-11-22 dan miks darajalari — yuqoridagi «Tabiiy ovoz va miks — B» (`media-kit/ovoz-miks.py`); pastdagi eski darajalar (−13 dB, punchline jimligi) faqat 2D komediyada uslub sifatida.
- Egasi sintez qilingan fon musiqasini rad etgan. Musiqa — **haqiqiy trek** (`musiqa-va-sfx-manbalari.md`, Mixkit).
  - Stickman: `config.music.file = "input/music.mp3"`.
  - 2D: o'z mikseri (ovoz + Mixkit trek, ovoz ostida −13 dB, gapda yana −5 dB, punchline oldidan jim; ichki SFX — `mix.py --music-db -90` dan; fayl SFX qo'shiladi) → 2 o'tishli `loudnorm` −14 LUFS, TP −2. **Sinaldi (11-20).**
  - Stickman: `shots.json` dagi `sfx.name` fayl yo'li bo'lishi mumkin (`input/b1567.mp3`) — CC0 tovushlar shu yo'l bilan.
- Skit uchun treklar: **2 Comical** (darhol boshlanadi, ovozga joy qoldiradi), 9 Kidding Around, 10 Playful, 6 Fun and Games. Ijtimoiy mavzu: 614 Silent Descent, 121 Lofi Chill.
- SFX: qisqa aksentlar uchun dvigatelning ichki tovushlari yetadi. Haqiqiy tovush kerak bo'lsa (eshik, qadam, kulgi, bozor foni) — BigSoundBank va Mixkit ID'lari, miks bosqichida qo'shiladi.
- Daraja: musiqa ovozdan 11–15 dB past; yakuniy −14 LUFS. Punchline oldidan musiqa 0.3–0.6 s jim.

## 5. Qahramonlar va dunyo (kodda)
- Har skitga mos qahramonlar. Doimiy seriya qahramoni hozircha yo'q.
- **2D:** har qahramonga noyob siluet (soch shakli, kiyim rangi, bitta aksessuar) va kamida 3 detal. Muhit o'zbekcha: sinf, idora, uy, bozor, to'y, avtobus. Kiyim yopiq.
- **Stickman:** har qahramonga bitta imzo rang; joy va kayfiyat `story/bible.md` da.
- Real shaxs, begona brend va tanilgan qahramon chizilmaydi. O'z mahsulotimiz logosi — faqat integratsiya lahzasida.

## 6. Avvalgi saboqlardan amalda qoladigani
- Birinchi kadr — videodagi eng qiziq tasvir. Sarlavha yoki logotip bilan boshlanmaydi.
- Kulgi tasvirda ham bo'lishi kerak (ovozsiz test).
- Hech kim qotib turmaydi; kamera bir joyda qolmaydi.
- Subtitr doim bor; pastki UI zonasi bo'sh.
- Agent ovozni eshitmaydi — egasiga har safar aytiladi.
- **Xavf:** egasi avval shularni rad etgan: stickman va qo'lda chizilgan uslub (11-16), bir tempdagi «shablon» motion-grafika (11-16), kodda chizilgan qahramonlar sifati (11-19).

## 7. To'xtatilganlar
Blender, anime/VRM, 3D seriya, «Maktab ko‘chasi» — ishlatilmaydi.

## 8. Token tejash
- Dvigatel kodi o'qilmaydi va ko'chirilmaydi — skill kit'ni o'zi chiqaradi.
- Bir videoda 1 ta kadrlar varag'i va 1 ta yakuniy QA varag'i.
- Ovoz: faqat matni o'zgargan satr qayta yasaladi.
