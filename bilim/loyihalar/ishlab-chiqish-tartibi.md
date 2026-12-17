# 6 loyiha — 0 dan tayyor videogacha ishlab chiqish tartibi (v2, 2026-11-22)

Egasining qarorlari: **2026-11-22 ertalab — to'liq 2D bekor** (auditoriya nima bo'layotganini va qaysi yo'nalish ekanini tushunmadi). Asos — **real media**: Qurilish — real uylar va qurilish; Ingliz tili — real suhbat videolari; Kino — filmdan parchalar; Multik — tarixiy suratlar; Avtomobil — real yo'l, kamera, rul, spidometr. Grafika, matn va shrift tizimi — real kadr **ustidagi qatlam** (chegirma belgisi, xabarnoma, egri chiziq, so'z bloklari). Kadrlar real almashadi; har loyiha o'z shrift tizimi; faqat **bepul** vositalar; post, kredit yoki pul — faqat egasining ruxsati bilan.

**Real media manbalari (bepul):** Pixabay va Unsplash (kalitlari Vercel'da, `/api/stok` orqali), Openverse, Mixkit, Coverr, Wikimedia Commons, NASA, archive.org — to'liq xarita: `bilim/media-kit/README.md`. Vositalar: `bilim/media-kit/media.py` (qidirish + yuklash + `manbalar.json`), `tay.py` (1080×1920 ga kesish, «ramka» rejimi), `korik.py` (ko'rik varag'i). Commons tez-tez 429 beradi — so'rovlar orasida pauza, standart o'lchamlar (960/1280/1920).

## 0. Loyihalar xaritasi
| # | Loyiha | Kun | Til | Platforma | Uslub (real media) | Asosiy shrift | Hujjatlar |
|---|---|---|---|---|---|---|---|
| 1 | Avtomobil | Du 20:00 | uz | Instagram + YouTube | real yo'l (tepadan/POV) + belgilar; «muammo → yechim» | Barlow Condensed | `avtomobil/brendbuk.md`, `tuzilma-2026.md`, `vizual-tadqiqot-2026-11.md` |
| 2 | Multik (Inkframe) | Se 23:00 | en | YouTube + Instagram | «arxiv ishi»: tarixiy surat + marker, xarita | Fraunces | `multik/…` |
| 3 | Ingliz tili | Ch 20:00 | uz + en | Instagram + YouTube | real vaziyat (POV) + suhbat pufakchasi | Nunito | `ingliz-tili/…` |
| 4 | Qurilish Global | Pa 23:00 | en | YouTube + Instagram | «Home Check»: real uy + inspektor belgilari | Oswald | `qurilish-global/…` |
| 5 | Kino | Ju 20:00 | uz | Instagram + Telegram | «Kadr siri»: film kadri plyonkada + belgilar | Bebas Neue | `kino/…` (`huquq.md` majburiy) |
| 6 | Qurilish (O'zbek) | Sha 20:00 | uz | Instagram + Telegram | «Uy tekshiruvi»: Global kadri, g'isht/qum qatlam | Roboto Slab | `qurilish-uz/…` |
| — | Yakshanba | Ya | — | — | tahlil | — | `yakshanba-tahlil.md` |

## 1. Mavzu (Yakshanba tahlilida, 1 hafta oldin)
1. Loyihaning `mavzular`/`hook` banki + raqobatchilardagi «outlier» videolar (`tuzilma-2026.md` §1) + izohlardagi savollar.
2. Bitta video = **bitta savol, bitta raqam, bitta xulosa**.
3. Ilmoq uchun 3 variant yoziladi, eng aniq raqamlisi tanlanadi.

## 2. Fakt va huquq (ssenariydan oldin)
- Har fakt 2 mustaqil manbada; qonun/norma — amaldagi tahrir (lex.uz, ShNQ/QMQ raqami), sana bilan.
- Loyihaning `tuzilma-2026.md` §3 huquq ro'yxati tekshiriladi (Kino — `huquq.md` to'liq).
- Platforma qoidalari (hammaga): Instagram 2026-04-30 — asosan qayta joylangan kontentli akkauntlar tavsiyadan chiqadi; YouTube 2026-07-16 — «generic/repetitive», «yoqimsiz» va «sezgir mavzuda AI persona» monetizatsiyadan chiqadi; realistik sintetik kontent oshkor qilinadi. Biz: real kadr ustida butun video davomida o'z sharhimiz va grafikamiz, har video yangi kadrlar, egasining fikri; har surat/video manbasi va litsenziyasi `manbalar.md` ga yoziladi.

## 3. Ssenariy
- Loyihaning tuzilma qolipi (§2): asosiy 30–55 s; sinov 10 s.
- Gap 8–14 so'z; raqam ekranda raqam bilan (`matn`), ovozda so'z bilan (`aytilishi`).

## 4. Kadrlar ro'yxati (ssenariydan keyin, chizishdan oldin)
Har kadr uchun: **joy/fon · kompozitsiya (keng/yaqin/POV/tepadan/hujjat/telefon) · kamera harakati · kadrdagi matn obyekti va uning shrifti · o'tish**.
Qoida: ketma-ket ikki kadrda fon, kompozitsiya va o'tish takrorlanmaydi; matn — «obyektning o'z shrifti» (kamera ekrani, hujjat, telefon, qo'lyozma), subtitr esa butun videoda bitta shrift.

## 5. Ovoz
- O'zbek: `bilim/ovoz-navoiy.py --satrlar satrlar.json` (CPU, RTF ≈ 6–11) → `2d-kit/siqish.py kir.wav chiq.wav 1.0` (pauzalar 0,26 s).
- Ingliz: Kokoro ONNX (`am_michael` — Multik, `am_onyx` 0.95 — Qurilish Global, `af_heart` — Ingliz tili iboralari).
- Ikki tilli: `media-kit/ingliz-tili/yig.py`.
- Satrlarga bo'lish (har satr alohida wav, uzun jimlik 0,24 s): `media-kit/avtomobil/test-01/bolak.py`.
- **Muhim:** 8 GB xotirada TTS va video renderni bir vaqtda ishga tushirmang (OOM — jarayon o'ldiriladi).

## 6. Kadr va montaj (real media)
- **Avval bitta kadr:** `media-kit/<loyiha>/kadr1.html` (1080×1920, HTML/CSS, shriftlar @fontsource) → `node shot.mjs <kadr1.html> <kadr1.png>` → egasi ko'radi; tasdiqdan keyin video.
- **Video:** `media-kit/<loyiha>/test-01/video.html` — `window.kadr(t)`: real surat yoki video kadrlari (JPG ketma-ketlik), kamera zoom/titrash, belgilar, sarlavha, subtitr, yakun kartasi.
  - Stok video: `ffmpeg -ss … -t … -vf fps=30,scale=1080:1920… -q:v 3 papka/%04d.jpg`; film (24 fps): asl kadrlar, tezlik kadr indeksida (sekin takror).
  - Tekshiruv: `node kadrlar.mjs png 1.5,4,9… prefix` → kontakt varaq; keyin `node kadrlar.mjs mp4 30 video_jim.mp4`.
  - Ovoz: `python3 miks.py` — satr wav'lari `adelay` bilan, SFX (dB), musiqa sidechain ducking, `loudnorm I=-14`, `alimiter level=false`.
- Musiqa va SFX: Mixkit (bepul) yoki `2d-kit/musiqa.py ipak|kino|yengil|usta chiqish.wav 13` (sintez).
- Zaxira yo'l (motion-kit `video.json`): `media-kit/<loyiha>/yasa.py`.

## 7. QA ro'yxati (har video)
- Subtitr ekranning o'rta 60 % ida, 2–3 so'z, qatorda ≤ 42 belgi; kadr obyektini yopmaydi.
- Kontrast: matn fonida o'qiladi; ingichka (100–300) qalinlik yo'q.
- Kadrlar va o'tishlar xilma-xil; sarlavha chetdan chiqmaydi (o'zbekcha uzun so'zlar — o'lchamni kichraytirish).
- Fakt/modda/raqam manba bilan mos; huquq ro'yxati bajarilgan.
- Davomiylik, ovoz balandligi, musiqa ovozdan past.

## 8. Tasdiq va joylash
Egasi videoni ko'radi → tasdiqlasa, Zernio rejaga qo'yiladi (har loyiha o'z kaliti va akkauntlari). Joylash faqat egasining aniq ruxsati bilan.

## 9. Yakshanba tahlili
Saqlash, ulashish, 3-soniyada qolish, izohdagi savollar → keyingi hafta mavzusi (`yakshanba-tahlil.md`).

## Sinov videolari (2026-11-22, real media)
1 Avtomobil — YHQ test №1, 28,7 s (`media-kit/avtomobil/test-01`) · 2 Multik — Corrigan 1938, 10 s · 3 Ingliz tili — 8-dars kafe, 30 s · 4 Qurilish Global — Home Check 01 (tarnov suvi), 30 s · 5 Kino — Kadr siri 01 («Steamboat Bill, Jr.», 1928), 30 s · 6 Qurilish O'zbek — Uy tekshiruvi 01, kadr 1.
