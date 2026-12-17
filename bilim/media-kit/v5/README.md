# Media-kit v5 — kamera v5 + ssenariy v4 namunalari (2026-11-30)

Egasi 2026-11-30: «vizual tomoni — hammasini qo'llash mumkin». Yangi video shu namunalardan boshlanadi (nusxa → mavzuga moslash), v4 kitlari (zona.js, avto-kit.js, node_modules) ustida ishlaydi: `bash ornat.sh <loyiha>` v5 fayllarni ham qo'yadi.

| Loyiha | Namuna | Nima ko'rsatadi |
|---|---|---|
| Texnika | `texnika/t1v5.js` (+ html) | «QAYSI BIRI?»: `SAHNA[].kamera = {q: qism, plan: y/o/u, az, el}`, `qizil: [qism]`, `dt` (bitta gap ichida yangi kadr); qism qutisi `QB`, yaqin planda yorliq qism tepasida |
| Qurilish | `qurilish/qh.js` | «USTA HIYLASI» so'zsiz: ✕ → ◀◀ → 4 qadam (har biri yangi burchak) → ▶▶ → ✓; ExtrudeGeometry teshik/kesim; kamera Hermite kalitlari `KEY` |
| Avtomobil | `avtomobil/avto5.js` | «SIZ NIMA QILASIZ?»: to'g'ri ko'cha dunyosi (kit chorrahasi yashiriladi), oqim guruhi `flow`, A/B/C strelkalar yo'lda, `SHOT` ro'yxati (mayoqcha makro, orqaga qarash, tepadan, past burchak, yonidan o'tish) |
| Avtomobil | `avtomobil/avto6.js` | ssenariy-v4 isboti: ovoz-rejissyor belgilari (`window.VT[i].belgi`) bilan kadrlar; salon mini-seti (pedal, spidometr) — «ichini ko'rsat»; raqam kartasida musiqa drop; final = birinchi kadr (loop) |
| Avtomobil (ASOSIY, 2026-12-13) | `avtomobil/hikoya/avto-hikoya.js` (+ html) | **HAYOTIY HIKOYA:** trassa dunyosi, Sky.js osmon + HDRI (CC0), GLB mashinalar, 7 kadrlik kuzatuvchi kamera, sekinlashuv, «agar…» avariya (uchqun, shisha, tutun) + orqaga o'rash, qizil/yashil zona, ⚠, so'zma-so'z subtitr; 48 s |
| Avtomobil | `avtomobil/glb/avto-glb.js` (+ html) | **GLB mashinalar (egasi 2026-12-01, asosiy):** haqiqiy Nexia/Cobalt/Onix/Trax/Spark/Malibu/patrul modellari (`v4/models/`, `ornat.sh avtomobil` yuklaydi), `SPEC` (uzunlik, yo'nalish, kuzov rangi, brend yamog'i), to'g'ri 2 tasmali ko'cha, 1.11-chiziq; kamera: kadrlar orasida toza kesish, kadr ichida sekin harakat, qoida kartasi ≥ 3,5 s |
| Multik | `multik/mk.js` | «TANA SIRLARI»: qahramon makro → kesim bo'lagi (qatlamlar, tomirlar qizil, clippingPlanes bilan qon cho'ntagi) → yechim → xavfli belgilar |

**Ish tartibi:** ssenariy (ssenariy-v4) → `ovoz_rejasi` → `python3 ../ovoz-rejissyor.py reja.json --chiqish ovoz.wav --vaqt vo/<nom>-vaqt.js` → namunani nusxalash, kadrlarni `belgi` larga bog'lash → `npx esbuild …` (ornat.sh dagi SHIM bilan) → `node render5.js <sahifa>.html kadr stills 0.5,3,…` (8–14 kadr varag'i) → `frames 30 <DUR> 0 2` va `1 2` (2 ishchi) → `ffmpeg … -crf 19` + `ovoz-miks.py` (musiqa avtomatikasi: savoldan keyin drop, raqamda zarb).
**Tekshirish:** har videoda kadr varag'i; birinchi 2 s da qism makroda; matn qismni to'smaydi; har gap yangi kadr.

## MIQYOS ZINASI (Multik «TANANGIZ MIQYOSDA», egasi namunasi 2026-12-01)
Namuna: diqqatqil «shaxmat va guruch» (49 s; kesish yo'q — bitta uzluksiz 3D dunyo).
- **Bitta dunyo:** stol (daraxt ostida) → yo'l va temir yo'l → shahar → tog' → butun hudud. Hammasi bitta sahnada; kamera bosqichdan bosqichga **uchib o'tadi** (kesish emas), har bosqichda orqaga/yuqoriga chekinadi — narsa kattalashgani sezilsin.
- **Hisoblagich:** tepada 2 ta pill — sariq aksent «N-BOSQICH» (qalin) + oq «≈ qiymat»; qiymat har ~1 s yangilanadi (raqam yugurishi). Bizda aksent — brend rangi (#d4a537), sarlavha shrifti brendniki.
- **Tanish narsalar zinasi:** har bosqich oldingisidan kattaroq real obyekt (qultum → chelak → sisterna → basseyn → stadion → shahar); son ko'p bo'lsa — **nusxalash** (InstancedMesh: 2 mashina → 50 vagon).
- **Natija birinchi + loop:** 0–4 s da final manzara (masalan, shahar qon rangiga ko'milgan); oxirgi 2 s xuddi shu kadr.
- **Subtitr:** pastki uchdan birda 2 qator, KATTA harf, oq + kalit so'z aksentda, so'z-so'z paydo bo'ladi; muqova/brend belgisi kichik pill.
- **O'lchov:** 1 gap ≈ 3 s, 15–17 gap / 45–50 s; raqamlar ovozda so'z bilan, ekranda raqam bilan.

## BELGINI O'QISH (Avtomobil «BILIB QO'YING», egasi namunasi 2026-12-01)
Namuna: Tomchi «raqam rangi — mashina kimniki» (44 s, 9 qoida). Ro'yxat formati: har qoida ≈ 4–5 s.
- **Bitta yo'l dunyosi:** kamera mashinalar oqimi ortida (chase), har qoidada **keyingi mashinaga uchib boradi** va detalga (raqam, chiroq, shina) **itarib kiradi** — detal kadrning ~40–60 % i; keyin orqaga chekinib oqimga qaytadi. Kesish yo'q.
- **Detal — o'zi ma'lumot:** raqam/chiroq/yozuv aniq o'qiladigan teksturada; ovoz uni o'qiydi. Ortiqcha sarlavha yo'q; faqat kalit so'z ekranda (yoki subtitr).
- **Stil:** low-poly, tekis rang, oq konturli fon daraxtlari (qog'oz qirqma) — arzon va o'qilishi oson.
- **Yakun:** «Ertaga yo'lda qarab ko'ring» + birinchi mashinaga qaytish (loop).
- Boshqa loyihalarda ham ishlaydi: Texnika «ICHIDA NIMA BOR» (detalga itarib kirish), Ingliz «ODDIY → KUCHLI» (so'z kartochkasidan kartochkaga uchish).

## MEXANIZM VA TEST (egasi namunalari 2026-12-01: «spoyler yoki qanot», «chap qator», «tovuq masali»)
- **Kuch va oqim:** havo oqimi — oq uzuq chiziqlar obyekt atrofida harakatlanadi; kuch — strelka (qizil = xavfli/ko'taruvchi, havorang = foydali/bosuvchi), kuch oshsa strelka kattalashadi; g'ildirak ostida yashil/qizil halqa (ushlash yaxshi/yomon).
- **Yorliq almashuvi:** «SPOYLER?» → ustidan chizish → to'g'ri nom (tuzatish hooki uchun); so'z kartasi («spoil = buzmoq»).
- **Tezlik pill:** har mashina ustida sariq «90 km/soat», qiymat jonli o'zgaradi; tormoz chiroqlari qizil to'lqini orqaga yuguradi; dron (tepadan) kadr — qatorlar va masofa ko'rinadi.
- **Manba kartasi:** tepada qora kartochka — «YO'L HARAKATI QOIDALARI, __-BAND» + 1–2 qator matn (lex.uz dan aniq).
- **Test kartasi:** «Siz nima qilasiz?» + A/B/C (har biri 1 qator), sahna to'xtab turadi; oxirgi 2 s — «do'stingizga yuboring».
- **Masal (2D/3D qahramonlar):** guruhlar raqamli belgi (1, 2, 3) bilan; vaqt o'tishi — kun/tun, quyosh belgilari; natija — ▲/▼ hisoblagich (yashil/qizil pill); orqaga qaytish — ◀◀ belgisi.

