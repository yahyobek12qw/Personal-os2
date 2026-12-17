# Sinov rejimi (2026-11-30)

Egasi qarori (29–30.11): mavzu va hook'ni AI emas, **haqiqiy tomoshabin** hal qiladi. Asos: `claude/tashxis-va-reja-2026-11-29.md` (§4.3, §11, §12).

## Oqim
1. Tayyor, hali joylanmagan video sahifasida egasi **«🧪 Hook sinovi»** ni bosadi (2–3 hook yozadi yoki bo'sh qoldiradi). Bu — butun sinov uchun bitta joylash tasdig'i.
2. `sinovBoshla` → `sinovlar` jadvali + agent vazifasi (`tur=video`, `bosqich=sinov`). Agent ota videodan 2–3 variant yasaydi: **faqat birinchi 2–3 s** (sarlavha + birinchi jumla) farq qiladi, tana o'zgarmaydi. To'liq qayta render yo'q.
3. Avtopilot tick (har soat, `api/menejer?avtopilot=1`) → `sinov.tekshir()`:
   - variantlar tayyor bo'lsa — faqat **Instagram**'ga joylaydi: obunachi ≥ 200 → **Trial Reels** (`trialParams: SS_PERFORMANCE` — yaxshi ishlagani Instagram'ning o'zi hammaga ochadi); aks holda oddiy Reels **`shareToFeed: false`**, har variant alohida kunda, loyiha soatida;
   - ota video «joylandi» deb belgilanadi (oddiy joylashda qayta chiqmaydi);
   - oxirgi variantdan **72 soat** o'tgach — Zernio natijasi: o'rtacha tomosha / davomiylik × (1 − skip) = **ushlab qolish**; farq < 10 % bo'lsa — DM orqali yuborish / qamrov hal qiladi. Har variantda qamrov < 300 bo'lsa — g'olib «taxminiy».
   - natija egasiga Telegram'da, saboq loyiha xotirasiga (`saboq`).
4. AI persona (`mijoz`) qaror qabul qilmaydi — faqat tekshiruv ro'yxati.

## Agent uchun (bosqich = sinov)
- Buyruqdagi NATIJA tuzilmasi: `{"variantlar":[{"n","hook","url","davomiylik","muqova"}],"izoh"}`. `media_url` / `toliq_url` yozilmaydi.
- O'zing joylama — server joylaydi.
- Yangi 3D sahna yig'ilmaydi, ssenariy tanasi o'zgarmaydi (bitta o'zgaruvchi qoidasi).

## API
`sinovBoshla` (faqat egasi) · `sinovBekor` (faqat egasi, hali joylanmagan) · `sinovRoyxat` · `sinovTekshir`.
