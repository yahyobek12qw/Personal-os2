# Mono kit — chiziqli oq-qora sahnalar (2026-12-13)

«Mono hikoyalar» loyihasi uchun. 3D, foto va AI rasm yo'q: sahna kodda SVG bilan chiziladi — arzon va tez (bitta kadr ≈ 10 ms).

| Fayl | Vazifa |
|---|---|
| `mono-kit.js` | `MONO.odam()` (poz: tik/otir/egilgan; qo'l: pastda/kokrak/uzat/yuz/telefon; ifoda: xotirjam/xafa/jahl/kulgu/hayron/charchoq; jins: e/a), `divan`, `stol`, `eshik`, `telefon`, `devor` (qizil g'ishtlar), `pufak` (gap pufakchasi), `yurak` (siniq ham), `yozuv` (katta matn, `<b>` — qizil), `subtitr`, `sahnalar()` |
| `namuna.html` | 6 sahnali ~32 s namuna «Janjaldan keyingi sukut» — yangi video shundan nusxalanadi |

**Ish tartibi:** ssenariy → ovoz (`../ovoz-rejissyor.py`, satr vaqtlari `vo/vaqt.js`) → `namuna.html` nusxasi: `SAHNA` ro'yxati (bosh/oxir — ovoz vaqtlaridan), `kamera` (z0/z1, x0/x1, y0/y1), `chiz(p,t)` va `yozuv` → kadr varag'i: `node ../v5/render5.js <sahifa>.html kadr stills 1,5,9,…` → `frames 30 <DUR> 0 2` va `1 2` → `ffmpeg -framerate 30 -i kadr/f_%05d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p` + `../ovoz-miks.py`.

**Qoidalar:** har sahna 3–7 s; `yoz` (0→1) bilan chiziq qo'lda chizilayotgandek paydo bo'ladi — har sahnada kamida bitta shakl chiziladi; bitta metafora qizil; matn yuqori 288 px dan past, pastki 480 px bo'sh; oxirgi sahna birinchisiga ulanadi (loop). Yangi buyum kerak bo'lsa — `mono-kit.js` ga xuddi shu `yol()` bilan qo'shiladi va saqlanadi.
**Namuna kadrlar:** `/uslub/v4/mono-A.jpg`, `mono-B.jpg`, `mono-C.jpg` (namuna.html dan 1,5 s, 10,5 s, 23 s).
