// Loyihalarning TASDIQLANGAN vizual uslubi va ovozi (egasi qarori, 2026-11-24: «shunday chiqaversin»).
// Raqobatchilar tahlilidan keyin har loyihaga alohida, kattalar auditoriyasiga mos uslub (bolalarcha multfilm/doodle yo'q).
// To'liq tavsif: bilim/uslub-v3.md; namuna kadrlar: /uslub/v3/<papka>-{A,B,C}.jpg; namuna skriptlar: bilim/media-kit/uslub-v3/.
// Uslub — loyihaning brend tili (palitra, shrift, grafik elementlar) — har videoda O'ZGARMAYDI; har video ichida kompozitsiya,
// kamera harakati, o'tishlar va montaj texnikalari turlicha bo'ladi (takrorlanmaydi).
const SAYT = (process.env.APP_URL || "https://personal-02.vercel.app").replace(/\/+$/, "");
const KEY = "<STUDIYA_AGENT_KEY>";

export type OvozV3 = { dvigatel: "gemini" | "kokoro" | "gapiring"; ovoz: string; uslub: string; tavsif: string; rol?: string; ohang?: string };
// Gapiring v1 (o'zbekcha, CPU, CC BY 4.0) — egasi 2026-11-25 da tasdiqladi: Large modelning barcha ovoz/ohanglari, Edge erkak — yo'q
export const GAPIRING_MUALLIF = "Ovoz: Gapiring v1 (islomov) · CC BY 4.0";
// v4 — egasi 2026-11-25 da sinov videolarini ko'rib tasdiqlagan yangi standart (bilim/uslub-v4.md); bo'lsa, buyruqlarda tavsif o'rniga shu ketadi
export type UslubV3 = { nom: string; vizual: string; qisqa: string; tavsif: string; ovoz: OvozV3; v4?: string };

export const USLUB_V3: Record<string, UslubV3> = {
  avtomobil: {
    nom: "Prava savoli va foydali ma'lumot 3D",
    vizual: "Three.js 3D yo'l dunyosi + haqiqiy GLB mashinalar (kodda, bilim/media-kit/v4/avtomobil, v5/avtomobil/glb) — Blender va real media yo'q",
    qisqa: "bitta yo'l dunyosi, birinchi gapda «siz» ga savol, mashinalar javobni yurib ko'rsatadi, qizil xavf / yashil to'g'ri zona, YHQ bandi, «Prava olayotgan do'stingizga yuboring»",
    v4: `FORMAT (egasi 2026-12-17, QAT'IY — «HAYOTIY HIKOYA» formati BEKOR): faqat ikki tur — bilim/loyihalar/avtomobil/brendbuk.md boshidagi «FAQAT PRAVA SAVOLI VA FOYDALI MA'LUMOT» bloki. (1) PRAVA SAVOLI: 0–2 s mashinalar harakatda + «siz» ga dilemma savoli («Kim kutadi?», «O'tasizmi?»), A/B/C ruxsat (sanoq ixtiyoriy ≤ 3 s), mashinalar javobni yurib ko'rsatadi (qizil ✕ / yashil), kutilmagan javob, kichik manba kartasi «YHQ, NN-band». (2) FOYDALI MA'LUMOT: kundalik amaliy qoida (to'xtash belgilari va masofalar, avariya chirog'i, avariya belgisi necha metrga, chiroqlar, bola o'rindig'i, kamar) — baribir savol bilan ochiladi, real yo'l vaziyatida ko'rsatiladi, raqam metr/soniya/km/soatda. Ikkalasida: 27–36 s (eng ko'pi 40), bitta qoida, hikoya qahramoni va «agar… + orqaga o'rash» majburiy EMAS (avariya lahzasi ixtiyoriy ≤ 5 s), yakun «Prava olayotgan do'stingizga yuboring» + loop. Yangilik, jarima, BHM, ball, «PRAVA SAVOLI №» yorlig'i — ISHLATILMAYDI. Dalil: savol videolari 8–87 ming, foydali savol 6–7 ming, hikoyalar 1,4–4,1 ming, jarima/yangilik 150–1 445.
KAMERA (namuna @birfoiz_, 2026-12-13): bitta uzluksiz dunyo, 5–7 ta kadr butun videoda (har biri ≥ 3 s); asosiy kadr — «siz» mashinasi orqasidan va tepadan (≈ 6–8 m baland, 12–15 m orqada, 35–45° pastga), mashina kadrning pastki uchdan birida, yo'l ufqqa ketadi; kadr ichida juda sekin dolly; boshida va oxirida keng tepa kadr (yo'l + dala + daraxtlar); to'qnashuv — yaqinroq yon burchak 2–3 s. Tez uchish, aylanma kamera, har 2 s kesish YO'Q (eski videolarda 13 kesim / o'rtacha 2,7 s — tomoshabin ulgurmaydi). Kesish o'rniga — ovoz bilan sinxron overlay (zona, strelka, ⚠) paydo bo'ladi.
MUHIT: shahar chorrahasi kiti faqat mavzu chorraha bo'lsa; aks holda to'g'ri 2–4 tasmali trassa, chetda dala/paxta, daraxtlar, ariq, uzoqda tog'lar, real osmon (Poly Haven CC0 HDRI, ACES). Yorug' kunduz, yumshoq soya. Mashinalar faqat GLB (Nexia, Cobalt, Malibu, Onix, Trax, Spark, Damas), raqamlar o'ylab topilgan.
GRAFIKA: yo'l ustidagi zona — yarim shaffof (qizil #E53935 55 %, yashil #22C55E 55 %), yumshoq chetli, yo'lga yotqizilgan (perspektivada); ⚠ — qizil uchburchak oq belgi bilan; subtitr — pastki uchdan bir, 1 qator, so'z-so'z, oq Inter 800 qora soya, kalit so'z sariq #FFC400; manba kartasi — kichik qora pill; kanal belgisi pastda kichik. Muqova — muqova5.js (videoning birinchi kadri bilan bir xil). Yuqori 288 px va pastki 480 px qoidasi saqlanadi.
KADR SABOQLARI (nazorat 2026-12-09…12, takrorlanmasin): 1) 0-kadrdanoq harakat — mashinalar 0 s da yurib turadi, kamera sekin siljiydi; statik ochilish kadri yo'q (eski #922, #933 da 0,5–3 s qotib turgan). 2) Yakundagi ulashish chaqiruvi ostida ham sahna harakatda, statik oxir ≤ 1,5 s. 3) Matn: subtitr ≥ 64 px, manba kartasi ≥ 40 px, hech bir yozuv 6 % chetdan va pastki 480 px zonadan chiqmaydi. 4) Asosiy mashinalar kadrda to'liq (chetdan kesilmaydi). 5) Belgi/ustun yozuvni to'smaydi, raqam belgining oq maydoni markazida. 6) Kadrdan oldin har bir kadr PNG sini ko'rib chiq: kesilgan mashina, to'silgan yozuv, sariq/qora qutili «car()» qoldig'i bo'lsa — tuzat, render qilma.
NAMUNA KOD (2026-12-13, ASOSIY): bilim/media-kit/v5/avtomobil/hikoya/avto-hikoya.js + avto-hikoya.html (ornat.sh avtomobil o'zi yuklaydi: src/avto-hikoya.js, avto-hikoya.html). Yangi video = shu namunaning nusxasi: trassa dunyosi (terak qatorlari, dala, ustunlar, adirlar), fizik osmon (Sky.js) + HDRI yorug'lik (@pmndrs/assets park.exr, CC0), GLB mashinalar + stop-chiroq va soya dog'i, 7 kadrlik kuzatuvchi kamera (orqadan-tepadan, kesishda 0,3 s zoom-zarba, oq chaqnash yo'q), sekinlashuv (qaror lahzasi), «agar…» tarmog'i (avariya: uchqun, shisha, tutun, silkinish, qizil vinyetka) va orqaga o'rash (oq-qora + skan chiziq), qizil/yashil zona va ⚠, so'zma-so'z subtitr. Faqat VT, SUB, HARAKAT (tezliklar), SH, zona va CARS bloklari o'zgaradi; KADRLAR dan oldin «node render5.js avto-hikoya.html kadr tekshir» → TOQNASHUV 0 va kontakt varag'i. Eski avto-glb.js faqat qism-qism (SPEC, loadCar) uchun.
KIT: bilim/media-kit/v4/avtomobil — avto-kit.js (dunyo: chorraha, car(sedan|suv|damas, rang), bino, daraxt, chiroq — QAYTA YASALMAYDI), avto-film.js (namuna ssenariy: window.TV vaqtlari, mashinalar yo'li, variantlar, qoida kartasi). Blender ISHLATILMAYDI.
MASHINALAR (egasi 2026-12-01): faqat haqiqiy GLB modellar — Nexia 2, Cobalt, Onix, Trax, Spark, Malibu, patrul (politsiya.glb), TEZ YORDAM (tezyordam.glb) va O'T O'CHIRISH (yongin.glb) — 2026-12-17: tez yordam vaziyatida FAQAT tezyordam.glb, politsiya mashinasi bilan almashtirilmaydi; Kenney low-poly — o'rta/uzoq plan, ko'k chiroq miltillashi kodda; \`bash ornat.sh avtomobil\` ularni v4/models/ ga o'zi yuklaydi (qo'lda yuklash shart emas). Namuna: bilim/media-kit/v5/avtomobil/glb/avto-glb.js + avto-glb.html (SPEC: uzunlik, yo'nalish, kuzov rangi, brend yamog'i; to'g'ri 2 tasmali ko'cha, 1.11-chiziq misoli). avto-kit.js dagi car() qutilari ISHLATILMAYDI. Ro'yxat va litsenziya: bilim/media-kit/avto-modellar/README.md. Caption oxiriga: «3D modellar: uzb_rx7, ItsDiyor — Sketchfab, CC BY 4.0».
HARAKAT TEKSHIRUVI (egasi 2026-12-01: «mashinalar bir-birining ustiga chiqib ketyapti»): mashinalar hech bir kadrda bir-biriga kirmaydi. Namunadagi harakat(t) + toqnashuv() tuzilmasini saqla; KADRLAR va VIDEO dan oldin \`node render5.js <sahifa>.html kadr tekshir\` → «TOQNASHUV 0» bo'lishi SHART (bo'lmasa yo'l/vaqtni tuzat, render qilma). Bir yo'ldagi (halqa ham) mashinalar orasida ≥ 1,5 mashina uzunligi. Nazoratchi: ikki mashina kesishgan kadr — rad.`,
    tavsif: `ASOS: Blender (bpy 4.5, Cycles CPU) 3D yo'l sahnasi — chorraha/yo'l, mashinalar (oq, qizil, ko'k), piyodalar o'tish joyi, binolar, daraxtlar; Nishita osmon + quyosh, AgX. Namuna: bilim/media-kit/uslub-v3/avtomobil/sahna.py (o'rnatish: uv venv --python 3.11 /tmp/bv && uv pip install --python /tmp/bv/bin/python bpy==4.5.3 ; /tmp/bv/bin/python sahna.py A kadr.png 1080 40 — taxminan 4 daq/kadr, 2 yadroda). Har videoga 4–6 ta render (har xil kamera: yuqoridan, past burchak, haydovchi ko'zi; mashinalar holati) — kadr ichida harakat 2D bilan (zoom, parallaks, strelka chizilishi, nishon paydo bo'lishi). Sahna mavzuga moslanadi (svetofor, kamera, tirbandlik, parkovka…). Kerak bo'lsa real surat qo'shimcha (logotip va raqam yopiq).
GRAFIKA: sarlavha — Oswald 700, BOSH HARF, 1-qator oq, 2-qator sariq #FFC400; matn — Inter; yorliq pill — IBM Plex Mono Bold, sariq fon, qora matn («YO‘L TAHLILI · NN», «TAHLIL», «JAVOB»). Mashina nishonlari — oq doira, rangli halqa, pastga uchli; navbat ranglari: yashil #22C55E (1-o'tadi), to'q sariq #FF9F0A (2), qizil #EF4444 (3). Qorong'i shisha kartalar (rgba(10,12,16,.85), chapda rangli chiziq). YHQ/MJtK kartasi: mono sariq sarlavha + oq matn. Chip'lar (holat: «TENG YO‘LLAR», «BELGI YO‘Q»).
KADRLAR: hook — savol + raqamlangan mashinalar; tahlil — rangli harakat lentalari va izoh kartalari; javob — navbat (2 → 1 → 3) + qoida kartasi.
YO'Q: multfilm odamcha, qo'lda chizilgan doodle, emoji, bolalarcha rang.`,
    ovoz: { dvigatel: "gemini", ovoz: "Fenrir", uslub: "O'zbek tilida (Northern Uzbek), do'stiga yo'l qoidasini tushuntirayotgan iliq, ishonchli erkak ovozi; xavf lahzasida sekin va past ovozda, yakunda samimiy; savol va to'g'ri javobni urg'u bilan, savoldan keyin pauza", tavsif: "Gemini TTS · Fenrir (erkak, energik)" },
  },
  multik: {
    // Egasi qarori 2026-11-24 23:13: «Case File» (tarix) o'rniga — layfxak / kundalik narsalar qanday ishlaydi, 3D tushuntiruvchi uslub.
    nom: "Lifehack 3D",
    v4: `FORMAT — «sinov va oqibat»: obyekt + savol → «agar bu bo'lmasa nima bo'ladi» sinovi → oqibat → qanday ishlaydi → amaliy maslahat. 10–20 s (keyin 30–45 s gacha). Fakt — 2 mustaqil manba.
v3 (2026-11-30, ishlab chiqarish qayta boshlanganda): «Nega shunday? / Qanday ishlaydi?» — shahar va uydagi narsaning ichi kesimda, 25–40 s (ssenariy-v3 §6 Multik); mavzu — talab-kartalari.md (M-1…), faqat hook sinovidan keyin; raqobatchilar qilgan obyektlar (bankomat, minora kran, ko'cha krani, lift) takrorlanmaydi.
KAMERA v5 NAMUNA (2026-11-30): bilim/media-kit/v5/multik/mk.js — «TANA SIRLARI» (qahramon makro → kesim bo'lagi, qism qizil, clippingPlanes) — tana nishasida shundan boshlanadi.
KIT: bilim/media-kit/v4/multik — film.js (namuna «qulf teshigi», B variant «iliq x-ray»): haqiqiy kesim (three-bvh-csg), AO (n8ao), HDRI, postprocessing; overlayFilm.js; vo/vaqt.js. Eski multik-3d kiti — faqat ma'lumot uchun.
KAMERA: bitta 3D dunyo, uzluksiz yo'l, kesish yo'q; 0 s da obyekt makro → kesim-reveal → oqim bo'ylab → yakun.
TIL (egasi qarori 2026-11-28): O'ZBEKCHA — ovoz, ekrandagi matn, sarlavha, caption; inglizcha matn ishlatilmaydi. Yorliqlar: «LAYFXAK 3D · SINOV», «01 · TESHIK», «AGAR TESHIK BO'LMASA…». Mavzu — O'zbekistonda har kuni uchraydigan narsalar (qulf, choynak, gaz plita, deraza, tarnov, avtobus…).
YO'Q: real media/stok, AI rasm, multfilm odamcha, brend logotiplari.`,
    vizual: "3D tushuntiruvchi animatsiya (Three.js, kodda yasalgan modellar) — real media va AI kadr yo'q",
    qisqa: "bitta 3D dunyo, kesishsiz kamera, kesim-reveal (obyekt ichi), oqim strelkalari, HUD, obyektga bog'langan yorliqlar, karaoke subtitr",
    tavsif: `MAVZU: layfxaklar, kundalik narsalar qanday ishlaydi, odamlarga foydali bilim (O'ZBEKCHA, o'zbek auditoriyasi — egasi 2026-11-28) — tarixiy hikoya EMAS (mavzular-banki.md arxivda; yangi g'oyalar — loyihalar/multik/mavzular-3d.md va research). Fakt — 2 mustaqil manba; hamma turida bir xil bo'lmasa «on many …».
ASOS: Three.js (bilim/media-kit/multik-3d/ — README.md ni TO'LIQ o'qi; namuna sahna scene3d.html «qulf tagidagi teshik»): har video — BITTA 3D DUNYO (masalan yomg'irdagi eshik va ilgakdagi qulf), obyekt oddiy geometriyadan kodda yasaladi (RoundedBox, Cylinder, Torus, Shape, Instanced zarralar), PBR metall/yog'och, RoomEnvironment, SpotLight soyasi, ACES, bloom 0.22, fov 36; render — puppeteer + Chrome SwiftShader (render.js), ~1,2 s/kadr.
KAMERA VA O'TISHLAR: KESISH YO'Q — butun video uzluksiz kamera (Hermite yo'li): 0 s da obyekt makro (hook) → orqaga tortilib butun obyekt → kran/push-in → kesim-reveal (old yarmi siljib ketadi, ichi ko'rinadi) → oqim bo'ylab yurish → yakunda birinchi kadrga qaytish (loop). Kamera hech qachon to'xtamaydi.
GRAFIKA (overlay.js/.css — o'zgartirmasdan): bob yorlig'i «01 · THE HOLE» (JetBrains Mono 700, oltin #F2C14E); sarlavha Fraunces 900 oq + kursiv urg'u (oltin #F2C14E / qizil #FF5A4E / ko'k #7CC8FF); gipotetik chip «IF IT HAD NO …» (qizil #D8342B); HUD (termometr va h.k.); obyektga bog'langan Mono pill yorliqlar; karaoke subtitr Inter 800 (faol so'z oltin). XAVFSIZ ZONA: yuqori 288 px va pastki 480 px da matn YO'Q (bob/chip/HUD y=300, sarlavha y=345, subtitr y=1250); yorliq kadrdan chiqmasin va subtitrga tegmasin.
SSENARIY: 0 s obyekt + savol → paradoks («It's not a keyhole») → gipotetik muammo → yechim (qanday ishlaydi) → bonus amaliy maslahat → loop + izoh savoli. Har gap = bitta vizual hodisa. 15–20 s ≈ 35–45 so'z, temp ≤ 3,2 so'z/s; keyinroq 30–45 s gacha.
TOVUSH: Mixkit musiqa (lofi) −21 dB + sidechain, ambient (yomg'ir va h.k.), har hodisaga SFX (BigSoundBank CC0, Mixkit) — mix.py; −14 LUFS.
YO'Q: real media/stok, AI rasm, multfilm odamcha, doodle, «Case File» arxiv uslubi, brend logotiplari.`,
    ovoz: { dvigatel: "gapiring", ovoz: "m1", rol: "assistant", ohang: "warm", uslub: "jonli, qiziquvchan hikoyachi erkak; sirni ochayotgandek, shoshilmasdan", tavsif: "Gapiring Large · m1 (erkak, jonli; egasi 2026-11-28: multik o'zbekchaga o'tdi)" },
  },
  "ingliz-tili": {
    // Egasi qarori 2026-11-28: real foto «auditoriyani qiziqtira olmadi» — 3D sahna + 3D qahramonlar (Multik/Avtomobil kabi kodda).
    nom: "Dialog 3D",
    vizual: "Three.js 3D sahna (kafe va h.k.) + Kenney Mini Characters 3D qahramonlar (CC0) — real/stok foto YO'Q",
    qisqa: "3D sahna, ikki qahramon (sotuvchi/haydovchi/xodim ↔ siz), shot-reverse shot kamera, pufakchalar boshni yopmaydi, «Bunday demang / Bunday deng», qolip kartasi",
    v4: `FORMAT: vaziyat → dialog (pufakchalar) → «Bunday demang / Bunday deng» → qolip (pattern) kartasi. 20–40 s.
KIT: bilim/media-kit/v4/ingliz-tili — kafe3d.js (3D kafe: peshtaxta, kofe mashinasi, menyu, deraza, lampalar; qahramonlar ROL, kamera KAM — yangi videoda shu ikkisi va kerak bo'lsa sahna buyumlari), kafe3d.html, core.js (matn qatlami: T vaqtlari, pufakchalar, sarlavhalar, karta — o'zgarmas tuzilma, matnlar yangilanadi), style.css (v5: Fredoka). ornat.sh ingliz-tili → E=kafe3d; render: PAGE=kafe3d.html node rendere.js.
QAHRAMONLAR: assets/kenney/character-{female,male}-{a..f}.glb (CC0; male-c — politsiya formasida, faqat mos vaziyatda). Animatsiyalar: idle, walk, sit, drive, interact-right/left, emote-yes, emote-no, pick-up, holding-right … (32 ta). Gapirayotganda — interact/emote; xato ibora paytida tinglovchi — emote-no; to'g'risida — emote-yes.
KAMERA: shot-reverse shot — gapirayotgan qahramon yuzi ko'rinadi (ikkinchisining yelkasi oldinda); boshqa qahramonga o'tishda KESISH (kamera sahna ichidan uchib o'tmaydi); yakunda umumiy plan.
KAMERA ANDOZASI (PR #37, egasi ko'rgan): yangi xona (aeroport, IELTS, do'kon…) ham kafe3d.js qiymatlaridan boshlanadi — FOV 38; stol/peshtaxta ≤ 0,8 m (chibi qahramon tanasi ko'rinsin); kamera gapiruvchidan ~4,5 m, nishon bosh markazidan ~0,3 m pastda → bosh kadr balandligining ~40% ida, butun yuz kadrda; old plandagi ikkinchi qahramon kadrning ≤ 20%; har plan ortida devor/fon (qora bo'shliq yo'q); qahramonsiz (faqat stol/buyum) kadr ≤ 1 s.
YANGI SAHNA (taksi, aeroport, mehmonxona, do'kon, ofis): shu kitga oddiy geometriyadan quriladi (kafe namunasi kabi) va saqlanadi; ko'cha/taksi uchun Avtomobil kitidagi shahar (avto-kit.js) ishlatilishi mumkin.
SUR'AT (egasi 2026-11-28: «juda tezlashib ketyapti»): o'zbekcha tushuntirish ≤ 2,4 so'z/s; savol berilgandan keyin 1,2–1,5 s PAUZA (tomoshabin o'ylasin, ekranda savol turadi); har inglizcha ibora 2 marta — avval sekin va aniq (Gemini uslubida «slowly, clearly, word by word»), 0,8 s pauza, keyin tabiiy tezlikda; iboralar orasida 1 s. Bitta videoda 2 ta asosiy ibora (3-si faqat 45 s ga sig'sa) — oddiy, kundalik. Video uzunligi 30–45 s; 45 s dan oshsa — sur'atni emas, ibora va gap sonini kamaytir (2026-11-28 tungi videolar 54 s ga cho'zildi).
MUQOVA: muqova5.js --loyiha ingliz-tili --sahifa en2/kafe3d.html --t <yuz aniq kadr> --sarlavha "*«ibora»*|_«ma'nosi»_".`,
    tavsif: `ASOS: real kinematik kadr/video (kafe, ofis, aeroport, ko'cha — Unsplash, Pixabay, Pexels), teal-orange grading, vinyetka, yengil don; odamlar yopiq kiyimda, logotip yo'q.
GRAFIKA: tepada tag pill — IBM Plex Mono Bold, qorong'i fon, yalpiz #3DDC97 chegara («XATO IBORA №NN», «TO‘G‘RISI»); savol/izoh — Inter Bold 62–70 oq + Inter 46–50 kulrang #BEC4CC; film subtitri — qora shaffof quti, Inter Bold 78–84; xato so'z — qizil #FF4D4D chizib tashlash + qizil «XATO» pill; to'g'ri ibora — Inter Display Bold 140–170 px, ostida yalpiz tagchiziq, yalpiz ✓ (vektor doira); IPA — DejaVu Sans (IPA belgilari uchun); o'zbekcha tarjima — Inter Bold yalpiz. Yakun: xiralashtirilgan fon + 3 qatorli karta (yalpiz ✓, inglizcha + o'zbekcha, daraja nishoni A2/B1/B2 sariq #FFC83D) + chizib tashlangan xato varianti.
HARAKAT: real video sekinlashishi/muzlashi (xato paytida), so'zma-so'z subtitr, chizib tashlash animatsiyasi, push-in yuzga, match cut.
YO'Q: multfilm maxluq, odamcha, doodle, bolalar uslubi.`,
    ovoz: { dvigatel: "gemini", ovoz: "Leda", uslub: "Do'stona, aniq o'qituvchi ayol; o'zbekcha tushuntirish iliq, SHOSHILMASDAN, savoldan keyin pauza; inglizcha iboralar avval sekin va bo'g'inlab aniq, keyin tabiiy tezlikda; aniq ingliz talaffuzi", tavsif: "Gemini TTS · Leda (ayol, o'qituvchi)" },
  },
  "qurilish-global": {
    nom: "Diorama 3D",
    vizual: "Three.js 3D orol-diorama (kodda, bilim/media-kit/v4/qurilish) — real/stok surat YO'Q",
    qisqa: "butun uy 3D dioramada, uzluksiz kamera (makro, tepadan, kesim, yer osti), old yarim eshikdek ochiladi, sahnadagi raqam va o'lcham chiziqlari, yomg'ir → quyosh",
    v4: `FORMAT (35–50 s, ssenariy-v3 §6 Qurilish, 2026-11-30): ilgak (nuqson makro + raqam; 2-gap — yo'qotish) → raqam/hisob (obyekt yonida, hisoblagich bo'lib o'sishi mumkin) → mexanizm KESIMDA (yer qatlami, devor ichi, quvur oqimi) → oqibat so'mda → ~60 % da «yana bir muhim narsa» → «O'zingiznikini tekshiring» (belgi) → 2 qadamli yechim → natija raqamda + savol («Sizning uyingizda ham shundaymi?»); oxirgi kadr boshiga ulanadi. Bitta muammo → bitta yechim; har gap = bitta vizual hodisa. Bosqich belgisi: MUAMMO / BELGI / YECHIM. 2-tur — «Uy tizimi ichida» (kotyol, mo'ri, yerto'la, issiq pol): qanday ishlaydi va qayerda pul ketadi. Mavzu — bilim/loyihalar/talab-kartalari.md (Q-1…). Burchak — «xato → qancha pul ketadi» (Makon Quruvchi'ning «bepul qurilish loyihasi» burchagi takrorlanmaydi). SERIYALAR (2026-11-30 kech): «UY TEKSHIRUVI · №» (asosiy) va «UY QANDAY QURILADI · №» (Elitstroy qolipi: bo'sh yer → reja chiziqlari → poydevor → devor → kamar/plita → tom; har bosqichda katta sarlavha + eng qimmat xato + raqam, 40–55 s; karta Q-6); arzon sinov — «USTA HIYLASI» (so'zsiz, 15–20 s, bitta qator sarlavha; karta Q-H). KAMERA — ssenariy-v3 §6 «KAMERA QOIDALARI» (har gap — bitta qism, qism qizil).
KAMERA v5 NAMUNA (2026-11-30): «USTA HIYLASI» so'zsiz — bilim/media-kit/v5/qurilish/qh.js; «UY TEKSHIRUVI» kadrlari ssenariy-v3 §6 kamera qoidalari bilan (har gap — bitta qism, qizil).
KIT: bilim/media-kit/v4/qurilish/qg2.js (namuna: «Downspout», 34 s) — uy, uy ichi, yerto'la, poydevor, tuproq qatlamlari, hovli, kesib ochish (pivot), ob-havo, yorug'lik, kompozer QAYTA YASALMAYDI. Yangi mavzuda faqat: S (gap vaqtlari), K (kamera kalitlari), HL (sarlavhalar), labs (yorliqlar) va «animatsiya obyektlari» bo'limi (mavzu hodisalari: suv, nam, yoriq, quvur…).
KAMERA: bitta uzluksiz yo'l, kesish yo'q; bir tomonda 3 s dan ortiq turmaydi: makro → tepaga → tepadan → sho'ng'ish → uy ochiladi → yer osti → detal makro → yechim → yon kesim → umumiy.
GRAFIKA (v5, egasi 2026-11-28): sarlavha DM Serif Display (krem #F4EFE6), urg'u — kursiv to'q sariq (<b>); yorliq — chiziqchali mono «UY TEKSHIRUVI · NN». Muqova — muqova5.js.
REAL/STOK SURAT ISHLATILMAYDI: mavzuga mos kelmaydigan surat 25.11 dagi ketma-ket qaytarishlarning asosiy sababi edi.
TIL VA BOZOR (egasi qarori 2026-11-28): O'ZBEKCHA, O'zbekiston uylari — ovoz, ekrandagi matn, sarlavha, caption o'zbekcha; o'lchov metrik (m, sm, °C, so'm). Bosqich belgisi: MUAMMO / BELGI / YECHIM; yorliq «UY TEKSHIRUVI · NN». Mavzu: g'isht/blok uy, otmostka, tarnov, namlik va mog'or, kondensat, qishki isitish va gaz, suv quvurlari, tom.
NORMA: faqat O'zbekiston (QMQ/ShNK) va faqat matni o'qilgan bo'lsa; aks holda raqam normaga bog'lanmaydi, «ustaga maslahat qiling» deyiladi. IRC/AQSh normalari ISHLATILMAYDI.`,
    tavsif: `ASOS: real uy surati/videosi (nuqson ko'rinadi: tarnov, poydevor, yoriq, nam) → «rentgen»: kadrning pastki qismi skaner chizig'i (cyan nur) bilan texnik KESIM panelga o'tadi — navy #091A2C fon, cyan #7FD3FF to'r va chiziqlar, devor/poydevor/tovon/grunt kesimi, diagonal shtrix, punktir oqim strelkalari; to'q sariq #FF7A1A — faqat muammo halqasi va o'lcham chiziqlari.
GRAFIKA: sarlavha — Archivo Black, BOSH HARF, oq + to'q sariq qator; tag pill — to'q sariq fon, navy IBM Plex Mono Bold («UY TEKSHIRUVI · NN», «KESIM · YER OSTI», «YECHIM»); yorliqlar — IBM Plex Mono; normalar faqat O'zbekiston (QMQ/ShNK, matni o'qilgan bo'lsa), aks holda «ustaga maslahat qiling». Yakun kadri: to'liq kesim + 2 raqam (o'lcham chiziqlari) + kichik real foto inset.
HARAKAT: skaner chizig'i suratni kesimga aylantiradi, chiziqlar chizilib chiqadi, oqim strelkalari harakatlanadi, yaqinlashish nuqsonga.
YO'Q: multfilm, doodle, masxara (fail) uslubi.`,
    ovoz: { dvigatel: "gapiring", ovoz: "m1", rol: "assistant_formal", ohang: "calm", uslub: "ishonchli usta-ekspert erkak ovozi; xotirjam, «siz» ohangida", tavsif: "Gapiring Large · m1 (erkak, xotirjam; egasi 2026-11-28: Qurilish o'zbekchaga o'tdi)" },
  },
  "qurilish-uz": {
    nom: "Diorama 3D (o'zbekcha)",
    vizual: "Qurilish Global bilan BITTA 3D sahna (bilim/media-kit/v4/qurilish) — faqat til o'zgaradi",
    qisqa: "Qurilish Global dioramasi va kamera yo'li o'zgarishsiz; o'zbekcha ovoz va matn, metrik o'lchov",
    v4: `BITTA SAHNA, IKKI TIL (egasi 2026-11-25): Qurilish Global videosining sahnasi va kamera yo'li O'ZGARMAYDI — yangi 3D yasalmaydi, ssenariy qayta o'ylanmaydi (token tejash).
O'ZGARADI: (1) ovoz — o'zbekcha; (2) ekrandagi matn (HL, labs) — o'zbekcha; (3) o'lchov — metrik (5 ft → 1,5 m; 6 in / 10 ft → 3 m ga 15 sm); (4) norma — faqat O'zbekiston (ShNK/QMQ), matni o'qilmagan bo'lsa raqam normaga bog'lanmaydi.
TEXNIK: qg2.js da S (o'zbekcha gap vaqtlari), HL va labs almashtiriladi, K kalitlari vaqti yangi S ga suriladi; kadrlar qayta render qilinadi (~8 daqiqa, mashina vaqti).
MAVZU: ikkala bozorga mos bo'lsa (tarnov, otmostka, namlik, kondensat); faqat AQSH uyiga xos mavzu o'zbek versiyasiga chiqmaydi.`,
    tavsif: `ASOS: real nuqson surati/videosi (g'isht devor, nam va tuz dog'i, yoriq, tarnov suvi, otmostka) — iliq grading. Raqamli pinlar: g'isht #C8553D doira, qum #F2E3C6 raqam va hoshiya, ingichka qum chiziq, qorong‘i #241914 yorliq quti. «Lupa»: dumaloq yaqin kadr, o'lchov chiziqchali halqa (qum + g'isht), «× 4». Qog'oz dalolatnoma (krem qog'oz #F6EEDE, tepada g'isht chiziq, «DALOLATNOMA · NN», Muammo / Sabab / Xavf). Xulosa: iliq texnik chizma (krem qog'oz, g'isht rangli to'r, lyoss grunt shtrixi, otmostka, tarnov uzaytirgichi) + raqamli yorliqlar + doira muhr «XULOSA · UY EKSPERTIZASI» (g'isht rang, eskirgan).
GRAFIKA: sarlavha — DM Serif Display, qum + oltin #E9C46A ikkinchi qator; matn — Inter; tag — IBM Plex Mono Bold, g'isht fon, qum matn («UY EKSPERTIZASI · NN», «YAQINDAN», «XULOSA»). Normalar — faqat O'zbekiston (QMQ/ShNK); matni o'qilmagan normadan raqam aytilmaydi.
GLOBAL'DAN FARQ: iliq rang, serif shrift, o'zbek tili, hujjat/muhr tili.
YO'Q: multfilm tomchi/odamcha, doodle.`,
    ovoz: { dvigatel: "gapiring", ovoz: "m1", rol: "assistant_formal", ohang: "calm", uslub: "ishonchli usta-ekspert erkak ovozi; xotirjam, hurmatli «siz» ohangida", tavsif: "Gapiring Large · m1 (erkak, rasmiy, xotirjam; egasi 2026-11-25)" },
  },
  texnika: {
    // Egasi qarori 2026-11-26: 5-loyiha. Kechqurun (1-video tushunarsiz chiqqach): yo'nalish — uy jihozlari va ro'zg'or buyumlarini TANLASH.
    // v1 «Xona maket 3D» (ish uchburchagi, yurish masofasi, muzlatgich yo'lakda) — ARXIV.
    nom: "Buyum vitrina 3D",
    vizual: "Three.js 3D buyum vitrinasi (kodda, bilim/media-kit/v4/texnika/vitrina.js) — real/stok surat YO'Q",
    qisqa: "yorug' studiya, buyum katta planda; 1–3 variant podiumda yonma-yon, sm o'lcham chiziqlari, xususiyat chiplari (litr/kg/kVt), narx yorliqlari, mos variant ✓",
    v4: `MAVZU (egasi 2026-11-26): uy jihozlari va ro'zg'or buyumlarini TANLASH — tomoshabin do'konga borishdan oldin beradigan savol: qaysi birini olish, necha litr/kg/kVt/dyuym kerak, sig'adimi (eshik, joy), qancha turadi, arzonini olsa keyin ko'proq to'laydimi. Bitta video — bitta buyum yoki bitta to'plam. Mavzular banki: bilim/loyihalar/texnika/bozor-2026-11.md §7.
FORMAT (ssenariy-v3 §6 Texnika, 2026-11-30 — dalil: Bir Foiz «Avtomatmi yoki yarim avtomatmi?» 2 mln, «Tiqib to'ldirsangiz» 1,4 mln; Tomchi «Boyler tomsa» 996 ming). Mavzu — bilim/loyihalar/talab-kartalari.md (T-1…) dan. Ikki tur:
(1) QAYSI BIRI (40–60 s): do'kon/uy savoli + xavf → 2 variant yonma-yon, korpus SHAFFOF — ichi ko'rinadi (baraban, bak, TEN, kompressor) → bo'lim yorliqlari NARX · TOK · SUV · MEHNAT (mavzuga mos 3–4 ta; har bo'lim 6–10 s, yutgan variantga ✓) → ~60 % da «yana bir muhim narsa» (shart: suv bosimi, eshik eni, oila soni) → xulosa + «Siz qaysi turini ishlatasiz?».
(2) NOTO'G'RI ISHLATSANGIZ (30–45 s): buyum + odatiy xato → ichida nima bo'ladi (kesim, oqim strelkasi) → zarar so'mda yoki xavf → to'g'risi (1–2 harakat) → vaziyatga bog'liq savol.
Ikkalasida: oxirgi kadr boshiga ulanadi; ovozda «Xato:», «Qoida:» deyilmaydi; caption — ssenariy-v3 §8.
TAQIQ: mavhum hosila hisob (yiliga km yurish, qadam, umr bo'yi soat), ekranda formula, buyum o'z xonasidan tashqarida (muzlatgich yo'lakda), qiyshiq tepadan reja + zigzag yo'l chiziqlari, oshxona «ish uchburchagi» hikoyasi. Bir kadrda ≤ 3 raqam.
KAMERA v5 NAMUNA (2026-11-30, egasi tasdiqladi): bilim/media-kit/v5/texnika/t1v5.js — SAHNA[].kamera {q: qism, plan: y|o|u}, qizil, dt; yangi «QAYSI BIRI?» / «NOTO'G'RI ISHLATSANGIZ» videolari shundan.
KIT: bilim/media-kit/v4/texnika/vitrina.js — ASOSIY namuna (studiya, podiumlar, buyumlar: muzlatgich, kir mashina, konditsioner, televizor, plita; o'lcham chiziqlari, chiplar, narx, ✓/✕, xulosa paneli). Yangi videoda faqat: MAHSULOT (variantlar: tur, o'lcham sm, chiplar, narx, holat), K (kamera), HL (sarlavhalar), VT (ovoz vaqtlari). Yangi buyum turi kerak bo'lsa (divan, karavot, changyutgich, suv isitgich) — oddiy geometriyadan shu faylga qo'shiladi va saqlanadi. SHAFFOF KORPUS (v3 9-qoida): korpus materiali transparent, opacity 0.2–0.3, depthWrite false; ichki qismlar (baraban — Cylinder, bak — Capsule, TEN — Torus/Tube, suv — ko'k yarim shaffof hajm) oddiy geometriyadan, yorliq ichki qismga bog'lanadi. texnika.js — faqat oshxona xonasi kodi («joyida» sahnasi uchun; buyum real joyda).
KAMERA (ssenariy-v3 §6 «KAMERA QOIDALARI», 2026-11-30 — Makon Vizual «kir mashina ichida» qolipi): 0–1 s makro (buyum ≥ 70 % ekran); HAR GAP — BITTA QISM: kamera o'sha qismga yaqinlashadi (qism kadrning 50–80 % i), qism qizil emissive bilan ajratiladi, qolgani xira; ~60 % yaqin / 30 % o'rta / 10 % umumiy plan; ikki buyumni uzoqdan bitta kadrda uzoq ushlab turma (T-1 sinovida buyumlar kichik chiqdi); kamera doim harakatda — sekin orbit yoki itarib kirish, har 2–3 gapda past yoki tepadan burchak; ochish — panel uchib chiqadi yoki korpus shaffof; oxirida yakuniy kadr (seriya + sarlavha + 1 raqam). zona.js aralash() bilan silliq; kadrlaHisob nishoni — gapirilayotgan qismning qutisi (butun vitrina emas).
MATN ZONASI (zona.js): sarlavha 288–620; buyum 640–1330; xulosa paneli 1352–1432; pastki 480 px bo'sh. Yorug' mavzu; sarlavha Inter Tight 900 + urg'u DM Serif kursiv (<b class="r|g|y">) — v5, egasi 2026-11-28; yorliq JetBrains Mono chiziqcha bilan; muqova — muqova5.js (buyum --zoom bilan katta); ranglar: siyoh #1D2939, narx/✓ #12B76A, ✕ #F04438, o'lcham #F79009.
NARX VA QO'LLANMA: faqat manbali (texnomart.uz, glotr.uz, olx.uz; sana bilan) — ekranda «~» bilan yaxlit, manba qatori oxirida. Brend nomi ekranda YO'Q (reklama bosqichigacha). Tanlov mezoni — ishlab chiqaruvchi/mustaqil qo'llanma, «qo'llanma» deb, diapazon bilan.`,
    tavsif: `MAVZU: uy jihozlari va ro'zg'or buyumlarini tanlash — qaysi birini olish, o'lcham/sig'im oilaga va xonaga mosmi, narx darajalari, xarid xatolari, «X mln so'mga jihozlash» (O'zbekiston bozori, so'mda). Keyin (auditoriya yig'ilgach) — hamkor do'kon modellari bilan reklama integratsiyasi.`,
    ovoz: { dvigatel: "gapiring", ovoz: "f1", rol: "assistant_formal", ohang: "warm", uslub: "iliq, ishonchli ayol ovozi; sekin, aniq raqamlar; «siz» ohangida", tavsif: "Gapiring Large · f1 (ayol, iliq) — 2026-11-26 namuna" },
  },
  mono: {
    // Egasi qarori 2026-12-13: yangi asosiy loyiha «Mono hikoyalar» (Avtomobil 3 kunda 1 ga sekinlatildi). SINOV: birinchi 3 video joylanmaydi.
    nom: "Mono chiziq",
    vizual: "2D chiziqli oq-qora sahna (SVG, kodda — bilim/media-kit/mono/mono-kit.js) — 3D, foto, stok va AI rasm YO'Q",
    qisqa: "qog'oz fon, qora siyoh chiziqli odamchalar, yagona qizil urg'u (metafora: devor, yurak, soat), chiziq qo'lda chizilayotgandek, sekin zoom, katta yozuv",
    v4: `FORMAT (bilim/loyihalar/mono/brendbuk.md §3): hayotiy hikoya 35–50 s — hook (natija yoki keskin gap, 0–2 s) → vaziyat → kuchayish (metafora o'sadi) → burilish (bitta kichik harakat) → bir qatorli saboq (qizil urg'u) → izohga savol + loop (oxirgi kadr = birinchi). Mavzu — brendbuk §7 mavzular banki; raqobatchilarning gapi va hikoyasi ko'chirilmaydi.
KIT: bilim/media-kit/mono/mono-kit.js (MONO.odam/divan/stol/eshik/telefon/devor/pufak/yurak/yozuv/subtitr, sahnalar()) + namuna.html (6 sahna «Janjaldan keyingi sukut») — yangi video shu namunadan nusxalanadi; README: bilim/media-kit/mono/README.md. Render: bilim/media-kit/v5/render5.js (window.READY / window.setT shartnomasi bir xil). Three.js, Blender, ornat.sh avtomobil kerak EMAS.
USLUB: fon #F3EFE6, siyoh #141414 (chiziq 7 px), YAGONA urg'u qizil #D7263D — boshqa rang yo'q. Qahramon — chiziqli odamcha (ifoda: xotirjam/xafa/jahl/kulgu/hayron/charchoq; ayol — soch/ro'mol); real yuz va foto yo'q. Har sahnada bitta qizil metafora. Har sahna 3–7 s, toza kesish, kamera sekin zoom/siljish, har sahnada kamida bitta shakl «yoz» bilan chiziladi.
MATN: yozuv Inter 900 72 px, 1–2 qator, <b> — qizil; yorliq «MONO HIKOYALAR · NN» (mono shrift, xira); subtitr — pastki xavfsiz zonadan yuqori, 2–4 so'z. Yuqori 288 px va pastki 480 px bo'sh.
TAQIQ (brendbuk §6): real shaxs/voqea, diniy hukm va iqtibos, siyosat, bir jinsni ayblash, zo'ravonlik va ajrashishga undash, reklama/havola.`,
    tavsif: "Hayotiy hikoya (oila, sovchilik, ota-ona, do'stlik, pul) — oq-qora chiziqli odamchalar, yagona qizil urg'u, hikoyachi ovozi.",
    ovoz: { dvigatel: "gemini", ovoz: "Algieba", uslub: "O'zbek tilida (Northern Uzbek), sokin va iliq erkak hikoyachi; voqeani do'stiga aytayotgandek, shoshilmasdan; saboq gapida sekinroq va past ovozda, savoldan keyin pauza", tavsif: "Gemini TTS · Algieba (erkak, sokin, iliq)" },
  },
  kino: {
    nom: "Kadr siri",
    vizual: "asl film kadri (huquq.md bo'yicha) + texnik sxema",
    qisqa: "asl film kadri + muzlatish + ingichka amber texnik chiziqlar; yakunda toza muhandislik sxemasi",
    tavsif: `ASOS: asl film kadri (loyihalar/kino/huquq.md: jamoat mulki yoki ≤5–8 s parcha, jami ≤30 %, ustida sharh), kino grading, plyonka doni, vinyetka, yengil flicker. Muzlatish (oq chaqnash) + push-in (1.5–1.8×); ingichka amber #F2A541 texnik chiziqlar: ramka, ellips, kaliper (o'lcham), 1/3 to'r (krem 18%). Yakun/tushuntirish kadri — toza muhandislik sxemasi: qora fon, amber chiziqlar, krem piktogramma, punktir yoy, yorliqlar + asl kadr inset (amber ramka).
GRAFIKA: sarlavha — Instrument Serif (krem #F0EEE8) + Instrument Serif Italic (amber); yorliqlar — IBM Plex Mono Bold, amber, keng harf oralig'i («KADR SIRI · NN», «MUZLATILGAN KADR», «QANDAY OLINGAN»); film nomi va yili tepada o'ngda (mono). «≈» belgisi Instrument Serif'da yo'q — «~» yoki so'z.
YO'Q: multfilm, popkornli odamcha, doodle.`,
    ovoz: { dvigatel: "gemini", ovoz: "Charon", uslub: "O'zbek tilida, past ovozli sirli kino hikoyachisi; sahna sirini ochayotgandek, pauzalar bilan, shivirga yaqin joylari bor", tavsif: "Gemini TTS · Charon (erkak, sirli)" },
  },
};

// Loyiha papkasi (brend.bilim) yoki nomidan kalit
export function v3Kalit(bilim?: string | null, nom?: string | null): string | null {
  const b = String(bilim || "").toLowerCase();
  if (USLUB_V3[b]) return b;
  const n = String(nom || "").toLowerCase();
  if (/avto/.test(n)) return "avtomobil";
  if (/multik|inkframe/.test(n)) return "multik";
  if (/ingliz/.test(n)) return "ingliz-tili";
  if (/global/.test(n)) return "qurilish-global";
  if (/texnika|texnik|interyer/.test(n)) return "texnika";
  if (/qurilish|o'zbek/.test(n)) return "qurilish-uz";
  if (/kino/.test(n)) return "kino";
  if (/mono|hikoya/.test(n)) return "mono";
  return null;
}
export const v3Ol = (bilim?: string | null, nom?: string | null) => { const k = v3Kalit(bilim, nom); return k ? { kalit: k, ...USLUB_V3[k] } : null; };
const rasmlar = (k: string) => ["A", "B", "C"].map((x) => `${SAYT}/uslub/v3/${k}-${x}.jpg`).join(" , ");

// Ssenariy, namuna, video va nazorat buyruqlariga qo'shiladigan blok
export function v3Qator(bilim?: string | null, nom?: string | null): string {
  const u = v3Ol(bilim, nom);
  if (!u) return "";
  const UZ_OVOZ = "O'ZBEKCHA OVOZ (egasi 2026-11-25): tezlashtirilmaydi — atempo ≤ 1.0, «brisk» ohangi yo'q, gaplar orasida 0,3–0,5 s pauza; video uzunligi ovozga moslanadi.";
  if (u.v4) return `LOYIHANING TASDIQLANGAN USLUBI — «${u.nom}» (egasi qarori 2026-11-25, uslub-v4; bu blok boshqa uslub qoidalaridan USTUN; yangi uslub o'ylab topilmaydi):
${u.v4}
TO'LIQ O'QI: bilim/uslub-v4.md (umumiy qoidalar §0) va bilim/media-kit/v4/README.md (o'rnatish: ornat.sh, render).
NAMUNA KADRLAR (yuklab ko'r — video aynan shu ko'rinishda bo'lsin): ${["A", "B", "C"].map((x) => `${SAYT}/uslub/v4/${u.kalit}-${x}.jpg`).join(" , ")}
Har videoda O'ZGARMAYDI: dunyo/kit, palitra, shriftlar, grafik elementlar, format tuzilmasi. Har videoda O'ZGARADI: mavzu, sahna hodisalari, kamera kalitlari. Matn: yuqori 288 px va pastki 480 px bo'sh; bir vaqtda ≤ 2 yorliq; kamera 3 s dan ortiq bir joyda turmaydi; oxirgi 2 s harakatli.
${UZ_OVOZ}
Ovoz: ${u.ovoz.tavsif}.`;
  return `LOYIHANING TASDIQLANGAN USLUBI — «${u.nom}» (egasi qarori 2026-11-24; bu blok boshqa uslub qoidalaridan USTUN):
${u.tavsif}
NAMUNA KADRLAR (yuklab ko'r — video aynan shu brend tilida bo'lsin): ${rasmlar(u.kalit)}
Har videoda O'ZGARMAYDI: palitra, shriftlar, grafik elementlar, yorliqlar tili. Har videoda O'ZGARADI: kompozitsiya, kamera harakati, o'tishlar, montaj texnikalari (bilim/media-kit/montaj/), real media tanlovi — oxirgi 3 videoni takrorlama.
${UZ_OVOZ}
Ovoz: ${u.ovoz.tavsif}.`;
}

// Namuna bosqichidagi TTS qadami
const GAPIRING_BUYRUQ = (ovoz: string, rol: string, ohang: string) =>
  `curl -s -H "Authorization: Bearer agent:${KEY}" "${SAYT}/api/bilim?f=media-kit/ovoz-gapiring.py" -o ovoz-gapiring.py && python3 ovoz-gapiring.py --matn matn.txt --chiqish ovoz.wav --ovoz ${ovoz} --rol ${rol} --ohang ${ohang}`;
const REJISSYOR = `OVOZ REJISSYORI (ssenariy-v4 §7, majburiy — bitta ohangda butun matn YO'Q): ssenariydagi "ovoz_rejasi" dan reja.json yoz ({"ovoz":"m1","oldin":0.35,"qatorlar":[{"matn","rol","ohang","tezlik","pauza","belgi"}]}) → curl -s -H "Authorization: Bearer agent:${KEY}" "${SAYT}/api/bilim?f=media-kit/ovoz-rejissyor.py" -o ovoz-rejissyor.py && python3 ovoz-rejissyor.py reja.json --chiqish ovoz.wav --vaqt vo/vaqt.js (har qator alohida, balandlik tenglanadi, ortiqcha gap avtomatik kesiladi; stderr dagi harf/s 8–19 bo'lmasa — o'sha qatorni qisqartir)`;
export function v3Tts(bilim: string | null | undefined, nom: string | null | undefined, uz: boolean): string {
  const u = v3Ol(bilim, nom);
  // v4 (2026-11-30): o'zbekcha ovoz — har qatorga ohang/tezlik/pauza: python3 ovoz-rejissyor.py reja.json --chiqish ovoz.wav --vaqt vo/vaqt.js (bilim/media-kit/ovoz-rejissyor.py; ssenariy-v4 §7)
  const zaxira = uz ? `Gapiring (${GAPIRING_BUYRUQ("m1", "assistant_formal", "calm")}), u ham ishlamasa — Navoiy TTS (bilim/ovoz-navoiy.py)` : "Kokoro (bilim/media-kit/qurilish-global/test-01/en.py)";
  if (!u) return uz ? `o'zbekcha — Gapiring Large: ${GAPIRING_BUYRUQ("m1", "assistant_formal", "calm")} (ayol ovoz kerak bo'lsa --ovoz f1); ishlamasa — Navoiy TTS (bilim/ovoz-navoiy.py, 17-kod 0.3)` : "inglizcha — Kokoro (bilim/media-kit/qurilish-global/test-01/en.py quvuri)";
  if (u.ovoz.dvigatel === "gapiring") return `${REJISSYOR}. Asosiy ovoz: Gapiring v1 Large — ovoz «${u.ovoz.ovoz}», rol ${u.ovoz.rol || "assistant_formal"}, ohang ${u.ovoz.ohang || "calm"} (egasi tasdiqlagan; ${u.ovoz.uslub}). Buyruq: ${GAPIRING_BUYRUQ(u.ovoz.ovoz, u.ovoz.rol || "assistant_formal", u.ovoz.ohang || "calm")} — chiqishdagi JSON "vaqt" = satr vaqtlari. Matn lotinda, o'/g' oddiy apostrof bilan, raqamlar so'z bilan; Edge modelini ISHLATMA. Litsenziya CC BY 4.0: «${GAPIRING_MUALLIF}» qatorini joylashda Studiya OS o'zi qo'shadi. Gapiring 2 urinishda ham xato bersa — zaxira: Navoiy TTS (bilim/ovoz-navoiy.py), sababini natijaga yoz.`;
  if (u.ovoz.dvigatel === "kokoro") return `Kokoro, ovoz ${u.ovoz.ovoz} (egasi tasdiqlagan; ${u.ovoz.uslub}) — bilim/media-kit/qurilish-global/test-01/en.py quvuri`;
  const misol = JSON.stringify({ action: "ovozGemini", matn: "<hikoyachi matni>", ovoz: u.ovoz.ovoz, uslub: u.ovoz.uslub });
  return `Gemini TTS — ovoz «${u.ovoz.ovoz}» (egasi tasdiqlagan, 2026-11-24). 2026-12-15 (bepul limit: har qatorga alohida so'rov 14.12 da 49 urinishdan 22 tasini 429 qildi): butun hikoyachi matnini BITTA so'rov bilan yarat (matn ~60 s dan uzun bo'lsa — 2 qism). Qatorlar ohangi uslub maydoniga emas, matnning o'ziga: gaplar orasida <short pause> / <long pause>, keskin joy — qisqa gap; tezlikni ffmpeg atempo bilan tuzatma. Gap vaqtlarini (VT) sukutlardan ol: ffmpeg silencedetect=n=-35dB:d=0.18 yoki eshit.py transkripti. Xato bo'lsa 25 s kut va BIR marta qayta urin; ovozni namuna tasdiqlangandan keyin qayta yasama (tasdiqlangan ovoz ishlatiladi); bepul zaxira — ${REJISSYOR}. So'rov: curl -s -X POST ${SAYT}/api/os -H "Authorization: Bearer agent:${KEY}" -H "Content-Type: application/json" -d '${misol}' > tts.json ; python3 -c "import json,base64;d=json.load(open('tts.json'));open('ovoz_xom.wav','wb').write(base64.b64decode(d['audio']))" ; keyin ffmpeg -i ovoz_xom.wav -af loudnorm=I=-16:TP=-1.5 -ar 48000 -ac 1 ovoz.wav. Matnga kerak joyda his-tuyg'u teglari: <short pause>, <long pause>, <whispers>…</whispers> (kam ishlat). 2 qism bo'lsa — 80 ms crossfade bilan ula. "uslub" maydonini o'zgartirma (ovoz xarakteri). Gemini 2 urinishda ham xato bersa — zaxira: ${zaxira}, sababini natijaga yoz.`;
}
