# Raqobatchini ko'rish — kuzatiladigan akkauntlar (2026-11-28)

Asbob: `media-kit/raqobat.py` — `royxat <akkaunt_url> 6` (oxirgi videolar, ko'rish bo'yicha) → eng ko'p ko'rilgan yangi video → `kor <video_url> rq1` → `hook.jpg`, `varaq_1.jpg`, kesimlar, subtitr. Kuniga ≤ 3 video.
Har akkaunt 2026-11-28 da bulutdagi agent muhitida sinalgan. Ro'yxat boshlang'ich: nazoratchi yangi akkaunt topsa, natijada URL bilan yozadi.

Belgilar: ✅ to'liq (video ko'riladi) · ⚠️ faqat ro'yxat va `yt_kadrlar.jpg` (YouTube bulutdan video yuklashni bloklaydi) · ❌ ishlamaydi.

## O'zbek 3D akkauntlari (2026-11-30) — eng muhim namunalar
| Akkaunt | URL | Hajm | Qaysi loyihaga |
|---|---|---|---|
| Makon Quruvchi | https://www.instagram.com/makon.quruvchi/ | 219 ming, 82 post; mediana ~55 ming | Qurilish, Texnika |
| Tomchi | https://www.instagram.com/tomchi_ig/ | 117 ming, 274 post; mediana ~55 ming | Avtomobil, Multik, Texnika |
| Bir Foiz | https://www.instagram.com/birfoiz_/ | 415 ming, 247 post; mediana ~229 ming | Texnika, Multik (masal) |
| Makon Vizual | https://www.instagram.com/makon_vizual/ | ~298 ming | Texnika, Qurilish — KAMERA namunasi («Kir yuvish mashinasi qanday ishlaydi?»: har gap = bitta qism, qizil, panel yechiladi) |
| diqqatqil | https://www.instagram.com/diqqatqil/ | — | Avtomobil seriya 2 «Yo'lda nega shunday?» (beton to'siq 1,2 mln, shlagbaum 1,1 mln, samosval 903 ming) |
| Elitstroy | https://www.instagram.com/elitstroy.uz/ | ~186 ming | Qurilish seriya 2 «Uy qanday quriladi» (bosqichli 3D timelapse) |

## Xorijiy 3D akkauntlar (2026-11-30) — format namunalari
| Akkaunt | URL | Nima olamiz | Loyiha |
|---|---|---|---|
| perfectfittricks | https://www.instagram.com/perfectfittricks/ | so'zsiz hiyla 15–20 s: ✕ → ◀◀ → hiyla → ▶▶ → ✓ (2 mln / 1,7 mln) | Qurilish «Usta hiylasi» |
| 8bit_sciences | https://www.instagram.com/8bit_sciences/ | tana ichida: bosh urilishi 524 ming layk; eng umumiy tajriba yutadi | Multik (tana nishasi) |
| zackdfilms | https://www.instagram.com/zackdfilms/ | «Siz nima qilardingiz?» — tormozsiz mashina 8,7 mln, 6 733 izoh | Avtomobil seriya 1, Multik |
| seethroughworks | https://www.instagram.com/seethroughworks/ | shaffof korpus, muqovada detalga qizil doira | Texnika, Qurilish |
| zelmar_ai | https://www.instagram.com/zelmar_ai/ | ogohlantirish: aralash mavzu → obunaga aylanish ~0,17 %; collab post va «Obuna bo'ling» yakuni | hammasi |
Qayta tuzish xulosalari — `ssenariy-v3.md` §6 (seriyalar, KAMERA QOIDALARI), kartalar — `talab-kartalari.md`.
Xulosalar — `ssenariy-v3.md` (§0 hit turlari, §8 caption), dalilli mavzular — `loyihalar/talab-kartalari.md`. To'liq tahlil (kadrlar, jadvallar) — egasining claude.ai loyihasida: `loyihalar/uzbek-3d-akkauntlar-tahlil-2026-11-30.md`, `loyihalar/qurilish/makon-quruvchi-tahlil-2026-11-30.md`.
Qisqasi: yuzsiz, o'zbekcha, 3D/rasm; hit = tomoshabinda bor narsa + ichi (kesim) + aniq raqam + xavf/foyda + izohga savol; 26–110 s; caption = to'liq matn + savol + «do'stingizga yuboring»; bir xil shablonda ham ~20–30 % video < 10 ming — mavzu hal qiladi.

## Multik (Lifehack 3D)
| Akkaunt | URL | Holat |
|---|---|---|
| Zack D. Films — TikTok (rasmiy) | https://www.tiktok.com/@zackdfilms92 | ✅ |
| Zack D. Films — YouTube (29,9 mln obunachi) | https://www.youtube.com/@ZackDFilms/shorts | ⚠️ |

**1-ko'rish (2026-11-28):** «Creating A Lamp Using A Balloon» — TikTok, 26.11, 150,9 ming ko'rish, 9,7 ming layk (≈ 6,4 %), 29 s.
- **Hook:** harakat 0-kadrdan (qo'l igna bilan yelim shishasini teshadi); sarlavha kartasi yo'q; hikoyachi buyruq ohangida boshlaydi («Push the needle through a glue bottle»).
- **Subtitr:** 2–3 so'zlik oq qalin yozuv, so'zma-so'z, kadr balandligining ~73–77 % ida (pastki xavfsiz chiziq ustida).
- **Kamera:** doim harakatda, past burchak, makro va sayoz DOF; varaqda har 1–2 s da yangi plan. ffmpeg kesim hisoblagichi bu 3D kamera o'tishlarini sanamadi (1 kesim) — varaqqa qarab baholanadi.
- 13–14 s: rang-barang «abstrakt» kadr (iplar to'ri) — tekis kadrlar orasida bitta vizual zarba.
- Kadrdagi o'z «brendi» — «ZACK D. GLUE» yorlig'i (real logotip emas).
- **Bizga:** ssenariy — birinchi so'z harakat fe'li, savol emas (ishlab chiqaruvchiga). Vizual — har 1,5–2 s da yangi plan va bitta «abstrakt» zarba kadri (faqat egasiga taklif).
- O'zbekcha namuna: Tomchi «Bankomat pulni qanday sanaydi?» (7,5 mln), «Kran o'zini o'zi o'stiradi» (3,4 mln) — «qanday ishlaydi?» rentgen-kesim.

## Qurilish Global (va Qurilish O'zbek)
| Akkaunt | URL | Holat |
|---|---|---|
| **Makon Quruvchi — Instagram (219 ming, o'zbekcha, kod bilan 3D)** | https://www.instagram.com/makon.quruvchi/ | ✅ o'rnatilgan brauzer (embed sahifa) |
| Practical Engineering — YouTube (4,85 mln) | https://www.youtube.com/@PracticalEngineeringChannel/shorts | ⚠️ |
| Practical Engineering — TikTok | https://www.tiktok.com/@practicalengineering | ✅, lekin oxirgi videolar 2023-10 — faol emas |

**1-ko'rish (2026-11-28):** «Name That Infrastructure (Ep. 16)» — YouTube Shorts, 3,2 mln ko'rish (Ep. 15 — 657 ming). `yt_kadrlar.jpg` bo'yicha:
- Ekran ikkiga bo'lingan: tepada 3D chizma yoki real foto (ustun tagidagi plita, anker boltlar, quyma), pastda boshlovchi va qora fonli subtitr.
- ~25 % da: «NAME THAT INFRASTRUCTURE / PAUSE HERE TO MAKE A GUESS» — tomoshabinni to'xtatib, taxmin qildiradi.
- Seriya raqamlangan (Ep. 15, 16).
- **Bizga:** «Bu nima? To'xtatib taxmin qiling» hook va raqamlangan seriya — ssenariy taklifi (ishlab chiqaruvchiga). Ikki qavatli kadr — faqat egasiga taklif.

## Texnika
| Akkaunt | URL | Holat |
|---|---|---|
| **Bir Foiz — Instagram (415 ming)** | https://www.instagram.com/birfoiz_/ | ✅ — «Avtomatmi yoki yarim avtomatmi?» 2 mln, real narx bilan taqqoslash |
| designer_bob — TikTok | https://www.tiktok.com/@designer_bob | ✅ — **format o'zgargan** |
| 3DHome-Idea — YouTube (309 ming) | https://www.youtube.com/@3DHome-Idea/shorts | ⚠️ |

**1-ko'rish (2026-11-28):** designer_bob endi 3D xona emas, «AI-generated» belgili mahsulot reklamalarini (puflama issiq vanna, 15 s) joylagan; oxirgi videolari 12.07.2026 dagi, eng ko'p ko'rilgani — 3,2 ming (keyin yangi video yo'q). `texnika/raqobatchilar.md` §1 dagi «3D xona» namunasi sifatida eskirgan. 3DHome-Idea: eng ko'p ko'rilgan short — «3 BEDROOM MODERN HOUSE DESIGN…», 113 ming.

## Avtomobil, Ingliz tili
- **Avtomobil:** **Tomchi — «Mashina sirlari»** (https://www.instagram.com/tomchi_ig/): «Bagajingizda 200 atmosfera» 1,3 mln, «3 qoshiq suv motorni sindiradi» 924 ming, «16 skorost» 478 ming; qoida/ball mavzulari 9–100 ming.
TikTok yoki YouTube'da tekshirilgan akkaunt hali yo'q (`tuzilma-2026.md` dagilar asosan Instagram, Telegram va ilovalar). Nazoratchi keyingi «loyiha holati»da 2–3 ta akkauntni WebSearch bilan topib, `royxat` bilan tekshirib, URL bilan yozadi.
- `tiktok.com/@xushnudbek` — boshqa odam (mem videolar), ishlatilmaydi.

## Cheklovlar
- YouTube bulutdan video yuklashni bloklaydi: hook va kesim tezligi faqat TikTok'da; YouTube'da — muqova va 3 avto-kadr (~25/50/75 %).
- Instagram — WebFetch bloklangan (robots). Egasining kompyuteridagi o'rnatilgan brauzerda loginsiz profil to'ri (ko'rishlar, muqovalar) va `/reel/<id>/embed/captioned/` (video, layk, caption) ochiladi; kadrlar sahifa ichida canvas'ga olinadi. Ko'p sahifani avtomatik ketma-ket yuklash va videoni bulutga yuklab olish ruxsat etilmadi — bir martada 2–4 video. Bulutdagi agentda Instagram ochilmaydi — havolalarni egasi beradi.
- `royxat` TikTok'da obunachi sonini bermaydi.
- `kesimlar_soni` faqat keskin kesimlarni sanaydi; 3D kamera o'tishlari va parallaks sanalmaydi — xulosani varaqqa qarab chiqaring.
- Video faqat tahlil uchun: hech qayerga joylanmaydi va qayta ishlatilmaydi.
