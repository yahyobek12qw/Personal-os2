# media-kit — real media asosidagi videolar (2026-11-22)

Egasi qarori: to'liq 2D emas — har loyiha real kadrlar ustiga grafika (`../loyihalar/ishlab-chiqish-tartibi.md`).

| Fayl | Vazifa |
|---|---|
| `media.py` | `commons "so'rov"` · `cget "File:…" chiq.jpg 1920` · `cvideo` · `mixkit "so'z"` · `mget ID chiq.mp4 1080` · **kalitli (Studiya OS `/api/stok` orqali):** `stok pixabay\|unsplash\|openverse "so'rov" foto\|video\|audio vertikal` → `sget N chiq` · **kalitsiz:** `coverr` → `cvget`, `nasa` → `nget`, `prelinger` → `aget` — har yuklash `manbalar.json` ga yoziladi |
| `tay.py` | `v kir.mp4 chiq.mp4 ss t crop|ramka cx [manba_crop] [tezlik]` — 1080×1920, all-intra (motion-kit `klip` uchun); `f kir.jpg chiq.jpg cx cy zoom` |
| `korik.py` | media ko'rik varag'i (tanlash uchun) |
| `korish.py` | videodan hook.jpg (0–3 s), varaq_N.jpg (1 kadr/s), kesimlar.json — nazoratchi o'z videomizni ko'radi |
| `raqobat.py` | **raqobatchi videosini ko'rish** (2026-11-28, claude-video /watch g'oyasi): `royxat <akkaunt_url> 6` — oxirgi videolar ko'rish bo'yicha; `kor <video_url> rq1` — yt-dlp → korish.py + meta.json + subtitr.txt. TikTok to'liq; YouTube bulutdan yuklanmaydi → `yt_kadrlar.jpg` (muqova + 3 avto-kadr); Instagram → WebFetch. Faqat tahlil uchun |
| `uslublar/` | **kod bilan chiziladigan vizual uslublar** (ASCII, suyuq shader, zarra-matn) + `render.mjs` — `uslublar/README.md` |
| `montaj/` | **16 ta tasdiqlangan montaj/matn/vizual texnika** (speed ramp, crash zoom, dolly zoom, parallaks, text behind subject, karaoke subtitr…) — `kit.py` + skriptlar + `tayyorla.sh`, `montaj/README.md` |
| `ovoz-miks.py` | **tabiiy ovoz miksi (B, standart)**: ovoz ishlovi + musiqa −23 dB yumshoq ducking + atmosfera + SFX → −14 LUFS |
| `tayyorla.sh` | yangi sessiyada muhit: playwright-core + shriftlar `/home/claude/video1`, Chrome, ffmpeg; `en` — Kokoro |
| `<loyiha>/yasa.py` | 2026-11-22 sinov videolarining `video.json` quruvchisi (`klip` — fon video, `rasm` + `yol` — Ken Burns) |
| `<loyiha>/kadr1.html` | tasdiqlangan bitta kadr (1080×1920, HTML) — `node shot.mjs` bilan PNG |
| `<loyiha>/test-01/` | tasdiqlangan sinov video: `video.html` (`window.kadr(t)`), `kadrlar.mjs`, `miks.py`, `manbalar.md` |
| `ingliz-tili/yig.py` | ikki tilli ovozni bitta vaqt chizig'iga yig'ish |
| `sinov-manbalari-2026-11-22.md` | sinov videolaridagi barcha foto/video manbasi va litsenziyasi |

Kino: yangi (mualliflik huquqi bor) filmlarda `../loyihalar/kino/huquq.md` qoidalari — parcha ≤ 5–8 s, jami ≤ 30 %, ustida sharh; sinovda jamoat mulki film («Oyga sayohat», 1902, archive.org) ishlatildi.

## Manbalar xaritasi (2026-11-22, bulut serveridan sinalgan)
| Manba | Qanday | Nima | Litsenziya |
|---|---|---|---|
| Pixabay | `stok pixabay` (Vercel kalitlari `pixabay1..4`, navbat bilan) | foto + video | Pixabay Content License |
| Unsplash | `stok unsplash` (kalitlar `unsplash*`; demo 50 so'rov/soat) | foto | Unsplash License; muallif + Unsplash ko'rsatiladi; `sget` download trigger'ni o'zi chaqiradi |
| Openverse | `stok openverse` (kalitsiz) | foto + audio (Flickr, Wikimedia, Freesound…) | CC — har biri alohida (tijorat + o'zgartirish filtri) |
| Mixkit | `mixkit` / `mget` | video, musiqa, SFX | Mixkit Free License |
| Coverr | `coverr` / `cvget` | video (AI kliplar chiqarib tashlanadi) | Coverr License |
| Wikimedia Commons | `commons` / `cget` / `cvideo` | foto, video, eski filmlar | har biri alohida; 429 bo'lsa kutadi |
| NASA | `nasa` / `nget` | foto + video | odatda mualliflik huquqisiz |
| archive.org Prelinger | `prelinger` / `aget` | eski filmlar | ko'pi jamoat mulki — har birini tekshiring |
Agent ishlatishi: `STUDIYA_LOYIHA=Kino python3 media.py stok …` — qidiruv va yuklashlar Tahlil → Resurslar'da loyiha bo'yicha hisoblanadi; javoblar 24 soat keshlanadi (limit tejaladi).
Serverdan bloklanadi (faqat brauzer): Pexels, Pixabay va Unsplash sahifalari, StockSnap, Kaboompics, Picryl, Videvo, Mazwai. Kalitlar repoga, hujjatga yozilmaydi.
