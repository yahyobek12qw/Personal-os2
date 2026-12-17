# Vizual uslublar v3 — tasdiqlangan (egasi, 2026-11-24: «shunday chiqaversin»)

Raqobatchilar tahlilidan keyin har loyihaga alohida, **kattalar auditoriyasiga mos** uslub. Bolalarcha multfilm, doodle odamcha, maxluq, emoji — **hech qaysi loyihada yo'q**.

**Qoida:** uslub — loyihaning brend tili. Palitra, shriftlar, grafik elementlar, yorliqlar va ovoz **har videoda bir xil**. Har videoda **o'zgaradi**: kompozitsiya, kamera harakati, o'tishlar, montaj texnikalari (`media-kit/montaj/`), real media tanlovi. Oxirgi 3 videoni takrorlama. Uslubni almashtirish — faqat egasi qarori bilan.

Namuna kadrlar (3 tadan): `https://studiya-os.vercel.app/uslub/v3/<papka>-A.jpg`, `-B.jpg`, `-C.jpg` (papka: avtomobil, multik, ingliz-tili, qurilish-global, qurilish-uz, kino). Videodan oldin yuklab, ko'r.

Namuna skriptlar (Python, PIL): `media-kit/uslub-v3/` — `ui.py` (umumiy), `kit.py`, `dk.py`, `<papka>/kadrlar.py`; Avtomobil — `avtomobil/sahna.py` (Blender) va `avtomobil/grafika.py`. Skriptlardagi shrift yo'llari muallif mashinasiniki — o'zingda shriftlarni `@fontsource/<nom>` (npm) yoki Google Fonts'dan ol va `kit.FONTS` ni yangila; yoki uslubni loyihaning HTML quvurida (video.html + playwright) qayta qur — muhimi natija namuna kadrlardagidek bo'lsin.

Shriftlar (hammasi bepul): Oswald, Inter, Inter Display (Inter Tight o'rnini bosadi), IBM Plex Mono, Playfair Display, Instrument Serif, Archivo Black, DM Serif Display, DejaVu Sans (faqat IPA).

---

## 1. Avtomobil — «Chorraha 3D»
**Raqobat:** Автошкола ХАЙВ 3D chorrahalari 18M va 11M ko'rish; A. Shumskiy yuz + sxema 4,7M; o'zbekcha raqobatchilar TV yangiliklari uslubida (≤379K). O'zbekchada sifatli 3D tahlil yo'q.
- **Asos:** Blender (bpy 4.5, Cycles CPU) 3D yo'l sahnasi — chorraha/yo'l, mashinalar, piyodalar o'tish joyi, binolar, daraxtlar; Nishita osmon + quyosh, AgX. O'rnatish: `uv venv --python 3.11 /tmp/bv && uv pip install --python /tmp/bv/bin/python bpy==4.5.3`; render: `/tmp/bv/bin/python sahna.py A kadr.png 1080 40` (~4 daq/kadr, 2 yadro). `sahna.py` — namuna (A savol, B harakat lentalari, C past kamera); mavzuga moslab o'zgartir: svetofor, kamera, tirbandlik, parkovka, belgilar.
- Har video: **4–6 render** (har xil kamera/holat) → kadr ichida 2D harakat (sekin zoom, parallaks, nishon paydo bo'lishi, lenta chizilishi). Real yo'l surati — faqat qo'shimcha (logotip, davlat raqami ko'rinmasin).
- **Grafika:** Oswald 700 BOSH HARF (oq + sariq #FFC400 qator); Inter; IBM Plex Mono Bold pill (sariq fon, qora matn: «YO‘L TAHLILI · NN», «TAHLIL», «JAVOB»); mashina nishonlari (oq doira, rangli halqa, pastga uch); navbat ranglari yashil #22C55E · to'q sariq #FF9F0A · qizil #EF4444; qorong'i shisha kartalar (chapda rangli chiziq); YHQ/MJtK kartasi; holat chip'lari.
- **Ovoz:** Gemini TTS «Fenrir» — energik, ishonchli erkak, raqamlarga urg'u.

## 2. Multik (Inkframe, EN) — «Lifehack 3D» (egasi qarori 2026-11-24 23:13; «Case File» ARXIVDA)
**Asos:** 7 ta o'zbek trend videosi (har biri ~100 ming like) — `loyihalar/multik/namuna-standart-2026-11.md`. Mavzu — layfxak, kundalik narsalar qanday ishlaydi, foydali bilim (tarix EMAS).
- **Vizual:** Three.js 3D, kodda yasalgan modellar — `media-kit/multik-3d/` (README.md — to'liq qo'llanma; namuna `scene3d.html` «qulf tagidagi teshik»). BITTA dunyo, KESISHSIZ uzluksiz kamera, kesim-reveal, oqim strelkalari/tomchilar, HUD, obyektga bog'langan yorliqlar, yakunda loop.
- **Grafika:** bob yorlig'i JetBrains Mono (oltin #F2C14E), sarlavha Fraunces 900 + kursiv urg'u (oltin / qizil #FF5A4E / ko'k #7CC8FF), chip «IF IT HAD NO …» (#D8342B), karaoke subtitr Inter 800. Xavfsiz zona: yuqori 288 px, pastki 480 px da matn yo'q.
- **Ovoz:** Gemini TTS «Charon» — xotirjam, kinoyali hujjatli hikoyachi.
- **Namuna kadrlar:** `/uslub/v3/multik-A|B|C.jpg` (qulf videosidan).

## 3. Ingliz tili — «Kino-subtitr»
**Raqobat:** Lingo Leap 61M (real odamlar + ✗ yozuv); o'zbekcha raqobatchilar — gapiruvchi bosh (past ko'rish).
- **Asos:** real kinematik kadr/video (kafe, ofis, aeroport), teal-orange grading, vinyetka; odamlar yopiq kiyimda, logotip yo'q.
- **Grafika:** tag pill (Plex Mono, yalpiz #3DDC97 chegara); film subtitri — qora shaffof quti, Inter Bold ~80; xato — qizil #FF4D4D chizib tashlash + «XATO» pill; to'g'ri ibora — Inter Display Bold 140–170 px, yalpiz tagchiziq, yalpiz ✓ (vektor); IPA — DejaVu Sans; o'zbekcha tarjima — yalpiz. Yakun: xira fon + 3 qatorli karta (A2/B1/B2 sariq #FFC83D) + chizilgan xato varianti.
- **Ovoz:** Gemini TTS «Leda» — do'stona ayol o'qituvchi; inglizcha iboralar sekin va aniq.

## 4. Qurilish Global (EN) — «X-Ray Section»
**Raqobat:** home inspector POV 18–30M, 3D kesim animatsiyalar (AquaGuard 211K).
- **Asos:** real uy surati/videosi (nuqson ko'rinadi) → skaner chizig'i (cyan nur) bilan pastki qism texnik KESIM panelga o'tadi: navy #091A2C, cyan #7FD3FF to'r va chiziqlar, devor/poydevor/tovon/grunt, shtrix, punktir oqim strelkalari; to'q sariq #FF7A1A — faqat muammo va o'lchamlar.
- **Grafika:** Archivo Black BOSH HARF (oq + to'q sariq); tag pill to'q sariq («HOME CHECK · NN»); Plex Mono yorliqlar, IRC kodlari, «CODES VARY — CHECK YOUR LOCAL CODE». Yakun: to'liq kesim + 2 raqam + kichik real foto inset.
- **Ovoz:** Kokoro «af_bella» (egasi avval tasdiqlagan).

## 5. Qurilish O'zbek — «Uy ekspertizasi»
**Raqobat:** usta gapiradigan videolar, narxlar (≤699K); ruscha otmostka 16M — o'zbekchada bo'sh.
- **Asos:** real nuqson surati (g'isht devor, nam, tuz dog'i, yoriq, tarnov suvi) + raqamli pinlar (g'isht #C8553D doira, qum #F2E3C6 raqam, qorong'i yorliq); «lupa» — dumaloq yaqin kadr, o'lchov chiziqchali halqa; qog'oz dalolatnoma (Muammo / Sabab / Xavf); iliq texnik chizma (krem qog'oz, g'isht rangli to'r, lyoss shtrixi, otmostka) + muhr «XULOSA».
- **Grafika:** DM Serif Display (qum + oltin #E9C46A); Inter; Plex Mono tag (g'isht fon). Normalar — faqat O'zbekiston (QMQ/ShNK), o'qilmagan normadan raqam yo'q.
- **Ovoz (2026-11-25 dan):** Gapiring v1 Large — `m1` (erkak), rol `assistant_formal`, ohang `calm`: xotirjam usta-ekspert, «siz» ohangi. Skript: `bilim/media-kit/ovoz-gapiring.py`. Litsenziya CC BY 4.0 — «Ovoz: Gapiring v1 (islomov) · CC BY 4.0» joylashda avtomatik qo'shiladi. Edge modeli ishlatilmaydi. (Oldin: Gemini «Iapetus».)
- **O'zbekcha zaxira ovoz** (barcha o'zbek loyihalari): Gapiring Large, keyin Navoiy TTS.

## 6. Kino — «Kadr siri»
**Raqobat:** «bu sahna qanday olingan» 19–40M; o'zbekchada qonuniy tahlil deyarli yo'q.
- **Asos:** asl film kadri (huquq.md), grading, don, vinyetka; muzlatish (chaqnash) + push-in; ingichka amber #F2A541 chiziqlar (ramka, ellips, kaliper), 1/3 to'r; tushuntirish — toza muhandislik sxemasi (qora fon, amber, krem piktogramma, punktir yoy) + asl kadr inset.
- **Grafika:** Instrument Serif krem + Instrument Serif Italic amber; Plex Mono Bold amber yorliqlar («KADR SIRI · NN»). «≈» Instrument Serif'da yo'q — «~».
- **Ovoz:** Gemini TTS «Charon» — past, sirli kino hikoyachisi.

---

## Gemini TTS (agent uchun)
`POST /api/os {"action":"ovozGemini","matn":"...","ovoz":"<nom>","uslub":"<xarakter>"}` → `{"audio": base64 WAV}`. Keyin `loudnorm=I=-16`. Teglar: `<short pause>`, `<long pause>`, `<whispers>…</whispers>` (kam). ~60 s dan uzun matn — 2 qism + crossfade. Xato bo'lsa — zaxira Navoiy (o'zbek) / Kokoro (ingliz).

## Ritm (egasi qarori, 2026-11-24)
4 ta akkaunt (Multik, Avtomobil, Ingliz tili, Qurilish Global) o'sguncha — **har kuni 1 video**, kuniga 4 video; har loyiha o'z 6 soatlik oynasida (Toshkent): 00–06, 06–12, 12–18, 18–24 — kim qaysi oynada ekani Studiya OS «Avtonom agent → Ritm»da (2026-11-24 kech). Akkauntlar o'sgach va 6 loyiha avtonomga o'tganda egasi bilan 2 kunda 1 ga o'tiladi.
