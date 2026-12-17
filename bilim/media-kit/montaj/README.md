# Montaj texnikalari — 16 ta tasdiqlangan retsept (2026-11-23)

Egasi 16 ta namunani ko'rib, hammasini tasdiqladi. Har biri Studiya OS kutubxonasida uslub bo'lib turadi va o'z loyihasiga biriktirilgan. Kutubxonada 01–04, 06, 13–15 «montaj», 05 va 10–12 «matn», 07–09 va 16 «vizual» turida. Agent buyrug'iga «LOYIHA USLUBLARI» qatori bo'lib kiradi.

Qoida: bitta videoda mavzu va sahnaga mos **1–3 ta** texnikani ishlat, hammasini bitta videoga tiqma. Bu skriptlar tayyor retsept: footage, matn, rang va musiqani mavzuga almashtirasan, texnika o'zgarmaydi.

## Muhit
```bash
MONTAJ_ISH=/tmp/montaj bash bilim/media-kit/montaj/tayyorla.sh   # kutubxonalar, Mixkit musiqa/SFX, sintez SFX
MONTAJ_ISH=/tmp/montaj python3 bilim/media-kit/montaj/12-kinetik-tipografiya.py
```
- `MONTAJ_ISH` papkasi: `f/` (footage), `rasm/` (fotolar), `aud/` (musiqa/SFX), `out/` (natija), `kesh_*.npz` (niqob keshi). Berilmasa, skript turgan papka ishlatiladi.
- Kutubxonalar: `opencv-python-headless`, `numpy`, `pillow`, `rembg` + `onnxruntime`, `ffmpeg`.
- Shriftlar `shriftlar/` papkasida (OFL). `kit.py` ularni o'zi topadi.
- Footage — Pixabay, Studiya OS `/api/stok` orqali (agent kaliti bilan) yoki `media-kit/media.py stok`. Fayl `f/<ID>.mp4` nomi bilan saqlanadi. 4K gorizontal manbadan 9:16 kesilgani tiniq chiqadi, 1080p'dan kesilgani xira.
- Musiqa: Mixkit `https://assets.mixkit.co/music/<ID>/<ID>.mp3`. SFX: `.../active_storage/sfx/<ID>/<ID>-preview.mp3` va `kit.py` sintezi (boom, riser, glitch, proyektor, yirtilish, whoosh, drone, qo'ng'iroq, tik-tak, momaqaldiroq).
- Segmentatsiya (rembg): odam uchun `u2net_human_seg`, buyum uchun `isnet-general-use`. CPU'da bir kadr ≈2.5 s ketadi, shuning uchun har 2-kadr segmentlanadi, qolgani interpolyatsiya qilinadi va keshga yoziladi. `birefnet` 8 GB xotiraga sig'maydi.

## `kit.py` — asosiy vositalar
| Guruh | Funksiyalar |
|---|---|
| Footage | `klip`, `kadr`, `kadr_zoom`, `kadr_zoom2`, `klip_native` (juft o'lcham), `ekranga`, `Oqim` (DIS optik oqim — sekinlashtirish) |
| Kamera/effekt | `zoomla`, `zoom_nokta`, `harakat_blur`, `zoom_blur`, `rgb_split`, `grain`, `vignette`, `grade`, `silkinish`, `light_leak` |
| Matn/qatlam | `matn_rgba` (kontur, soya, tracking), `ust`, `ust_rgba`, `transform`, `rounded_mask`, `teg` |
| Niqob | `segment(img, model)`, `tuldir` (inpaint) |
| Chiqish/ovoz | `Yoz` (ffmpeg), `ovoz(...)` (musiqa + SFX miks), `birlashtir`, `ulash`, `beat_fazasi` |

## 16 retsept
| № | Fayl | Kutubxona turi | Loyiha | Footage (Pixabay) | Musiqa (Mixkit) |
|---|---|---|---|---|---|
| 01 | `01-speed-ramp-whip-pan.py` | montaj | Avtomobil | 377567, 337432, 190482 | 130 + driveby, sfx 1490/2299/3115 |
| 02 | `02-crash-zoom-freeze-frame.py` | montaj | Kino | 199623, 130410, 136740 | 738, sfx 1386/2299/3220/772 |
| 03 | `03-dolly-zoom-vertigo.py` | montaj | Kino | 202753 | amb (2930) |
| 04 | `04-parallaks-2-5d.py` | montaj | Kino | 80965 (4K, 13 s kadr) | 443 |
| 05 | `05-masked-text-zoom-through.py` | matn | Ingliz tili | 19742, 19248 | 121, sfx 1490/2350/3115 |
| 06 | `06-match-cut.py` | montaj | Kino, Ingliz tili | 136740, 19742 (oy — chizilgan) | 443, sfx 2350 |
| 07 | `07-retro-film-super8.py` | vizual | Kino, Multik | 80965, 125247, 1568 | 443 + proyektor |
| 08 | `08-glitch-negative-matn.py` | vizual | Qurilish Global | 364320, 335582, 28860 | 157, sfx 2299 |
| 09 | `09-kollaj-cutout.py` | vizual | Qurilish O'zbek | 15356 + fotolar 1015125, 1636347, 4516177, 1474454 (`rasm/`) | 121 |
| 10 | `10-text-behind-subject.py` | matn | Avtomobil | 27539 | 580, sfx 2299/3220 |
| 11 | `11-sozma-soz-subtitr.py` | matn | Avtomobil | 232169, 133698, 336253, 12769 | 32 + amb/driveby/horn |
| 12 | `12-kinetik-tipografiya.py` | matn | Ingliz tili | — (faqat tipografiya) | 623, sfx 1490/2299/3115/772 |
| 13 | `13-kino-opener.py` | montaj | Kino | 370046 (chaqmoq), 80965 | sintez (momaqaldiroq, drone) |
| 14 | `14-split-screen-oldin-keyin.py` | montaj | Qurilish O'zbek, Qurilish Global | 141636, 15356 | 34, sfx 1490/3115 |
| 15 | `15-border-break-popout.py` | montaj | Avtomobil | 377567 | 130 + driveby, sfx 3220 |
| 16 | `16-komiks-halftone.py` | vizual | Kino, Multik | 199623, 130410, 136740 | 738 + driveby, sfx 2299/3115 |

Namunalar (kichik nusxa): `web/static/uslub/namuna/m01.mp4 … m16.mp4` (+ `.jpg` poster).

## Har texnika bo'yicha eslatma
- **01 Speed ramp + whip pan.** DIS optik oqim bilan 4–6× sekinlashtiriladi, keyin keskin tezlashadi. Whip pan — 6–8 kadrli yo'nalishli harakat xiraligi, kesim aynan musiqa zarbasiga tushadi.
- **02 Crash zoom + freeze-frame.** 0.17 s ichida nishon nuqtasi atrofida zoom va radial blur, keyin o'tkir freeze (oq-qora + grain). Ism zarb bilan chiqadi, tavsif yozuv mashinkasidek yoziladi. Nishon tezligini hisobga ol: zoom kadri tirik klip bilan bir xil decode vaqtidan olinadi (`kadr_zoom2`).
- **03 Dolly zoom.** Odam niqobi (`u2net_human_seg`) kesh qilinadi. Odam o'lchami o'zgarmaydi, fon inpaint qilinib kattalashadi. Odam markazda, fon chuqur (yo'l, yo'lak) bo'lsa ta'sir kuchli chiqadi.
- **04 Parallaks 2.5D.** Bitta o'tkir kadr 3 qatlamga bo'linadi: osmon (ko'k, tekis, yuqoriga tutashgan), uzoq va yaqin plan. Har qatlam boshqa tezlikda siljiydi, ustidan qush va chang qo'shiladi. Arxiv foto va me'morchilik uchun mos.
- **05 Masked text + zoom-through.** Footage harf ichida turadi. Zoom eng qalin chiziq nuqtasiga 55× gacha boradi va ichidan keyingi sahna (so'z kartasi) ochiladi.
- **06 Match cut.** Ketma-ket kadrlardagi aylana shakllar (g'ildirak → siferblat → oy → soat) bir joyda va bir o'lchamda turadi. Video loop bo'lib qaytadi.
- **07 Retro film / Super 8.** 3-2-1 lider, 18 kadr/s, gate weave, halatsiya, chang va tirnalish, film burn (kuygan halqa bilan), light leak, proyektor ovozi.
- **08 Glitch + negative matn.** RGB siljish, bo'lak siljishi, blok-datamosh va difference rejimida matn (matn ostidagi rang teskari bo'ladi). Glitch faqat zarbada, 2–4 kadr davom etadi.
- **09 Kollaj / cutout stop-motion.** Qog'oz fon, ransom harflar (oraliq −52), stiker kesmalar (rembg), washi tasma, label-lenta, marker chizig'i va yirtilish o'tishi. 12 kadr/s.
- **10 Text behind subject.** Toza fon plastinasi (median) olinadi. Har kadr unga tekislanadi (`phaseCorrelate`), Lab farqi faqat matn polosasida hisoblanadi. AI niqobi faqat shu farq bor joyda ishlatiladi, 3 kadrli vaqt maksimumi qo'llanadi. Shu tufayli niqob «glitch» qilganda ham matn odam oldiga chiqmaydi (egasi topgan xato, 2026-11-23 da tuzatilgan).
- **11 So'zma-so'z subtitr.** Navoiy TTS satr vaqtlari (`ovoz.vaqt.json`) bo'yicha faol so'z sariq rangda yonadi va biroz sakraydi. Qator eni 930 px dan oshmaydi. Joyi ekran balandligining 20–70% oralig'ida (platforma tugmalari pastda). Ovoz — «Tabiiy B» (`../ovoz-miks.py`). Namuna kirishlari `namuna-11/` papkasida, `ovoz.wav` 17-kod «Tabiiy ovoz» bo'yicha yasaladi. Uchalasi `MONTAJ_ISH/v11/` ga qo'yiladi.
- **12 Kinetik tipografiya.** Zoom-zarba, sakrovchi harflar, takroriy kontur matn, hisoblagich, niqobli ochilish. Har zarbada yangi harakat va yangi rang juftligi.
- **13 Kino opener.** Kino barlari (yuqori va pastda 150 px), sarlavha chaqmoqda ko'rinadi, harflar oralig'i animatsiyasi (tracking), day-for-night grade, kreditlar.
- **14 Split-screen + oldin/keyin.** Ikki panel, keyin tutqichli slayder. Oxirida izohga savol bilan tugaydi.
- **15 Border break / 3D pop-out.** Kadr yumaloq burchakli kartochkaga aylanadi, obyekt niqobi kartochka chegarasidan tashqariga chiqadi.
- **16 Komiks / halftone.** Bilateral posterizatsiya, siyoh chiziq, halftone, Ben-Day nuqtalar, panellar, nutq pufagi va tovush yozuvi.

## Tekshiruv (har video)
- Brend logotiplari kadrda ko'rinmasin (rul, kepka, mashina). Ko'rinsa — kes yoki stiker bilan yop.
- Kadrdagi odamlar odobli kiyimda bo'lsin.
- Matn platforma tugmalari ostida qolmasin: yuqori 15% va pastki 25% bo'sh qolsin.
- Kontakt varaq (`varaq`) bilan qora, muzlagan yoki singan kadr yo'qligini tekshir.
