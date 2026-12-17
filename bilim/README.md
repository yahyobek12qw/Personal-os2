# Agent bilimlari (Claude Project nusxasi)

**USTUN (2026-11-24): har loyihaning TASDIQLANGAN vizual uslubi va ovozi — `uslub-v3.md`** (Multik — 2026-11-24 kechdan «Lifehack 3D», kit `media-kit/multik-3d/`) (namuna kadrlar `/uslub/v3/`, skriptlar `media-kit/uslub-v3/`). Pastdagi eski «real yoki 2D / har video yangi uslub» qoidalari shu hujjatga bo'ysunadi. Ritm: 3 ta avtonom loyiha — har kuni 1 video.

**Video (2026-11-22 dan): har video boshida tanlov — 📷 Real media yoki 🎨 2D.** Real — `17-kod-video-tizimi.md` 0-bo'lim, `media-kit/` (namunalar, `media.py`, `tayyorla.sh`), loyiha brendbuki §4. 2D — `17-kod-video-tizimi.md` 1–8, `uslublar.md`, `uslub-kit.js`, `blender-sahna.py`, `motion-kit.mjs`.


API orqali chaqiriladigan agentlarga Project ulab bo'lmaydi, shuning uchun ular kerakli hujjatlarni shu yerdan o'qiydi:
`GET https://studiya-os.vercel.app/api/bilim` (ro'yxat) va `?f=<fayl>` (matn), sarlavha `Authorization: Bearer agent:<STUDIYA_AGENT_KEY>`. Stok media: `GET /api/stok?manba=pixabay|unsplash|openverse&q=…&tur=foto|video|audio&yo=vertikal` (o'sha sarlavha bilan; `media-kit/media.py stok`).

Asl manba — Claude Project «productCRM Startup kontent». Project'dagi hujjat o'zgarsa, shu yerdagi nusxa ham yangilanadi (Project bilan ishlayotgan Claude sessiyasi).
Sana: 2026-11-20.

## Vizual uslublar (2026-11-21)
- `uslublar.md` — 10 uslub bo'yicha ishlab chiqarish qo'llanmasi (qaysi dvigatel, qanday ulash, cheklovlar).
- `uslub-kit.js` — multijanr-short uchun 2D uslublar: `useUslub('qogoz'|'akvarel'|'komiks'|'siluet'|'piksel')`.
- `blender-sahna.py` — Blender (bpy) sahna kutubxonasi: o'zbek uyi buyumlari, qahramon, poza, kamera, `animatik()` → MP4.
- `motion-kit.mjs` — v2: mavzular, «kompozitsiya» qatlamli kadrlar, kinetik subtitr, kamera, o'tishlar + eski sahnalar (kinetik, xarita, infografika, chat, taxta, demo, rasm, klip) → MP4 (qo'llanma: `uslublar.md` §5–7, `video-sifat.md`).
- `loyihalar/` — 5 faol loyihaning bilim bazasi (indeks: `loyihalar/README.md`; Avtomobil — YHQ, MJtK, jarima ballari, holatlar).
- `video-sifat.md` — namunaviy videolardan saboqlar, sifat QA ro'yxati, v2 sintaksisi. `namuna-motion-v2.py` — generator namunasi.
