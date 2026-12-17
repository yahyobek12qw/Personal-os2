# Texnika — brendbuk (v2, 2026-11-26)

> **USTUN (egasi 2026-12-01, FOYDA BIRINCHI):** «Texnika qanday ishlaydi va qanday tanlash» — seriyalar «ICHIDA NIMA BOR», «10 MILLIONGA» (byudjet bilan jihozlash, real narx), «QAYSI BIRI». Har video tomoshabinga aniq, ishlatsa bo‘ladigan narsa beradi. Batafsil: `ssenariy-v3.md` §6 ⭐ va `loyihalar/talab-kartalari.md` (yuqori bo‘lim). Pastdagi eski mavzu va qoliplar shu bilan zid kelsa — shu ustun.

**Yo‘nalish (egasi, 2026-11-26):** «Videolar **uyni jihozlash va uyga ro‘zg‘or buyumlarini tanlash** bo‘yicha». Kanal — **xarid oldidan maslahatchi**: nimani olish, qaysi o‘lcham va sig‘im, qancha turadi, qaysi xususiyat pulga arziydi, qayerda pul behuda ketadi.

**Nega v2:** 1-video («14 mln — +30 km yiliga? Muzlatgich yo‘lakda») egasi uchun tushunarsiz chiqdi: oshxona rejasi geometriyasi (ish uchburchagi, metr, km/yil), muzlatgich xonadan tashqarida (yo‘lakda), qiyshiq tepadan ko‘rinish va zigzag chiziqlar. Sabab — v1 dagi «xona rejalash» yo‘nalishi va ssenariy namunasi. **v1 ning «ish uchburchagi / yurish masofasi» hikoyasi ARXIV** — qayta ishlatilmaydi.

## 1. Maqsad va bosqichlar
| Bosqich | Nima | Reklama |
|---|---|---|
| 1. Auditoriya (birinchi 2–3 oy) | Buyum tanlash: o‘lcham/sig‘im oilaga, xonaga, eshikka mosmi; narx darajalari; xarid xatolari; «X mln so‘mga jihozlash» | **YO‘Q** — brend nomi ekranda va ovozda yo‘q |
| 2. Integratsiya | Shu tanlov mezonlari bilan aniq model (hamkor do‘kon) — «Reklama» belgisi bilan | Faqat egasi kelishgan hamkor; o‘zbek tilida (qonun) |

## 2. Auditoriya
- O‘zbekiston, 23–45 yosh: yangi kvartira olgan yoki ko‘chib o‘tayotgan yosh oilalar, kelin-kuyov sepi/jihozi tayyorlayotgan oilalar, ijarachilar; jihozlash qarorini ko‘pincha ayollar qiladi.
- Ular **do‘konga borishdan oldin** izlaydigan savollar:
  - «Qaysi muzlatgichni olay — 4 kishilik oilaga necha litr?»
  - «Kir mashina necha kg bo‘lsin? Hammomga sig‘adimi?»
  - «Konditsioner xonaga necha kVt kerak? Invertor pulga arziydimi?»
  - «Televizor necha dyuym — divandan 2,5 metr bo‘lsa?»
  - «50 mln so‘mga 1 xonali kvartirani jihozlasa bo‘ladimi — nimalar kiradi?»
  - «Arzonini olsam, keyin ko‘proq to‘laymanmi (tok, ta’mir)?»
- Og‘riq: pulni noto‘g‘ri narsaga sarflash, buyum sig‘masligi yoki eshikdan kirmasligi, keraksiz funksiyaga ortiqcha to‘lash, oy sayin ko‘p tok puli, tez buzilish.
- Ohang: iliq, hurmatli «siz»; do‘stona maslahatchi (sotuvchi emas); aniq raqam; masxara yo‘q.

## 3. Kontent ustunlari
| Ustun | Ulushi | Misol |
|---|---|---|
| **Qaysi birini olish** (tanlash) | 40% | «4 kishilik oilaga muzlatgich: 250 L yetadimi?», «Kir mashina: 6 kg mi, 8 kg mi?», «No Frost pulga arziydimi?» |
| **Budjet sinovi** (to‘plam) | 25% | «1 xonali kvartira 50 mln so‘mga: nima kiradi, nima qoladi», «Oshxona texnikasi 3 darajada: 15 / 25 / 40 mln» |
| **Xarid xatosi** | 25% | «Muzlatgich eshikdan kirmadi», «Konditsioner kuchsiz — yozda o‘chmaydi», «Katta televizor kichik xonada» |
| **Arzon vs qimmat** (yillar bo‘yicha) | 10% | «Invertor konditsioner: qimmatroq, lekin oyiga necha so‘m tejaydi?» — **faqat so‘mda, energiya yorlig‘idagi kVt·soat va amaldagi tarif bilan** |

Joylash (buyum xonaning qayerida turadi) — alohida ustun emas: faqat tanlov bilan bog‘liq bo‘lsa (sig‘adimi, eshik ochiladimi, havo aylanadimi) va **faqat buyumning o‘z xonasida, real joyda**.

## 4. Vizual uslub — «Buyum vitrina 3D» (v2)
- Three.js, yorug‘ studiya foni `#E9E1D6`, yumshoq soya. **Bosh qahramon — buyumning o‘zi**: kadrning pastki ⅔ qismini egallaydi (zona 640–1330), katta va aniq.
- Asosiy sahnalar (kit: `bilim/media-kit/v4/texnika/vitrina.js`):
  1. **Vitrina** — 1–3 variant podiumlarda yonma-yon (masalan 3 muzlatgich), har birining ustida nom chipi, ostida **narx yorlig‘i**, yonida 2–3 **xususiyat chipi** (litr, kg, kVt, A++).
  2. **O‘lcham** — buyumga sm o‘lcham chiziqlari (eni × bo‘yi × chuqurligi) va **eshik/joy o‘lchami bilan solishtirish** (sig‘adi ✓ / sig‘maydi ✕).
  3. **Tanlov** — mos variant yashil ramka ✓, mos emasi xira ✕; pastdagi panelda xulosa («4 kishiga — 300 L, ~6 mln»).
  4. **Joyida** (ixtiyoriy) — tanlangan buyum **o‘z xonasida, real joyida** (muzlatgich — oshxonada, kir mashina — hammomda, konditsioner — xona devorida).
- Kamera: old-yarim yon ko‘rinish, sekin dolly/orbit (≤ 25°), kerakda buyumga yaqin plan. **Tepadan qiyshiq reja va burilib turgan xona — YO‘Q.**
- Shrift: sarlavha **Manrope 800** (siyoh `#1D2939`, urg‘u yashil `#0E9F5E` / qizil `#E0352B` / to‘q sariq `#E07C00`); yorliq va raqam — **JetBrains Mono 700**.
- Grafika: kicker «MUZLATGICH · TANLOV», bosqich chipi (SAVOL / TANLOV / NARX / XULOSA), o‘lcham chiziqlari `#F79009`, narx yorlig‘i (oq karta, yashil chiziq), xulosa paneli (pastda 1352–1432 px).
- **Matn zonasi** (uslub-v4 §0.4): sarlavha 288–620, buyum 640–1330, panel 1352–1432, pastki 480 px bo‘sh.
- **Bitta kadrda ko‘pi bilan 3 ta raqam** (masalan: litr, narx, sm). Hisob formulalari ekranda yozilmaydi («3,5 × 25 = 87 m/kun» kabi qatorlar — YO‘Q).
- YO‘Q: real/stok surat, AI rasm, brend logotipi, odam qahramon (hozircha); buyumni xonadan tashqarida, yo‘lakda, eshik oldida yoki hayotda bo‘lmaydigan joyda ko‘rsatish; zigzag «yurish yo‘li» chiziqlari.

## 5. Ssenariy (v3 — `bilim/ssenariy-v3.md` §0 dalil, §1 to‘qqiz qoida, §6 Texnika; mavzular — `bilim/loyihalar/talab-kartalari.md` T-1…)
1. **Savol-ilgak (0–2 s):** tomoshabin do‘konda beradigan savol + xavf (pul / sig‘maydi / tok puli), javobsiz. ✅ «Muzlatgichni litriga qarab olsangiz, ortiqcha 2 million to‘lashingiz mumkin.» ❌ «Oshxonaga 14 mln sarflab, yiliga 30 km yurish» (mavhum).
2. **Ko‘pchilik nima qiladi** (2–8 s) → **LEKIN** oqibat: so‘m, sm, litr, kg yoki oyiga so‘m.
3. **Kashfiyot** (8–20 s): sotuvchi aytmaydigan tanlov mezoni, manbali (ishlab chiqaruvchi qo‘llanmasi, energiya yorlig‘i, mustaqil test).
4. **SHUNING UCHUN** — tanlov sahnada: variantlar yonma-yon, mosi ✓, narx yorlig‘i.
5. **Yopish** (25–35 s): ilgak savoliga aniq javob (raqam bilan) + vaziyatga bog‘liq savol («Sizning oilangiz necha kishi?»).

**Har ssenariy uchun 3 ta test (nazoratchi ham shu bilan tekshiradi):**
- **Do‘kon testi:** videoni ko‘rgan odam do‘konga borsa **nimani boshqacha qiladi?** Bir jumlada javob bo‘lmasa — qayta.
- **Bir jumla testi:** «Bu video nima haqida?» — 10 so‘zgacha javob («4 kishilik oilaga necha litrli muzlatgich kerak»). Bo‘lmasa — qayta.
- **Realizm testi:** har buyum o‘z xonasida va hayotdagidek turadi; ko‘rsatilgan o‘lcham/narx real.

Formatlar: qaysi birini olish · budjet sinovi · xarid xatosi · arzon vs qimmat (so‘mda). Ovozda «Xato:», «Qoida:», «Narx:» yorliqlari YO‘Q (ekranda kichik chip — mumkin). Uzunligi **25–35 s** (40 s dan oshmaydi).

## 6. Ovoz
Gapiring v1 Large · **f1** (ayol), `assistant_formal`, `warm`; tezlashtirilmaydi (uslub-v4 §0.6). Raqamlar so‘z bilan yoziladi.

## 7. Huquq va halollik
- Narx — faqat manbali, sanali, «~» bilan yaxlit; «boshlang‘ich narx» ekanini ayt; manba qatori videoda ko‘rinadi.
- Tanlov mezonlari (litr/kishi, kg/oila, kVt/m², ekran/masofa) — **ishlab chiqaruvchi yoki mustaqil qo‘llanma**; «qoida» emas «qo‘llanma» deb aytiladi; diapazon bilan.
- Tok puli hisobi — energiya yorlig‘idagi kVt·soat × amaldagi tarif (gov.uz / minenergy), hisob usuli natijaga yoziladi.
- Elektr, gaz o‘rnatish, devor teshish — «mutaxassis bilan» degan izoh.
- Reklama bosqichida: o‘zbek tilida, «Reklama» belgisi, faqat egasi tasdiqlagan hamkor.
