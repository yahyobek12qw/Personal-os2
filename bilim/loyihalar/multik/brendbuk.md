# Multik (Inkframe) — brendbuk (v5, 2026-11-24 kech)

> **USTUN (egasi 2026-12-01, FOYDA BIRINCHI):** «Aql bovar qilmaydigan faktlar va masalalar» — seriyalar «TASAVVUR QILING» (miqyos zinasi), «MASALA». «Tana sirlari» — zaxira. Til — o‘zbek. Har video tomoshabinga aniq, ishlatsa bo‘ladigan narsa beradi. Batafsil: `ssenariy-v3.md` §6 ⭐ va `loyihalar/talab-kartalari.md` (yuqori bo‘lim). Pastdagi eski mavzu va qoliplar shu bilan zid kelsa — shu ustun.

> **2026-11-28 — EGASI QARORI: LOYIHA O‘ZBEK TILIGA O‘TDI.** Ovoz (Gapiring m1, jonli hikoyachi), ekrandagi matn, sarlavha, caption — o‘zbekcha (lotin, ‘ belgisi); bozor — O‘zbekiston; mavzu — o‘zbek uyida va ko‘chasida uchraydigan narsalar. Quyidagi pasportdagi «Ingliz / Global» va inglizcha yorliqlar ESKIRGAN — vizual (Lifehack 3D, film kit) va «sinov va oqibat» formati saqlanadi. Yorliqlar: «LAYFXAK 3D · SINOV», «01 · TESHIK». Tomoshabin: Aziz, 27, Toshkent (lib/mijoz.ts).


**Egasi qarori (2026-11-24 23:13):** Multik endi tarixiy hikoyalar («Case File») emas — **layfxaklar, kundalik narsalar qanday ishlaydi, odamlarga foydali bilim**. Vizual — **«Lifehack 3D»** (1-video «Why Padlocks Have This Tiny Hole» — egasi: «ikkalasi ham yaxshi, hozircha 3D»). 2D varianti zaxirada. Sifat darajasi — `namuna-standart-2026-11.md`; kit — `../../media-kit/multik-3d/README.md`.

## 1. Pasport
| | |
|---|---|
| Til | **Ingliz** (ovoz, ekrandagi matn, sarlavha, caption) |
| Bozor | Global: AQSh, Buyuk Britaniya, Kanada, Avstraliya, Hindiston, Yevropa |
| Platformalar | YouTube Shorts + Instagram Reels (Zernio: YouTube «realscam1», Instagram «real_scams_of_history») |
| Format | Shorts 1080×1920, 15–45 s (ovoz + 1,3 s); kesishsiz 3D |

## 2. Auditoriya
18–44 yosh, qiziquvchan, tez skroll qiladi. Istaydi: «buni bilmagan ekanman» hissi, 20 soniyada amaliy foyda, do'stiga yuborsa bo'ladigan fakt. Skeptik — manbasiz da'voni izohda fosh qiladi.

## 3. Mavzular
Kundalik narsaning yashirin vazifasi, qanday ishlaydi, layfxak va kichik uy xaklari — `mavzular-3d.md` + research. Har fakt 2 mustaqil manba; hamma turida bir xil bo'lmasa — «on many …».

## 4. Vizual uslub
- **Bitta dunyo**, kamera to'xtamaydi, o'tish — kamera harakati; hook obyekti 0 s da (makro → orqaga tortilib ochish); kesim-reveal; oqim grafikasi; HUD; «IF IT HAD NO …» chip; yakunda loop.
- Three.js: PBR materiallar, RoomEnvironment, yumshoq soya, ACES, bloom 0.22; qorong'i fon, iliq kalit + sovuq rim; fov 36.
- **Shriftlar:** sarlavha Fraunces 900 + rangli kursiv; bob yorlig'i va yorliqlar JetBrains Mono 700; subtitr Inter 800 karaoke.
- **Ranglar:** oltin #F2C14E, qizil #FF5A4E / #D8342B, ko'k #7CC8FF, zang #A4521F.
- **Xavfsiz zona:** yuqori 288 px va pastki 480 px da matn yo'q (bob/chip/HUD y=300, sarlavha y=345, subtitr y=1250). «INKFRAME» imzosi — chap yuqori, xira.

## 5. Ssenariy qolipi
0 s obyekt + savol → paradoks → gipotetik muammo → yechim → bonus maslahat → loop + izoh savoli. Har gap = bitta vizual hodisa. 15 s ≈ 35–40 so'z; temp ≤ 3,2 so'z/s.

## 6. Ovoz va tovush
Gemini TTS **Charon** («calm, wry documentary narrator; clear and confident, slightly playful»). Musiqa Mixkit lofi −21 dB + sidechain, ambient, har hodisaga SFX (BigSoundBank CC0, Mixkit). −14 LUFS, cho'qqi ≤ −1 dBTP.

## 7. Huquq
Modellar kodda yasaladi; brend logotiplari yo'q; musiqa/SFX litsenziyasi aniq; faktlar manbali (tavsifda). Realistik soxta foto va AI rasm yo'q.

## 8. Platforma matnlari
YouTube: sarlavha ≤ 60 belgi, Title Case; tavsif — hook + manba + ≤ 3 heshteg (#Shorts). Instagram: hook + 1–2 gap + izoh savoli + manba + 3–5 heshteg.
