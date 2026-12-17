# Uslub v4 — egasi tasdiqlagan vizual va ssenariy standarti (2026-11-25)

Egasi 25.11 kuni har loyihani raqobatchilar bilan solishtirib, sinov videolarini ko‘rib tasdiqladi. **Bu hujjat uslub-v3 dan ustun.** Ishlab chiqaruvchi shu standart bo‘yicha yasaydi, nazoratchi shu standart bo‘yicha tekshiradi. Yangi uslub o‘ylab topilmaydi — o‘zgaradigani faqat mavzu, sahna hodisalari va kamera yo‘li.

Tayyor kod: `bilim/media-kit/v4/` (README — o‘rnatish va render). Namuna kadrlar: `/uslub/v4/<papka>-{A,B,C}.jpg`.

## 0. Hamma loyihaga umumiy qoidalar
1. **Bitta dunyo, kesishsiz kamera** (3D loyihalar): video boshidan oxirigacha bitta uzluksiz kamera yo‘li. Kamera hech qachon to‘xtamaydi va bir tomonda 3 s dan ortiq turmaydi: makro → umumiy → tepadan → kesim → detal. Har 2–4 s da yangi plan.
2. **Dunyo to‘liq bo‘lsin:** obyektning faqat burchagi emas, butun obyekt va atrofi; kadr chetida bo‘sh joy yoki «chala» geometriya qolmasin.
3. **Fishka:** har videoda kamida bitta — kesib ochish (yarmi surilib ichi ko‘rinadi), sahnadagi sanoq raqami, o‘lcham chizig‘i, ob-havo o‘zgarishi.
4. **Matn — bitta qatlam va MATN VIZUALNI TO‘SMAYDI (egasi talabi 2026-11-26):** sarlavha ovozni takrorlaydi (≤ 2 qator), bir vaqtda ≤ 2 yorliq. Kadr zonalarga bo‘linadi (1080×1920):
   - **Matn zonasi 288–620 px** — kicker + sarlavha (≥ 70 px, uzun bo‘lsa avtomatik kichrayadi, 3 qatorga o‘tmaydi).
   - **Obyekt zonasi ~640–1430 px** — asosiy obyekt/yuz/chorraha **butunligicha shu yerda**. 3D kitlarda kadrlash `media-kit/v4/zona.js` bilan: `kadrla()` (obyekt qutisi zonaga sig‘adi — kerak bo‘lsa kamera tasviri kichrayadi/suriladi), `markazla()` (dunyo-sahna: kamera nishoni zona markazida), `aralash()` (umumiy ↔ yaqin plan sakrashsiz). Rejissyor kamera yo‘li o‘zgarmaydi — faqat kadrlash.
   - **Yorliqlar obyekt YONIGA** (`yorliqJoy()` — obyekt qutisidan tashqari chetga), matn zonasiga va pastki 480 px ga tushmaydi. Ingliz tili (Dialog 3D, egasi 2026-11-28) — real surat YO‘Q: pufakcha gapirayotgan 3D qahramon boshining ekrandagi qutisi (`kafe3d.js` → `bosh()`/`window.BGAT`) yonida yoki ostida, boshni yopmaydi.
   - Pastki 480 px da matn yo‘q. Sarlavha ostidagi qorong‘i/oqish gradient faqat 0–650 px (obyekt ustiga tushmaydi).
   - Tekshiruv: har kadrda «sarlavha yoki yorliq asosiy obyekt/yuz ustidami?» — ha bo‘lsa qaytariladi.
5. **Ssenariy:** bitta muammo → bitta yechim. Har gap = bitta vizual hodisa. Raqam manbali; narx va norma tekshirilmagan bo‘lsa aytilmaydi.
6. **O‘zbekcha ovoz tezlashtirilmaydi:** `atempo ≤ 1.0`, «brisk» ohangi yo‘q, gaplar orasida 0,3–0,5 s pauza; video uzunligi ovozga moslanadi (ovoz videoga emas). Inglizcha ovoz tempi — hozirgidek.
7. **Qayta ishlatish (token tejash):** dunyo va modellar kit ichida saqlangan — qaytadan yasalmaydi. Har video uchun faqat ssenariy fayli (hodisalar, kamera kalitlari, matn) yoziladi.
8. **O‘zini tekshirish (topshirishdan oldin, majburiy):** har 0,5 s dan kadr → varaq → o‘zing ko‘r; `korish.py` xavfsiz zona chiziqlari bilan; oxirgi 2 s harakatli; birinchi kadr — harakatdagi obyekt.

## 1. Multik — «Lifehack 3D · Iliq x-ray» (B variant)
- Vizual: Three.js, bitta 3D obyekt dunyosi, iliq yorug‘lik, **haqiqiy kesim** (three-bvh-csg — teshik va ichki qism), AO (n8ao), HDRI, postprocessing. Kit: `v4/multik/`.
- Ssenariy formati — **«sinov va oqibat»**: obyekt + savol → «agar bu bo‘lmasa nima bo‘ladi» sinovi → oqibat ko‘rsatiladi → qanday ishlaydi → amaliy maslahat. 10–20 s, keyin 30–45 s gacha.
- Til (egasi 2026-11-28): **o‘zbekcha** — ovoz, ekrandagi matn, sarlavha, caption; yorliq «LAYFXAK 3D · SINOV». Mavzular kundalik buyumlar (universal), o‘lchov metrik.
- Ovoz: Gapiring Large · m1, rol assistant, ohang warm (0.6-qoida: sekin, pauzali). Muqova — `muqova5.js` (Multik andozasi).

## 2. Avtomobil — «Imtihon mavzusi 3D»
- Vizual: Three.js 3D chorraha (kunduzi, soyalar), mashinalar (sedan, SUV, Damas), binolar, daraxtlar. Kit: `v4/avtomobil/avto-kit.js` — dunyo va modellar tayyor, ssenariy `avto-film.js` namunasidek yoziladi. **Blender ishlatilmaydi** (4 daq/kadr o‘rniga ~1 s/kadr).
- Ssenariy formati: **savol → A/B/C variantlar + 3-2-1 sanoq → mashinalar javobni «o‘ynab» ko‘rsatadi → bitta qoida (YHQ bandi, matni o‘qib tekshirilgan)**. 12–15 s.
- Ovoz: o‘zbekcha, 0.6-qoida (sekin, pauzali).

## 3. Ingliz tili — «Dialog 3D» (egasi 2026-11-28; «Real foto dialog» ARXIV)
- Vizual: Three.js **3D sahna** (kafe, keyin aeroport, do‘kon…) + **Kenney Mini Characters** (CC0) 3D qahramonlar. **Real/stok surat ishlatilmaydi** (egasi: «real fotolar juda yomon»). Kit: `v4/ingliz-tili/kafe3d.js` (`ROL`, `KAM`), `kafe3d.html`, `core.js`, `style.css` (Fredoka); render `PAGE=kafe3d.html node rendere.js`.
- Kamera: shot-reverse shot — gapirayotgan qahramon yuzi ko‘rinadi, qahramon almashganda **kesish**; peshtaxta past, qahramon tanasi ko‘rinadi; pufakcha boshni yopmaydi.
- Ssenariy formati: **vaziyat → dialog (pufakchalar) → «Bunday demang / Bunday deng» → qolip kartasi**. 20–40 s.
- Sur’at (egasi 2026-11-28: «juda tez»): o‘zbekcha ≤ 2,4 so‘z/s; savoldan keyin 1,2–1,5 s pauza; har inglizcha ibora 2 marta (avval sekin va aniq, 0,8 s pauza, keyin tabiiy); bir videoda 2–3 ta oddiy ibora.
- Ovoz: Gemini Leda — o‘zbekcha tushuntirish iliq va sekin, inglizcha iboralar aniq talaffuz bilan.

## 4. Qurilish Global — «Diorama 3D» (X-Ray Section o‘rniga)
- Vizual: Three.js **orol-diorama** — butun uy (tom, mo‘ri, ayvon, derazalar yonib turadi), uy ichi, yerto‘la, poydevor, tuproq qatlamlari, hovli. Old yarim **eshikdek ochiladi** — kesim ko‘rinadi, oxirida yopiladi. Yomg‘ir → yechimdan keyin quyosh. Real/stok surat **ishlatilmaydi** (mavzuga mos kelmaydigan surat — 25.11 dagi 7 ta qaytarishning asosiy sababi). Kit: `v4/qurilish/qg2.js`.
- Ssenariy formati (30–40 s): **ilgak (nuqson makro) → raqam → mexanizm → oqibat → «O‘zingiznikini tekshiring» (belgi) → 2 qadamli yechim → natija → 2 raqam bilan yakun**. Bosqich belgisi: MUAMMO / BELGI / YECHIM.
- Til va bozor (egasi 2026-11-28): **o‘zbekcha, O‘zbekiston uylari** — bosqich belgisi **MUAMMO / BELGI / YECHIM**, yorliq «UY TEKSHIRUVI · NN», o‘lchov metrik, pul so‘mda. Mavzular: g‘isht/blok uy, kombi qozon va radiator, gaz va is gazi, quvur muzlashi, namlik, mog‘or, otmostka, tom.
- Kamera namunasi (qg2.js, 27 kalit): makro → quvur bo‘ylab tepaga → tepadan → sho‘ng‘ish → uy ochiladi → yer osti → makro yoriq → yerto‘la → belgi ustida aylanish → yechim → kesim yon ko‘rinishi → baland ¾ → umumiy.
- Ovoz: Gapiring Large · m1, assistant_formal, calm (0.6-qoida). Normalar: **faqat O‘zbekiston (QMQ/ShNK)** va faqat matni o‘qilgan bo‘lsa; aks holda «ustaga maslahat qiling». IRC va AQSh normalari, dollar, fut/°F **ishlatilmaydi**.

## 5. Qurilish (O‘zbek) — 2026-11-28 dan Qurilish Global o‘zi o‘zbekcha (§4); bu bo‘lim faqat tarix uchun
### (ARXIV) Global bilan bitta sahna, ikki til
- Vizual: Qurilish Global sahnasi va kamera yo‘li **o‘zgarishsiz**. Yangi 3D yasalmaydi.
- O‘zgaradi: (1) ovoz — o‘zbekcha (0.6-qoida); (2) ekrandagi matn — o‘zbekcha; (3) o‘lchov — **metrik** (5 ft → 1,5 m; 6 in / 10 ft → 3 m ga 15 sm); (4) norma — faqat O‘zbekiston (ShNK/QMQ), matni o‘qilmagan bo‘lsa raqam normaga bog‘lanmaydi.
- Texnik: til = bitta sozlama (gap vaqtlari + matnlar). O‘zbekcha ovoz uzunroq, shuning uchun kadrlar ikkinchi marta **mashinada** render qilinadi (~8 daqiqa, deyarli token sarflamaydi). Ya’ni ikkinchi til uchun ssenariy/sahna qayta yozilmaydi.
- Mavzu tanlashda: ikkala bozorga mos mavzu (tarnov, otmostka, namlik, kondensat). Faqat AQSH uyiga xos mavzu (masalan, karkas uy chordog‘i) o‘zbek versiyasiga chiqmaydi.

## 6. Kino — hozircha uslub-v3 («Kadr siri»), egasi hali qayta ko‘rmagan.

## 6a. Texnika — «Buyum vitrina 3D» (v2, 2026-11-26 kechqurun; v1 «Xona maket 3D» hikoyasi ARXIV)
- Bozor: O‘zbekiston, o‘zbekcha. **Yo‘nalish (egasi):** uy jihozlari va ro‘zg‘or buyumlarini **tanlash** — qaysi birini olish, o‘lcham/sig‘im (litr, kg, kVt, dyuym), sig‘adimi, narx darajalari, xarid xatolari, «X mln so‘mga jihozlash». Brend nomi reklama bosqichigacha ekranda yo‘q.
- Vizual: Three.js yorug‘ studiya; **buyum — bosh qahramon**, katta planda (zona 640–1330). 1–3 variant podiumda yonma-yon, sm o‘lcham chiziqlari, xususiyat chiplari, narx yorliqlari, mos variant ✓. Joylash ko‘rsatilsa — faqat o‘z xonasida, real joyda. Kit: `v4/texnika/vitrina.js` (asosiy); `texnika.js` — faqat xona/oshxona dunyosi kodi (uning «yo‘lak/ish uchburchagi» hikoyasi ishlatilmaydi).
- YO‘Q: qiyshiq tepadan reja asosiy kadr sifatida, zigzag «yurish yo‘li» chiziqlari, ekranda formula, buyum xonadan tashqarida.
- Ssenariy formati (**2026-11-30 dan `ssenariy-v3.md` §6 Texnika ustun: «qaysi biri» 40–60 s, «noto‘g‘ri ishlatsangiz» 30–45 s, shaffof korpus**; quyidagisi eski, 25–35 s, `ssenariy-v2.md` §6 Texnika): do‘kon savoli + xavf → ko‘pchilik nima qiladi → LEKIN (so‘m/sm/litr) → kashfiyot (manbali tanlov mezoni) → variantlar yonma-yon, mosi ✓ + narx → javob + «Oilangiz necha kishi?» kabi savol.
- Narx: manbali va sanali (texnomart.uz, glotr.uz, olx.uz), ekranda «~» bilan yaxlit; manba qatori oxirida ko‘rinadi. Tanlash mezoni — ishlab chiqaruvchi/mustaqil qo‘llanma («qo‘llanma» deb aytiladi, diapazon bilan).
- Ovoz: Gapiring f1, assistant_formal, warm (0.6-qoida: sekin).

## 7. Nazoratchi uchun
- Tekshiruv asosi — shu hujjat va namuna kadrlar. «Yangilik yo‘q», «oldingi videoga o‘xshaydi» — qaytarish sababi **emas** (uslub ataylab bir xil).
- **Birinchi tekshiruvda to‘liq ro‘yxat** beriladi. **Qayta tekshiruvda** avval oldingi talablar bajarilgani tekshiriladi; bajarilgan bo‘lsa va qoida buzilishi qolmagan bo‘lsa — «ok». Yangi mayda kamchilik keyingi videoga saboq sifatida yoziladi.
- Qoida buzilishi (har doim qaytariladi): matn tugmalar ostida yoki o‘qilmaydi; **sarlavha/yorliq asosiy obyekt yoki yuz ustida (§0.4)**; noto‘g‘ri fakt/norma; ovoz nuqsoni; logotip; kiyim; 3 s dan uzun qotgan kadr.
- 3D kadrda texnik nuqson (soya «acne» yoki yo‘q, yuvilgan/juda to‘q rang, shisha-metall «plastik», sekin render) — tuzatish talabini `bilim/threejs/README.md` dagi tegishli bo‘limga bog‘lab yoz.
- **Raqobatchini ko‘rish** (2026-11-28): `media-kit/raqobat.py` — `royxat <akkaunt>` va `kor <video>` → hook.jpg, varaq_1.jpg, kesimlar, subtitr. TikTok to‘liq, YouTube — muqova + avto-kadrlar, Instagram — WebFetch. Kuniga ≤ 3 video.

## 8. Boshqaruv — ritm va jadval (2026-11-26, v2)
- Hammasi web → **Boshqaruv** dan: hamma loyiha (arxiv ham) — **Jadvalda / Pauza (… gacha) / Jadvaldan tashqarida / Arxiv**; chastota (6 soat … haftada 1), joylash vaqti, **ishlab chiqarish oynasi** (avto yoki qo‘lda: boshlanish + soat), boshlanish sanasi. Egasi qoralama yig‘adi → **Ko‘rib chiqish** (oynalar, ogohlantirish, tavsiya, kalendar farqi, limit bashorati) → **Tatbiq qilish**.
- Tatbiq: sozlama + kalendar (bandlar ko‘chadi, 7 kun ichida bo‘sh ritm kunlariga band) + agent xotirasida bitta `[jadval]` qoidasi + jurnal + menejer chati + Telegram. Yangi qo‘shilgan loyiha — boshlang‘ich audit (kanal holati, research, raqobatchilar, reja).
- Avto oyna: kun shu kungi videolar soniga bo‘linadi, oxirgi oyna oxirgi joylashdan 30 daq oldin tugaydi. Qo‘lda oyna: egasi bergan vaqt (joylashdan keyin tugasa — oldingi kechqurun). Pauza kunlari — video yo‘q, bandlar pauzadan keyinga.
- Oyna ochiq, bugungi video tayyor bo‘lsa — agent navbatdagi bandni oldindan tayyorlaydi (bir oynada bitta video).
- Agent va nazoratchi ritmni o‘zgartirmaydi; jadval amallari agent kalitiga yopiq.
- **Sarf**: kuch birligi = seans daqiqasi × model og‘irligi; Usage % bilan kalibrlash; Pro bashorati Ko‘rib chiqishda ham ko‘rinadi.
- **Yangi vizualga o‘tish** (Boshqaruv): Zernio’da rejalangan eski vizualdagi videolar — har loyihada eng yaqini qoladi, qolgani yangi vizualda qayta; bandlar mavzusi saqlanadi (yoki loyiha bo‘yicha yangi reja).
