# Ssenariy standarti v3 (2026-11-30) — o‘zbek 3D formulasi

**Nega v3:** 30.11 da uchta o‘zbek tilidagi yuzsiz 3D akkaunt tahlil qilindi: Makon Quruvchi (219 ming obunachi, 9 mln / 2,8 mln / 1,1 mln hitlar), Tomchi (117 ming; 7,5 mln / 3,4 mln / 1,3 mln), Bir Foiz (415 ming; oxirgi 27 video medianasi 229 ming). Bizning cheklovlarimiz bilan bir xil: yuz yo‘q, real kadr yo‘q, o‘zbekcha. **Asosiy saboq: bir xil shablon va sifatda natija 3 ming ham, 500 ming ham bo‘ladi — mavzu va ssenariy hal qiladi.** Tahlil: `loyihalar/raqobat-kuzatuv.md`.

v2 dagi hamma qoida (ABT, hook javob bermaydi, raqam, kattalar ohangi, 8-qoida) **o‘z kuchida**. v3 qo‘shadi: §0 dalilli mavzu va hit turlari, 9-qoida «ichini ko‘rsat», §4 30–55 s tuzilma, §6 loyiha formatlari, §8 post matni va muqova. **Misollarni ko‘chirma** — ular darajani ko‘rsatadi; har video o‘z mavzusi, o‘z raqamlari, o‘z so‘zlari bilan. Raqobatchi videosidagi sarlavha, hook yoki gapni takrorlash — qoida buzilishi.

Bu hujjat — ishlab chiqaruvchi (ssenariy yozadi) va nazoratchi (baholaydi) uchun **bitta o‘lchov**. Brendbukdagi qolip bilan zid kelsa — shu hujjat ustun.

---

## 0. Mavzu — faqat dalil bilan

**Manba:** `bilim/loyihalar/talab-kartalari.md` (har loyiha uchun dalilli kartalar). Kartada yo‘q mavzu faqat **kamida 2 ta mustaqil dalil** bilan:
- (a) o‘zbek akkauntida o‘sha akkauntning odatiy (mediana) ko‘rishidan **≥ 3 baravar** ko‘rilgan video — havola va raqam;
- (b) bizning shu turdagi postimiz natijasi (ko‘rish, ulashish, tomosha vaqti);
- (c) qidiruv avtoto‘ldirishi yoki ajralib chiqqan videolar ostidagi savol.
Ssenariy natijasida: `"dalil":[{"manba":"havola yoki post","raqam":"…"}]`. Dalil 1 ta bo‘lsa — mavzu faqat **hook sinovi** (Sinov rejimi) uchun, to‘liq video uchun emas.

**Hit turlari** (3 akkauntda ≥ 300 ming, bir xil shablonda eng yuqori):
| Tur (`tur_v3`) | Qolip | Dalil (ko‘rish) |
|---|---|---|
| `ichida` — qanday ishlaydi | har kuni ko‘radigan narsaning ichi | bankomat 7,5 mln; minora kran 3,4 mln; kran −20° da muzlamaydi 462 ming |
| `notogri` — noto‘g‘ri ishlatsangiz | buyum + odatiy xato → zarar (so‘m, buzilish, xavf) → to‘g‘risi | boyler klapani 996 ming; 3 qoshiq suv motorni sindiradi 924 ming; kir mashinasini tiqib to‘ldirish 1,4 mln |
| `tejash` — bepul / tejash | sizda bor narsa + aniq raqam + «bepul» yoki paradoks | tom suvi — yiliga 40 tonna 9 mln; −15° da limonxona 2,8 mln; tekin suv isitgich 498 ming |
| `qaysi` — qaysi biri, hisob bilan | 2 variant yonma-yon: narx, tok, suv, mehnat | avtomat yoki yarim avtomat 2 mln (2 068 izoh) |
| `holat` — holat → qaror | real vaziyat + «siz nima qilasiz?» → qonun, jarima | bizning Avtomobil 30 593 (66 ulashish); «Holat → qonun» o‘rtacha 4 869 |
| `bilim` — hayotiy bilim (egasi 2026-12-01) | kundalik ko‘radigan narsani o‘qish / qadamlar tartibi / byudjet hisobi → «ertaga qo‘llab ko‘ring» | Tomchi «raqam rangi — mashina kimniki» (egasi namunasi); Makon «Supa pechka qanday quriladi?» 335 ming |
| `masala` — fakt/masala, miqyos (egasi 2026-12-01) | natija birinchi → tanish narsalar zinasi yoki savol → kutilmagan javob | diqqatqil «shaxmat va guruch» (egasi namunasi); diqqatqil 0,9–1,2 mln |

**Kuchsiz turlar** (xuddi shu akkauntlarda 1–12 ming): mashhur bino tarixi (Humo arena, Kolsevoy), xorij qiziqishi (ko‘chib yuruvchi uylar), quruq ogohlantirish («antifriz — zahar»), mahsulot qiziqishi (bachok ustidagi rakovina), qoida/ball fakti alohida video sifatida, oshxona buyumlarini taqqoslash (41–78 ming). Bunday mavzu tanlanmaydi yoki kuchli turga aylantiriladi (masalan qoida → `holat`).

**Nusxa emas:** raqobatchi mavzusi — talabning dalili. Burchak, raqamlar, sahna, matn va sarlavha — o‘zimizniki. Raqobatchi allaqachon qilgan burchakni takrorlamaymiz (masalan Makon — «bepul qurilish loyihasi»; biz — «xato → qancha pul ketadi»).

---

## 1. To‘qqiz qoida (hamma loyiha)

1. **Bitta tomoshabin, bitta vaziyat, bitta xavf yoki foyda.** Birinchi gapda tomoshabin o‘zini taniydi: «sizning tomingiz», «boyleringiz», «mashinangiz». Diary («men shunday qildim») emas.
2. **Hook savol ochadi, javob bermaydi.** Birinchi 2–3 soniyada ochiq halqa (nega? qancha? qanday?). Javob — videoning o‘rtasi yoki oxirida.
3. **ABT umurtqa.** «…va… LEKIN… SHUNING UCHUN…». Har 2–3 gapda burilish. «Va… va… va…» ro‘yxati — sayozlik belgisi.
4. **Kashfiyot.** Kamida bitta narsa — tomoshabin buni bilmaydi va bilgach «aha» deydi. Manbasi bilan tekshirilgan.
5. **Aniqlik.** Sifat emas — raqam: so‘m, litr, kg, metr, gradus, atmosfera, minut, jarima. Hisoblangan raqamning hisobi natijada yoziladi.
6. **Eskalatsiya.** Har bosqich oldingisidan kuchliroq. O‘rtada (~60 % da) **«yana bir muhim narsa»** — kutilmagan detal (ketayotgan tomoshabinni ushlaydi).
7. **To‘liq yopilish.** Oxirida hook savoliga javob + natija raqamda + vaziyatga bog‘liq savol. Oxirgi kadr boshiga ulanadi (loop) yoki yakuniy karta.
8. **Tushunarlilik va mavzu mosligi.** (a) bir jumla testi ≤ 10 so‘z; (b) foyda testi — ko‘rgan odam ertaga nimani boshqacha qiladi; (c) mavzu — auditoriya o‘zi izlaydigan savol; (d) asosiy dalil his qilinadigan birlikda (so‘m, litr, kg, daqiqa, jarima) — yiliga km, qadam kabi mavhum hosila YO‘Q; (e) bir kadrda ≤ 3 raqam; (f) ko‘rsatilgan narsa hayotdagidek.
9. **Ichini ko‘rsat (yangi).** Asosiy kadr — buyum yoki tizimning **ichi yoki kesimi**: shaffof korpus, yer kesimi, devor qatlami, mexanizm, quvur ichidagi oqim. Raqam obyekt yonida yorliq bo‘lib chiqadi (kerak bo‘lsa hisoblagich bo‘lib o‘sadi: 13 100 → 37 200 L). Har gap = bitta vizual hodisa (kamera yoki obyekt o‘zgaradi). Bir sahna, uzluksiz kamera — afzal.

## 2. Taqiqlangan (nazoratchi avtomatik qaytaradi)
- Ovozda **dars yorliqlari**: «Xato:», «Qoida:», «Narx:», «1-maslahat», «Bilasizmi?».
- Hamma biladigan maslahat, darslik ohangi, nasihat; bolalarcha ohang («vau», undov ko‘pligi).
- Bitta videoda ikki mavzu; mavzusiz «top-5».
- Manbasiz raqam, norma yoki narx; sanasiz narx.
- Hook = sarlavha = javob.
- Mavhum hosila hisob asosiy dalil sifatida; ekranda formula («3,5 × 25 = 87»). Istisno: **bitta** oddiy hisob kartasi (masalan «100 m² × 1 mm = 100 L»), agar u asosiy kashfiyot bo‘lsa.
- Hayotda bo‘lmaydigan sahna.
- **Dalilsiz mavzu** (§0) to‘liq video uchun.
- §0 dagi kuchsiz turlar (o‘zgartirilmasdan).
- Raqobatchi akkaunt nomi, sarlavhasi yoki gapini takrorlash.
- **60 soniyadan uzun Shorts.** Format §6 da ko‘rsatilganidan qisqa yoki uzun bo‘lsa — sababini yoz.

## 3. Hook turlari — har variantda 5 ta yoz, eng kuchlisini tanla
| Tur | Qolip | Misol (faqat daraja uchun — ko‘chirma) |
|---|---|---|
| Narx/yo‘qotish | «X qilsangiz, Y so‘m yo‘qotasiz» | «Kir mashinasini “6 kg” deb to‘ldirsangiz, kir toza chiqmaydi — tok esa to‘liq ketadi.» |
| Aniq og‘riq («Agar…») | «Agar sizda …, sababi bu …da» | «Agar qishda deraza ichidan terlasa — aybdor deraza emas.» |
| Teskari | «… qilmang / hamma … deydi, lekin …» | «Klapandan tomayotgan suvni tiqib qo‘ymang — bu tomchi boylerni saqlab turibdi.» |
| Natija/oldin-keyin | «Bitta o‘zgarish — natija raqam bilan» | «Bir metr quvur — poydevor yonidagi 200 litr suv boshqa joyga ketadi.» |
| Sir/savol | «Nega …?» (javob kutilmagan) | «Nega yangi uyda birinchi qish devor burchagi qorayadi?» |
| **Ichida** (yangi) | «… ichida nima bo‘ladi?» / «… qanday sezadi?» | «Gaz hisoblagich siz ko‘rmagan paytda nimani sanaydi?» |
| **Tejash** (yangi) | «Sizda bor narsa + raqam + bepul» | «Hovlingizdagi yer 2 metr chuqurlikda qishin-yozin bir xil haroratda turadi.» |

Hook tanlash testi: (a) 3 soniyada o‘qiladimi; (b) tomoshabin o‘zini taniydimi («siz», «sizning»); (c) javob hookda yo‘qmi; (d) raqam yoki aniq narsa bormi. Ikkinchi gap — **yo‘qotish yoki ziddiyat** («Siz esa uni …»). To‘rttasi «ha» bo‘lmasa — boshqasini tanla.

## 4. Tuzilma (Shorts 30–55 s; `qaysi` turi 60 s gacha; Avtomobil `holat` — o‘z formatida, §6)
| Vaqt | Vazifa | Ichida |
|---|---|---|
| 0–3 s | Hook | sizning narsangiz + raqam + xavf/foyda/paradoks; vizual — obyekt katta planda, birinchi kadrdan harakat |
| 3–12 s | Isbot / hisob | 1–2 raqam obyekt yonida; ichi ochila boshlaydi (kesim, shaffof) |
| 12–35 s | Ichi / qadamlar | har gap = bitta mexanizm bosqichi yoki qadam, o‘lcham bilan; LEKIN / SHUNING UCHUN burilishlari |
| ~60 % | «Yana bir muhim narsa» | kutilmagan detal yoki xavf |
| oxirgi 6–8 s | Natija + savol | natija raqamda (so‘m, litr, kg); vaziyatga bog‘liq savol («Sizda qaysi turi?»); oxirgi kadr boshiga ulanadi |

So‘zlar: o‘zbekcha ≈ 2 so‘z/s → 30 s ≈ 60, 45 s ≈ 90, 55 s ≈ 110 so‘z. Har gap ≤ 12 so‘z. Ovoz tezlashtirilmaydi (atempo ≤ 1,0), gaplar orasida 0,3–0,5 s pauza.

## 5. O‘z bahosi (natijaga yoziladi; nazoratchi shu jadval bilan tekshiradi)
`"oz_baho": {"hook":1-10,"kashfiyot":1-10,"aniqlik":1-10,"ziddiyat":1-10,"foyda":1-10,"kattalar":1-10}`
- **O‘tish chegarasi:** hook ≥ 8, kashfiyot ≥ 7, kattalar ≥ 8, qolganlari ≥ 7.
- `"abt"`, `"kashfiyot"`, `"raqamlar"`, `"bir_jumla"`, `"foyda"`, `"hooklar"` (5 ta, tur bilan) — v2 dagidek.
- **Yangi:** `"tur_v3"`: `ichida | notogri | tejash | qaysi | holat`; `"dalil"`: [{"manba","raqam"}] (§0); `"ichi"`: 1 jumla — videoda qaysi kesim yoki ichki ko‘rinish bo‘ladi.

---

## 6. Loyihalar bo‘yicha

**Qayta tuzish (2026-11-30 kech, 14 akkaunt):** bitta akkaunt — bitta nisha, 1–2 doimiy seriya (seriya nomi muqova yorlig‘ida, raqam bilan). Bitta nishada obunaga aylanish ~1,3 % (Makon Quruvchi), aralash mavzularda ~0,17 % (zelmar_ai). Seriyadan tashqari mavzu — yo‘q.

**KAMERA QOIDALARI (Texnika, Qurilish, Avtomobil «Yo‘lda nega shunday?», Multik) — Makon Vizual «Kir yuvish mashinasi qanday ishlaydi?» qolipi:**
1. 0–1 s: makro — buyum yoki uning qismi ekranning ≥ 70 % ida; birinchi kadrdan harakat.
2. Har gap — bitta qism: kamera o‘sha qismga yaqinlashadi (qism kadrning 50–80 % i), qism qizil (emissive) bilan ajratiladi, qolgani neytral yoki xira.
3. Plan nisbati: ~60 % yaqin, ~30 % o‘rta, ~10 % umumiy. Ikki buyumni uzoqdan bitta kadrda uzoq ushlab turish — yo‘q (T-1 sinovi saboqi: buyumlar kichik chiqdi).
4. Kamera doim harakatda: sekin orbit (10–20°/s) yoki itarib kirish; har 2–3 gapda bitta past (pastdan yuqoriga) yoki tepadan ko‘rinish.
5. Ochish: panel uchib chiqadi (yechiladi) yoki korpus shaffof; detal yonida kichik yorliq (kg, litr, so‘m).
6. Oxirida yakuniy kadr — seriya nomi + sarlavha + 1 raqam, yoki birinchi kadrga ulanadigan loop.

### ⭐ FOYDA BIRINCHI (egasi 2026-12-01 — hamma loyihaga, USTUN qoida)
Har video tomoshabinga **bitta aniq, ishlatsa bo‘ladigan narsa beradi** — bilim, ko‘nikma, to‘g‘ri qaror yoki do‘stga aytib beradigan hayratli fakt/masala. Vizual zaif bo‘lsa ham foyda kuchli bo‘lsa auditoriya o‘sadi; foyda yo‘q bo‘lsa eng chiroyli video ham kerak emas.
- Mavzu tanlashdan oldin 2 javob: **(1) tomoshabin nima oladi?** (1 jumla, aniq: «panel chirog‘ining 3 rangini o‘qiydi») **(2) qachon ishlatadi?** (ertaga yo‘lda / xaridda / imtihonda / qurilishda / do‘stiga aytib berganda). Javob «qiziq, lekin hayotda kerak emas» → mavzu yaroqsiz.
- Ssenariyda bilim **o‘rgatiladi**: qoida → ko‘rgazmali misol → tomoshabin o‘zi qo‘llay oladigan oxirgi gap («Ertaga yo‘lda qarab ko‘ring», «Shu hisobni o‘z uyingizga qiling»).
- O‘lchov: **saqlash va ulashish** (keyin obuna). Ko‘rish — ikkinchi.
- Har video seriyada (nomi + № muqovada), mavzu loyiha tavsifidagi seriyalardan.

### ⭐⭐ EGASI NAMUNALARI QOLIPI (2026-12-01; 5 video — barcha loyihaga)
Egasi yuborgan namunalar: diqqatqil «shaxmat va guruch» (49 s), Tomchi «raqam rangi» (44 s), «spoyler yoki qanot» (74 s), «nega kambag‘al kambag‘allashadi — tovuq masali» (98 s), «chap qator» (60 s). Mavzularining o‘zi takrorlanmaydi — **qolip** olinadi:
1. **Hook — 5 formula** (birini tanla, 1–2 gap):
   - *Tuzatish:* «Ko‘pchilik buni X deydi. Aslida bu — Y.»
   - *Aybni burish:* «[Yomon holat] bo‘ldi. Aslida bunga siz sababchisiz.»
   - *Katta savol + kichik misol:* «Nega …? Javobni bitta oddiy [narsa] tushuntirib beradi.»
   - *Yashirin kod:* «[Kundalik narsa] sizga [nimani] aytadi.»
   - *Natija birinchi:* «[Kichik narsa] … butun O‘zbekistonni …»
2. **«Avval muammoni ko‘raylik»** — mexanizm ekranda: sabab → oqibat zanjiri (havo oqimi chiziqlari, kuch strelkalari: qizil — xavf, havorang — foydali kuch; tormoz chiroqlari to‘lqini; raqam pill: km/soat, so‘m). Tomoshabin «nega»sini ko‘radi, keyin qoidani qabul qiladi.
3. **«Lekin buning ham narxi bor»** — muvozanat: yutuq va yo‘qotish, mif tuzatish («ko‘pchilikda bu chiroy uchun»).
4. **Manba kartasi** — qonun yoki manba qisqa iqtibos bilan, raqami bilan (masalan «YHQ, __-band: …» — faqat lex.uz dagi aniq matn).
5. **«Xullas, qoida oddiy: …»** — eslab qolinadigan 1 jumla.
6. **Interaktiv yakun** — savol yoki **A/B/C test kartasi** («Siz nima qilasiz?» + 3 variant), javob izohda.
7. **Aniq kishiga ulashish** — «…qilmoqchi bo‘lgan / doim … qiladigan do‘stingizga yuboring» (kimga — aniq ayting).
8. **Masal (hikoya)** — 3 guruh, har biri boshqa tanlov → vaqt o‘tib natija raqamda (▲/▼ hisoblagich); xulosa — **tomoshabin qila oladigan harakat**. Hech bir guruhni kamsitish yoki ayblash yo‘q.
9. **Uzunlik:** tushuntirish va masal **45–90 s** mumkin (namunalar 44–98 s) — sharti: har 3–5 s yangi ma’lumot yoki burilish; ro‘yxat va holat — 35–60 s.
10. **Subtitr** (beshalasida bir xil): 2 qator, qalin, kalit so‘z aksent rangda, pastki-o‘rta qismda, so‘z-so‘z.

### Texnika (o‘zbek, 23–45 yosh oilalar, yangi uy jihozlayotganlar) — «Texnika qanday ishlaydi va qanday tanlash»
- **Beramiz:** texnika ichida nima bo‘lishini tushunish (to‘g‘ri ishlatish, buzmaslik), cheklangan pulga to‘g‘ri jihozlash, xariddan oldin to‘g‘ri qaror — real so‘mda.
- **Seriyalar:** (1) «ICHIDA NIMA BOR? · №» — har texnikaning ishlashi kesimda (kir mashinasi, muzlatgich, boyler, konditsioner, mikroto‘lqinli pech, changyutgich, gaz plita) + 1 amaliy qoida; 35–50 s. (2) «10 MILLIONGA · №» — byudjet bilan jihozlash: 10/15/20 mln so‘mga ijara uy, yangi oila oshxonasi, bolalar xonasi — ro‘yxat, real narx (2–3 do‘kon, sana), nimada tejash mumkin, nima kutsa bo‘ladi; 40–55 s. (3) «QAYSI BIRI? · №» — 2 variant yonma-yon, NARX · TOK · SUV · MEHNAT.
- **Mahalliy kontekst:** katta oilalar (4–6 kishi), suv bosimi past uylar, qishki tok, panel uylarda tor eshik. Narx — texnomart.uz, mediapark.uz, uzum.uz (sana bilan); brend reklamasi yo‘q.

### Avtomobil (o‘zbek, haydovchilar, avtomaktab o‘quvchilari, mashina olmoqchilar) — «Haydovchi bilimi»
- **Beramiz:** yo‘lda va mashina bilan hayotda kerak bo‘ladigan bilim — o‘zini himoya qilish, pul tejash, xavfsiz haydash. Jarima — asosiy mavzu emas, bilim ichida oqibat sifatida keladi.
- **Seriyalar:** (1) «BILIB QO‘YING · №» — har kuni ko‘radigan narsani o‘qishni o‘rgatish: panel chiroqlari, shina yozuvlari, yo‘l chiziqlari va kam biladigan belgilar, kamera qanday o‘lchaydi, yoqilg‘i (benzin/metan/propan 100 km ga so‘mda), mashina olishda tekshirish; ro‘yxat formatida 6–9 qoida, 35–45 s, oxirida «Ertaga yo‘lda qarab ko‘ring» (egasi namunasi — Tomchi «raqam rangi»). (2) «HUQUQINGIZNI BILING · №» — YPX to‘xtatsa, avariyadan keyingi 10 daqiqa, jarimani to‘lash va chegirma, shtraf maydonchasi, sug‘urta: qadamlar tartibi + qonun moddasi. **Faqat lex.uz dagi amaldagi matn, moddasi va sanasi bilan; yuridik maslahat emas; xodimlarni yomonlash yo‘q.** (3) «SIZ NIMA QILASIZ? · №» — holat → to‘g‘ri harakat → oqibat (jarima so‘mda); eng yaxshi natijamiz shu format.
- ❌ «Bugun YHQ ning 12-bandini o‘rganamiz» (dars yorlig‘i); ❌ raqobatchi mavzusini aynan takrorlash (Tomchi «raqam rangi» — namuna, mavzu emas).

### Ingliz tili (o‘zbekcha izoh, inglizcha so‘zlar; 15–30 yosh, IELTS va Milliy sertifikat (CEFR) uchun o‘qiyotganlar) — «Sertifikatga tayyorlov: B1 → B2+»
- **Beramiz:** imtihonda ball oshiradigan aniq narsa — oddiy so‘z o‘rniga B2/C1 so‘z, Speaking va Writing iboralari, imtihon layfxaklari. O‘zbekistonda ingliz tili asosan **sertifikat uchun** o‘rganiladi — mavzu shundan.
- **Seriyalar:** (1) «ODDIY → KUCHLI · №» — A2/B1 so‘z yoki ibora (very good, I think, a lot of, because, big problem) → 3–5 ta B2/C1 muqobil (CEFR darajasi lug‘atdan: Cambridge/Oxford Learner’s) → har biri imtihon gapida → talaffuz 2 marta; 25–40 s. (2) «IELTS LAYFXAK · №» — rasmiy formatga asoslangan strategiya (Speaking Part 2 tayyorgarlik daqiqasi, Listening imlo va so‘z limiti, Writing Task 2 tuzilmasi, Reading skimming); manba — ielts.org / British Council / IDP; 30–45 s. (3) Zaxira: «BUNDAY DEMANG» — ball yo‘qotadigan tipik xatolar.
- **Sur’at:** ≤ 2,4 so‘z/s, inglizcha so‘z 2 marta (sekin + tabiiy), ekranda so‘z + daraja belgisi (B1 → B2).
- ❌ ball va’dasi («7.0 kafolat»); ❌ kontekstsiz so‘z ro‘yxati.

### Qurilish (o‘zbek, uy quruvchi oilalar 28–60) — «Uy qanday quriladi — O‘zbekistonda, bosqichma-bosqich, narx bilan»
- **Beramiz:** uy qurmoqchi odam bosqichlar tartibini, har bosqichda nima qilinishini, material miqdorini o‘zi hisoblashni va narxini biladi — ustaga ko‘r-ko‘rona ishonmaydi, ortiqcha pul to‘lamaydi.
- **Seriyalar:** (1) «UY QANDAY QURILADI · №» — tartib bilan: bosqichlar va pul taqsimoti → poydevor (necha kub beton) → beton quyish va qotishi (7/28 kun) → g‘isht terish (1 m² ga nechta) → seysmik kamar → yopma va tom → elektr va suv → suvoq va pardozlash; har qism oldingisiga ulanadi («o‘tgan safar poydevor quydik — endi…»), 40–55 s, Elitstroy qolipi (bo‘sh yer → uy o‘sadi). (2) «O‘ZBEKISTONDA QANDAY UYLAR · №» — g‘isht, gazoblok, paxsa, karkas; 1 sotixga qanday uy sig‘adi; qaysi biri issiq/arzon/zilzilaga chidamli — real so‘m. (3) Zaxira: «UY TEKSHIRUVI», «USTA HIYLASI».
- **Raqamlar:** hajm formulasi ekranda (eni × bo‘yi × qalinligi), narx so‘mda va sanasi bilan (bozor narxi 2–3 manba). **Norma:** faqat O‘zbekiston (QMQ/ShNK), matni o‘qilgan bo‘lsa; seysmika — manbali; gaz va elektr — «litsenziyali ustaga».

### Multik (o‘zbek, 16–40 qiziquvchan) — «Aql bovar qilmaydigan faktlar va masalalar»
- **Beramiz:** odamni ushlab turadigan hayratli fakt yoki masala — raqam bilan, tushunarli, do‘stiga aytib beradigan («bilasanmi…?»). Foyda — dunyoqarash va mantiq (ehtimollik, miqyos, fizika), izohda o‘ylashga chorlash.
- **Seriyalar:** (1) «TASAVVUR QILING · №» — miqyos zinasi (egasi namunasi diqqatqil «shaxmat va guruch»): natija birinchi, har 2–4 s tanish narsa bilan solishtirish, O‘zbekiston bilan taqqoslash, loop; 40–50 s. (2) «MASALA · №» — mantiq/ehtimollik masalasi (tug‘ilgan kun paradoksi, 3 eshik, arqon va Yer): savol → tomoshabin taxmini → kutilmagan javob → ekranda isbot; izohga «Siz nima dedingiz?»; 35–50 s. (3) Zaxira: «TANA SIRLARI» (g‘urra, hiqichoq, qavariq…).
- **Raqam:** har biri 2 mustaqil manba; hisob ssenariyda; mavhum raqam tanish narsaga aylantiriladi (litr → basseyn, km → Toshkent–Samarqand).
- ❌ Texnika, avtomobil, qurilish mavzulari (boshqa loyihalarniki); ❌ raqobatchi mavzusini aynan takrorlash («shaxmat va guruch»).

---

## 7. Nazoratchi uchun (ssenariy darvozasi)
1. §2 taqiqlari bormi — bor bo‘lsa «qayta» (qaysi gap, nima qilish kerak).
1a. **§0 dalil:** `dalil` da kamida 2 ta mustaqil dalil (yoki mavzu talab-kartalari.md da) — bo‘lmasa «qayta» (mavzu almashadi). Mavzu §0 dagi kuchsiz turda bo‘lsa — aniqlik va foyda ≤ 6.
1b. **8-qoida:** bir jumla va foyda testi — o‘zing yoz; chiqmasa «qayta».
1c. **9-qoida:** Texnika, Qurilish va Multik variantida ichki ko‘rinish / kesim yo‘q bo‘lsa — tuzatish talabi («qaysi kesim ko‘rsatilsin»).
2. §5 jadvali bo‘yicha o‘zing bahola (ishlab chiqaruvchi bahosiga ishonma).
3. Raqamlar: manbasi va sanasi bormi, hisob to‘g‘rimi.
4. MIJOZ testi: hook va birinchi 2 gapni o‘qib — to‘xtardimi?
5. Raqobatchi videosidagi sarlavha yoki gap takrorlanganmi — takrorlangan bo‘lsa «qayta».
6. Qaror: eng yaxshi variant chegaradan o‘tsa — «ok» + videogacha tuzatiladigan aniq gaplar; o‘tmasa — «qayta» + har variant uchun aniq talab.

---

## 8. Post matni (caption), muqova va yakun

**Instagram caption** (uchala akkauntda bir xil qolip):
1. **1-qator — hook** (≤ 125 belgi, «ko‘proq»dan oldin ko‘rinadi), 0–1 emoji.
2. Bo‘sh qator, keyin **videoning mazmuni matnda**: 3–6 qisqa qator, raqamlar bilan, javob ham shu yerda — ovozsiz ko‘rgan yoki saqlab qo‘ygan odam o‘qib tushunsin.
3. **Vaziyatga bog‘liq savol** + 👇 («Sizning boyleringiz tomadimi? 👇», «Siz qaysi turini ishlatasiz?»).
4. **Yuborish chaqirig‘i — aniq kimga:** «📩 Buni yangi uy qurayotgan do‘stingizga yuboring». (Instagram uchun yuborish — obunachi bo‘lmaganlarga yetishning eng kuchli signali.)
5. **6–10 heshteg:** 2 keng (#uzbekistan #bilasizmi), 3–5 nish, 1 brend. Manba qatori (narx, qo‘llanma) — heshtegdan oldin, qisqa.
6. «Like bosing», «obuna bo‘ling» — yo‘q (profil va seriya nomi shu ishni qiladi).

**Muqova** (muqova5.js): yorliq — loyihaning **o‘zgarmas seriya nomi** + raqam; sarlavha 2–3 qator, ≤ 6 so‘z, bitta urg‘u — hookning va’dasi; chip — bitta raqam (narx, litr, gradus). Muqovadagi obyekt — videoning asosiy obyekti, katta.

**Yakun:** oxirgi 1–2 s boshiga ulanadi (loop) yoki yakuniy karta (seriya nomi + 1 raqam). Ovozda reklama va «obuna bo‘ling» yo‘q.

---

Manbalar (tamoyillar): v2 manbalari (Randy Olson — ABT; MrBeast ishlab chiqarish qo‘llanmasi; qisqa video hook tadqiqotlari) + 30.11 dagi o‘zbek akkauntlari tahlili (Makon Quruvchi, Tomchi, Bir Foiz — profil to‘ri, embed sahifalar, kadr varaqlari).
