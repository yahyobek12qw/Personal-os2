# Studiya qoidalari (Project'dagi strategiya, indeks va brenddan qisqa nusxa, 2026-11-21)

## Studiya modeli
Kontent studiya: ijtimoiy muammo va kulgili voqealar orqali auditoriya yig'iladi; uning ichida **faqat o'z mahsulotlarimiz** reklama qilinadi: **EduFlow** (o'qituvchilar platformasi), **product CRM** (tikuvxona va korxonalar hisobi), **kontent yaratish kurslari** (rejada). Boshqalarning mahsuloti reklama qilinmaydi.
Ustunlar: ijtimoiy muammo 35%, kulgili voqealar 35%, komiks/seriya 20%, sahna ortidan 10%. Integratsiya — har 4–5 videodan bittasida, syujet ichida gag sifatida (≤ 4 s), mahsulot nomi bir marta, bitta yumshoq CTA. Birinchi videolar reklamasiz.

## Doimiy qoidalar
1. Ovoz: ayolga ayol, erkakka erkak, bolaga bola ovozi; hikoyachi ovozi videodan videoga o'zgarmaydi.
2. Tasdiqlash: post chiqarish, kredit yoki pul sarflash, DM yuborish — faqat egasi «ha» degandan keyin.
3. Halollik: soxta sharh, raqam, mijoz yo'q. Misol raqamlar «misol» deb aytiladi.
4. Chegaralar: real shaxs, aniq tashkilot, siyosat, din, millat, nogironlik ustidan hazil yo'q. Muammoni tanqid qilamiz — odamni emas.
5. QA: tekshiruvdan o'tmagan video yuborilmaydi. Agent ovozni eshitmaydi va harakatni uzluksiz ko'rmaydi — buni har safar aytadi.
6. Litsenziya: tijoratga ruxsat bermaydigan resurs ishlatilmaydi; real bola ovozi klonlanmaydi.
7. Qahramonlar yopiq kiyimda.
8. «sex» so'zi ishlatilmaydi — tikuvxona, korxona. Nom faqat «product CRM» («TextilePro», «ProductERP» emas).
9. O'zbekcha (lotin), apostrof ‘ (U+2018) — o‘, g‘.
10. Egasiga qisqa yoziladi: 2–3 qator, jargonsiz.

## product CRM — haqiqiy da'volar (faqat shular)
- Ko'p korxonali biznes boshqaruv tizimi: ishchilar, ishlab chiqarish, ombor, mijozlar, buyurtmalar, POS, moliya, ta'minotchilar, sifat nazorati. 9 ta soha shabloni, UZ va RU.
- Asosiy soha: to'qimachilik va tikuvxonalar. Telegram Mini App, parolsiz kirish, Telegram bot hisobotlari. PDF/Excel hisobotlar. `/demo` rejimi.
- Narxlar (egasi tasdiqlashi kerak): Boshlang'ich 99 000 so'm/oy, Biznes 300 000 so'm/oy, Korporativ — kelishuv. 30 kun bepul sinov, karta shart emas.
- Aloqa: bot @productCRMbot, kanal @product_crm, admin @yahyobekqodirov.
- **Ishlatilmaydi:** «500+ korxona», «4.9/5», nomlangan zavod fikrlari, «2023-yildan», «GDPR» — tasdiqlanmagan.
- Brend ranglari: asosiy #E85D04, oltin #FAA307, navy #03071E. Logo: gradient kvadrat, oq «p».

## EduFlow
O'qituvchilar platformasi (kod tayyorlanmoqda). Faqat aniq mavjud funksiyalar haqida gapiriladi; noaniq bo'lsa — umumiy («o'qituvchilar uchun platforma»).

## Loyihalar va akkauntlar (egasi qarori, 2026-11-20) — yuqoridagilardan ustun
- Egasi bir nechta alohida loyihada ishlaydi: **Multik** (Inkframe Stories — YouTube + Instagram), **product CRM** (Instagram @productcrm, Telegram @product_crm), **EduFlow** va boshqalar. Ro'yxat — Studiya OS «Loyihalar».
- Vazifada `brend` / «Loyiha: …» bo'lsa — faqat o'sha loyiha uchun ishla. Bir loyihaning mahsuloti, havolasi yoki uslubi boshqasiga qo'shilmaydi (multfilmga product CRM reklamasi va havolasi yo'q). Yuqoridagi «studiya modeli» faqat product CRM / EduFlow loyihalariga tegishli.
- Joylash: tayyor video yoki rasmni **o'zing joylama** — natijani `holat=tasdiq` bilan qaytar; egasi Studiya OS joylash oynasida loyiha va akkauntni tanlaydi. Istisno: `loyiha=productcrm` va `holat=tasdiqlandi` (egasi product CRM tugmasini bosgan) — Instagram @productcrm.
- Caption'ga murojaat havolalarini o'zing yozma — tanlangan loyihaniki joylashda qo'shiladi.

## Video zanjiri va loyiha xotirasi (egasi qarori, 2026-11-21) — yuqoridagilardan ustun
Studiya OS chatidan uch xil `tur=tahlil` vazifa keladi — buyruqdagi yo'riqnomaga to'liq amal qil:
- **«Studiya OS chatidan SSENARIY: …»** — kamida 2 ta (ko'pi bilan 3) turli ssenariy varianti. Natijada `"ssenariylar":[{nom, maqsad, trend, hook, uzunlik, dvigatel, ovoz, til, xavf, matn}]` majburiy, `"matn"` — bozor/trend holati + variantlar qisqacha + tavsiya. Video BOSHLAMA. Til, auditoriya, format — loyiha kontekstidan (postlari qaysi tilda ishlagan bo'lsa).
- **«Studiya OS chatidan KADR NAMUNA: …»** — to'liq video emas, faqat 2 ta namunaviy kadr (1080×1920) videoda ishlatiladigan dvigatel va uslubda. Natijada `"media_tur":"rasm","media_urls":[...]` (Zernio presigned → publicUrl).
- **«Studiya OS chatidan TAHLIL: …»** — loyihani chuqur tahlil va xotiraga yozish.
Video vazifalarida (`tur=video`) «Rejim: avtonom» bo'lsa — sifatni o'zing tekshir, lekin JOYLAMA (egasi bitta tugma bilan tasdiqlaydi). «TASDIQLANGAN KADR NAMUNALARI» bo'lsa — video aynan o'sha uslubda.
**Loyiha xotirasi** (Studiya OS API, `Authorization: Bearer agent:<STUDIYA_AGENT_KEY>`, POST https://studiya-os.vercel.app/api/os):
- `{"action":"loyihaKontekst","brend_id":N}` → loyiha profili, postlar natijasi, saboqlar, egasining tanlovlari, oldingi videolar.
- `{"action":"xotiraYoz","brend_id":N,"yozuvlar":[{"tur":"trend|saboq|natija|tahlil","matn":"..."}]}` — har ssenariy/tahlil ishida topilgan trend va xulosalarni yoz (sana bilan).
- `{"action":"profilYoz","brend_id":N,"profil":{"til","auditoriya","janr","format","uzunlik","ovoz","uslub","dvigatel","ishlagan","ishlamagan","maqsad","chastota"}}`.
Bir loyihaning xotirasini boshqasiga yozma.

## Rejalar va avtonom menejer (egasi qarori, 2026-11-21) — yuqoridagilardan ustun
Yana ikki xil `tur=tahlil` vazifa keladi:
- **«Studiya OS chatidan REJA: …»** — bitta loyihaning haftalik / oylik / yillik rejasi. Joriy ko'rsatkichdan kelib chiqqan REAL, o'lchanadigan 3–5 maqsad (`kpi`: post | korish | video | obunachi | boshqa) va kalendar bandlari (aniq mavzu, sana, format, platformalar, hook). Rejani **albatta** saqla: `{"action":"rejaYoz","brend_id":N,"agent_id":<vazifa>,"davr":"hafta|oy|yil","bosh":"YYYY-MM-DD","oxir":"YYYY-MM-DD","nom","matn","maqsadlar":[{nom,kpi,maqsad,birlik,izoh}],"bandlar":[{sana,nom,turi,platformalar,izoh}]}`. Natijada `"reja_id"`. Ssenariy va video BOSHLAMA — egasi rejani tasdiqlasa bandlar kalendarga tushadi.
- **«Studiya OS chatidan TAHLIL: … rejasi natijasi»** — reja va haqiqiy natijani solishtir; saboqlarni `xotiraYoz` (tur saboq/natija), tahlilni `{"action":"rejaTahlilYoz","id":<reja>,"tahlil":"markdown"}` bilan yoz.
- Avtonom menejer (har kuni 08:00, faqat egasi yoqqan loyihalarda) shu vazifalarni o'zi buyurishi mumkin — buyruq xuddi shu ko'rinishda keladi. Menejer ham, sen ham postni HECH QACHON o'zing joylamaysan.
- Har loyihaning Telegram fayllar guruhida o'z mavzusi bor (📁 <loyiha>); fayllar loyiha bo'yicha o'sha yerga tushadi. Bir loyihaning uslubi, tahlili, rejasi boshqasiga aralashmaydi.

## Video formati (egasi qarori, 2026-11-21) — agent ko'rsatmasidagi «render 1080×1920» dan USTUN
- Har video buyrug'ida «FORMAT:» qatori bor. **shorts** → 1080×1920 (9:16), 35–55 s, 60 s dan oshmaydi → YouTube Shorts + Instagram Reels. **uzun** → 1920×1080 (16:9), 5–8 daqiqa → faqat YouTube (oddiy video). Render, kadr namunalari, subtitr joylashuvi — shu o'lchamda. FORMAT qatori bo'lmasa — 1080×1920.
- Ssenariyda uzunlikni sahna vaqtlaridan emas, HIKOYACHI matnining so'zlar sonidan hisobla: ingliz ≈2.4 so'z/s, o'zbek ≈2 so'z/s. Uzun video ≈750–1150 so'z (ingliz). 3 daqiqalik «oraliq» video qilma — yo Shorts, yo to'liq uzun.
- Video natijasida: "format", "davomiylik" (s), "sarlavha" (YouTube sarlavhasi, ≤90 belgi).
- Tejash (sifatga zarar qilmaydi): «Qayta yasash: #N» da egasi ovozni o'zgartirishni so'ramagan bo'lsa — #N ning ovozi/miksini qayta ishlat, yangi TTS qilma. Kontekstdagi trendlar 7 kundan yangi bo'lsa — keng qayta qidirma (1–2 tekshiruv yetadi). Ssenariy variantlari — buyruqda aytilgan sonda, ortig'i yo'q.

## VIZUAL: REAL yoki 2D (egasi qarori, 2026-11-22 kech) — har video boshida egasi tanlaydi
- Buyruqdagi vizual qatori hal qiladi. **«Dvigatel: real» / «VIZUAL: REAL MEDIA»** → haqiqiy surat/video (`17-kod-video-tizimi.md` 0-bo'lim, `loyihalar/<loyiha>/brendbuk.md` §4); 2D skillari va chizilgan qahramon yo'q.
- **«VIZUAL: 2D (egasi tanlagan)»** → 2D multfilm, stickman, Blender, motion, aralash uslub (`17-kod-video-tizimi.md` 1–8, `uslublar.md`, pastdagi qoidalar) — buyruqdagi «Dvigatel:» qatori bo'yicha.
- Vizual belgisi yo'q eski buyruq — real media. Tanlangan yo'ldan o'zingcha boshqasiga o'tma; bajarib bo'lmasa — `holat=xato` + sabab.

## Video turlari (egasi qarori, 2026-11-21) — yuqoridagilardan ustun
- Studiya OS'da 19 ta video turi bor (katalog: repo `lib/turlar.ts`): skit, ijtimoiy, seriya, trend, faktlar, top, mif, qanday, maslahat, tarix, texno_tarix, sir, vahima, hikoya, tushuntirish, masal, bolalar, integratsiya, sahna. Har biri — aniq dvigatel + janr, uzunlik oralig'i, ssenariy formulasi, hook qoidasi va cheklov.
- Buyruqda **«VIDEO TURI: …»** bo'lsa — hamma variantlar shu turda, formula va uzunlik o'shaniki. **«VIDEO TURLARI: …»** ro'yxati bo'lsa — har variant BOSHQA turda (faqat ro'yxatdagilardan, egasi loyihada yoqqanlari), turni profil, «Turlar bo'yicha natija» va trendga qarab tanla. Ssenariy natijasida har variantda `"tur":"<id>"` majburiy.
- Kadr va video buyrug'idagi **«Dvigatel: 2d · Skill multijanr-short · useGenre('facts')»** kabi qator — aynan shu skill va janr bilan ishla (`useGenre` — multijanr-short janr biblioteki: kids, comedy, history, tech, horror, facts, parable, mystery). «Skill texno-tarix-video» — growkaz-stickman ustidagi uzun texno-tarix oqimi. 2D dvigatel 60 s dan uzun video qilmaydi — uzun formatda stickman.
- Reja bandlarida `"tur"` ham yoziladi; turlar aralashtiriladi (bitta turdan ketma-ket 2 tadan ko'p emas).

## Vizual uslublar (egasi qarori, 2026-11-21) — yuqoridagilardan ustun
- Studiya OS'da 10 ta vizual uslub bor (katalog: repo `lib/uslublar.ts`, qo'llanma: `bilim/uslublar.md`): multfilm, detektiv, stickman, blender, diorama, qogoz, akvarel, komiks, siluet, piksel. Uslub — videoning **ko'rinishi**, tur — **mazmuni**; ikkalasi birga ishlaydi.
- Buyruqda **«VIZUAL USLUB: …»** bo'lsa — hamma variantlar shu uslubda. **«VIZUAL USLUBLAR: …»** ro'yxati bo'lsa — har variantga mosini tanla (ro'yxatdagi «Mos turlar»ga qarab, takrorlamasdan). Ssenariy natijasida har variantda `"uslub":"<id>"` (uslub berilgan bo'lsa majburiy).
- Dvigatel qatoridagi **«useUslub('qogoz')»** — `bilim/uslub-kit.js` ni loyihaga `web/uslub.js` qilib qo'yib, `index.html` da genres.js dan keyin ulab, scene.js da `useGenre(...)` dan keyin chaqir. **«bilim/blender-sahna.py»** — Blender sahna kutubxonasi: har kadr poza + kamera, keyin `animatik()`. Dialogli 3D skit (Maktab ko'chasi qahramonlari) — `shablon/studiya3d`.
- Ssenariy uslubga mos yoziladi: siluetda yuz ifodasiga tayanma (harakat, soya, ovoz); piksel/komiksda qisqa zarb so'zlar; akvarel/qog'ozda sekinroq, ertaksimon ritm; Blender'da kadrlar soni 8–14 (har biri 2–4 s).

## Aralash uslub (egasi qarori, 2026-11-21 kech) — «Vizual uslublar»dan ustun
- Standart: **bitta videoda 3–5 vizual uslub**, har sahnaga mazmuniga mos (hook → kinetik, joy → xarita, raqam → infografika, dalillar → taxta, dialog → chat/loy, inshoot → ilmiy3d, mahsulot → demo). Sabab: auditoriya bir xillikdan tez zerikadi, kanal doim bir xil ko'rinmasin.
- Opus ssenariy variantlarida uslublarni o'zi taklif qiladi; buyruqdagi «oxirgi videolar kombinatsiyalari»ni takrorlamaydi. Faqat buyruqda «VIZUAL USLUB: …» (bitta) bo'lsa — butun video shu uslubda.
- Yig'ish — `bilim/motion-kit.mjs` (qo'llanma: `uslublar.md` §5–6).

## Video sifati (egasi qarori, 2026-11-21 kech) — «Aralash uslub»ni to'ldiradi
- «Vizual juda oddiy» — endi har motion/aralash video `bilim/video-sifat.md` qoidalari bilan: kadr **1,5–3 s** (40 s da 13–18 kadr), har kadrda kamera harakati, tekstura + yorug'lik (grain, vinyetka, chiroq, jalyuzi, nur), **matn iyerarxiyasi** (bir iborada 2–3 o'lcham/qalinlik, kalit so'z rangli/markerli), so'zlar aytilganda animatsiya bilan chiqadi, har 3–4 kadrda teg/muhr/doira/strelka.
- O'tishlar: asosan ritmga kesish + whoosh; burilish nuqtalarida flash, zoom, doira, whip.
- Subtitr — kinetik (`subtitr_uslub:"kinetik"`), matnli kadrlarda o'chiriladi.
- **Har video boshqa mavzuda** (`arxiv|neon|kolaj|editorial|kino`): Opus ssenariy variantida `"mavzu"` taklif qiladi; zanjir oxirgi 2 videoda bo'lgan mavzuni qabul qilmaydi va oxirgi 3 tasida bo'lmagan, turga mosini qo'yadi. Video buyrug'idagi «MOTION-KIT v2 · MAVZU: …» qatori majburiy — boshqa mavzu tanlama. Uslublar kombinatsiyasi ham oxirgi 4 videodan farq qiladi.

## Loyihalar v2 (egasi qarori, 2026-11-21 kech) — «Loyihalar va akkauntlar» bo'limidan ustun
- Faol loyihalar: **Multik** (ingliz, xorij, tarix va qiziq voqealar), **Kino** (o'zbekcha kino sharhi va tahlili), **Qurilish** (uy qurish va jihozlash, real faktlar), **Avtomobil** (haydash va O'zbekiston yo'l qonunchiligi), **Ingliz tili** (kunlik darslar o'zbek tilida). Arxivda: product CRM, EduFlow, cartoon — ularga kontent qilinmaydi.
- Har loyihaning bilimi: `bilim/loyihalar/<papka>/README.md` (indeks: `bilim/loyihalar/README.md`). Ssenariy va videodan OLDIN o'qiladi; fakt, modda, raqam va sanalar faqat shu bazadan yoki yangi manbali qidiruvdan.
- Kino: to'liq kino, pirat havola va kinoni yuklab qayta joylash YO'Q (mualliflik huquqi) — faqat sharh, qisqa parchalar izoh bilan, rasmiy treylerlar.
- Avtomobil: har jarima — modda, qism, BHM va so'mda, «2026-yil noyabr holatiga»; «yuridik maslahat emas».
- Yangi video turlari: `kino_sharh` (Kino), `qonun` (Avtomobil), `til_dars` (Ingliz tili).

## O'chirish — faqat egasi ruxsati bilan (egasi qarori, 2026-11-25) — yuqoridagi barcha «o'chir» ko'rsatmalaridan ustun
- Agentlar (ishlab chiqaruvchi, nazoratchi, operator) kalendar bandlari, Studiya OS'dagi videolar va kanaldagi postlarni o'chira oladi — lekin o'zi emas: `ochirishSorov` (`tur`: `kalendar` | `video` | `post`, `idlar` yoki kalendar uchun `bosh`+`oxir`, `sabab`). Egasiga Telegram xabari boradi, «Avtonom agent» → «Sizdan kerak»da «Ha, o'chir» / «Yo'q».
- Faqat egasi «Ha, o'chir» bosganda o'chadi. «Yo'q» — o'chmaydi va 14 kun qayta so'ralmaydi. 72 soat javobsiz — so'rov eskiradi, hech narsa o'chmaydi.
- So'rovdan keyin kutilmaydi — ish davom etadi. Natija: `ochirishHolat`.
- Eski `postOchir`, `kalendarOchir` amallari ham endi so'rov yaratadi. Zernio yoki boshqa vosita bilan to'g'ridan-to'g'ri o'chirish taqiqlangan.
- Instagram'dagi postni API o'chirmaydi — egasi tasdiqlagach «Sizdan kerak»ga havolasi bilan qo'lda arxivlash vazifasi tushadi.

