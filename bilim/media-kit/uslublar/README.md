# Kod bilan chiziladigan vizual uslublar (Laboratoriya kutubxonasi)

Fotosiz, multfilmsiz, Blendersiz: kadr HTML canvas/WebGL'da `window.kadr(t)` bilan chiziladi → Playwright → ffmpeg (30 fps, 1080×1920).
Holati Studiya OS → Sinov maydoni → **Vizual laboratoriyasi**da (taklif / sinovda / tayyor). Loyihaga biriktirilganda buyruqda «LOYIHA USLUBLARI» qatori keladi — o'shanda shu papkadagi kod bilan ishla.

| Papka | Uslub | Asosiy g'oya |
|---|---|---|
| `ascii/video.html` | ASCII matn-grafika | Kadr belgilar to'ridan; sarlavha mayda belgilardan yig'iladi; terminal subtitr; qora fon + bitta aksent |
| `shader/video.html` | Suyuq shader | WebGL fbm domain-warp oqimi; katta so'zlar oqim bilan to'ladi; sahnaga o'z palitrasi |
| `zarra/video.html` | Zarra-matn | ~6500 nur zarrasi so'z/belgiga yig'iladi va keyingi sahnaga oqadi; bloom, iz |

## Ishlatish
```bash
cd bilim/media-kit/uslublar
npm i playwright-core            # bir marta; Chrome: CHROME=/usr/bin/google-chrome
CHROME=/usr/bin/google-chrome node render.mjs "$PWD/ascii/video.html" chiqish.mp4 10   # video (soniya)
CHROME=/usr/bin/google-chrome node render.mjs "$PWD/ascii/video.html" png:1,4,8          # nazorat kadrlari
```
- Matn, sahnalar va vaqtlar — HTML ichidagi `SAHNALAR` / sarlavha massivlarida; ssenariyga qarab almashtir.
- Shriftlar — `shriftlar/` (JetBrains Mono, Unbounded, Space Grotesk; OFL). O'zbekcha `oʻ gʻ` uchun `‘` (U+2018) ishlat.
- Ovoz va miks — har doim `media-kit/ovoz-miks.py` («Tabiiy B»), keyin `ffmpeg -i video.mp4 -i ovoz.m4a -c:v copy -c:a aac -shortest`.
- Har sahnada ≤8 s harakatsiz qolmasin; ekrandagi so'z ≤5 ta; pastki 15 % — platforma interfeysi uchun bo'sh.
