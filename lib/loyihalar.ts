// Loyihalar tuzilmasi v2 (egasi qarori, 2026-11-21 kech): 5 ta faol loyiha.
// Eski product CRM, EduFlow va «cartoon» — arxivda (ma'lumot saqlanadi, menyu/menejer/joylashdan yashiriladi).
// Har loyihaning bilim bazasi: bilim/loyihalar/<bilim>/README.md (agentlar /api/bilim?f=loyihalar/<bilim>/README.md bilan o'qiydi).

export type LoyihaTarif = {
  nom: string; moslik: string[]; rang: string; tartib: number; tavsif: string;
  profil: Record<string, string>; turlar: string[]; bilim: string; mavzular?: string[];
};

export const LOYIHALAR_V2: LoyihaTarif[] = [
  {
    nom: "Kino", moslik: ["kino"], rang: "sog", tartib: 2, bilim: "kino",
    tavsif: "Kino — o'zbekcha kino sharhi va tahlili: kinodagi eng kuchli lahzalar, nega ko'rish kerak, rejissyor va aktyorlar nima qilgan, qiziq faktlar. Asosiy platforma — Instagram Reels, ikkinchisi — YouTube. Telegram kanal — sharhlar, reyting, tavsiyalar va QONUNIY tomosha joylari. To'liq kino, pirat havola va boshqa loyihalar reklamasi YO'Q.",
    profil: { til: "o'zbek (lotin)", auditoriya: "O'zbekiston, 16–35 yosh, kino ishqibozlari", platformalar: "instagram (asosiy), youtube, telegram kanal", format: "shorts (Reels asosiy)", maqsad: "Telegram kanalga auditoriya yig'ish, saqlash va ulashish", izoh: "Parchalar qisqa (har biri ≤ 5–8 s, jami ≤ 30%), ustida ovozli izoh; rasmiy treyler ishlatish mumkin" },
    turlar: ["kino_sharh", "top", "faktlar", "mif", "trend"],
  },
  {
    nom: "Qurilish", moslik: ["qurilish"], rang: "ish", tartib: 3, bilim: "qurilish",
    tavsif: "Qurilish va uy — uy qurish, ta'mirlash va jihozlash bo'yicha real faktlarga asoslangan maslahatlar: poydevor va grunt, devor va issiqlik, tom, seysmik xavfsizlik, suv va kanalizatsiya, elektr, quyosh panellari, ichki jihozlash. O'zbekiston sharoiti (iqlim, lyoss grunt, seysmika, ShNK normalari). Faqat manbali raqamlar; xavfli ishlar uchun mutaxassisga yo'llash.",
    profil: { til: "o'zbek (lotin)", auditoriya: "O'zbekiston, 25–55 yosh, uy quruvchi va ta'mirlovchi oilalar", platformalar: "instagram, youtube", format: "shorts, ora-orada uzun YouTube", maqsad: "saqlash, ishonch, obuna" },
    turlar: ["maslahat", "qanday", "mif", "faktlar", "top", "tushuntirish"],
  },
  {
    nom: "Avtomobil", moslik: ["avtomobil", "avto"], rang: "pul", tartib: 4, bilim: "avtomobil",
    tavsif: "Avtomobil — haydashni o'rganish va O'zbekiston yo'l qonunchiligi: real holat → Yo'l harakati qoidalari / Ma'muriy javobgarlik to'g'risidagi kodeks moddasi → to'g'ri harakat; parkovka, manevr, xavfsiz haydash amaliyoti. Faqat joriy tahrirdagi moddalar (lex.uz), jarima BHM va so'mda, sanasi bilan. Yuridik maslahat emas.",
    profil: { til: "o'zbek (lotin)", auditoriya: "O'zbekiston, 18–45 yosh, yangi va tajribali haydovchilar, haydovchilik maktabi o'quvchilari", platformalar: "instagram, youtube", format: "shorts", maqsad: "saqlash, ulashish, ishonch" },
    turlar: ["qonun", "maslahat", "qanday", "mif", "faktlar", "top"],
  },
  {
    nom: "Ingliz tili", moslik: ["ingliz"], rang: "oqish", tartib: 5, bilim: "ingliz-tili",
    tavsif: "Ingliz tili — kunlik qisqa darslar o'zbek tilida: hayotda eng kerakli so'z va iboralar (uchrashuv, ish, sayohat, kafe, telefon, xat), talaffuz, tipik xatolar. Kuniga 1–2 video, bir xil seriya formati. Tushuntirish o'zbekcha, iboralar inglizcha (ingliz ovozi bilan).",
    profil: { til: "o'zbek (lotin) + inglizcha iboralar", auditoriya: "O'zbekiston, 14–35 yosh, A1–B1 darajadagi o'rganuvchilar", platformalar: "instagram, youtube", format: "shorts", chastota: "kuniga 1–2", maqsad: "saqlash, kunlik qaytish, obuna" },
    turlar: ["til_dars", "maslahat", "mif", "top"], mavzular: ["editorial", "kolaj", "neon"],
  },
];

export const MULTIK_V2 = {
  tavsif: "Multik (Inkframe Stories) — xorijiy auditoriya uchun INGLIZ tilida tarixiy va qiziqarli voqealar animatsiyada. Ikki alohida akkaunt: YouTube (Shorts, ora-orada uzun) va Instagram (Reels). Boshqa loyihalar reklamasi va havolalari qo'shilmaydi.",
  profil: { til: "ingliz", auditoriya: "xorij (AQSh, Yevropa, Hindiston), 18–45 yosh, tarix va qiziq faktlar ishqibozlari", platformalar: "youtube shorts, instagram reels", format: "shorts, ora-orada uzun YouTube" },
  bilim: "multik",
};

// Arxivga o'tkaziladigan eski loyihalar (nomida shu so'z bo'lsa)
export const ARXIV_V2 = ["crm", "eduflow", "cartoon"];

// Agent buyrug'i va kontekst uchun: loyiha bilimini o'qish talabi
export const bilimQator = (bilim?: string | null) =>
  bilim ? `LOYIHA BILIMI (ssenariy va videodan OLDIN o'qi): /api/bilim?f=loyihalar/${bilim}/brendbuk.md (auditoriya, mentalitet, ohang, vizual uslub, ssenariy qolipi, huquq) va /api/bilim?f=loyihalar/${bilim}/README.md (qaysi fayl qachon o'qilishi, manbalar, qoidalar), /api/bilim?f=loyihalar/${bilim}/tuzilma-2026.md (raqobatchilar, ssenariy tuzilmasi, huquq, grafika, shrift tizimi) va umumiy tartib /api/bilim?f=loyihalar/ishlab-chiqish-tartibi.md. Fakt, raqam, modda va sanalar faqat shu bazadan yoki yangi manbali qidiruvdan; to'qima yo'q.` : "";

// ======================= v3 (egasi qarori, 2026-11-21 21:34) =======================
// 6 loyiha, har biri: alohida Zernio kaliti (2 ta akkaunt), alohida Gmail, o'z bozori, tili, auditoriyasi,
// video uslubi (motion-kit mavzulari + brend shrift va ranglari), ssenariy qolipi va huquqiy chegaralari.
// Ritm: har loyihaga haftasiga 1 video, Du–Sha har kuni bitta loyiha; Yakshanba — tahlil va keyingi hafta rejasi.
// Brendbuk: bilim/loyihalar/<bilim>/brendbuk.md (agentlar o'qiydi).
export type BrendUslub = { f: Record<string, string>; r: { ak: string; ak2: string }; imzo?: string | null };
export type LoyihaV3 = {
  bilim: string; nom: string; tartib: number; rang: string; kun: number; vaqt: string;
  til: "en" | "uz"; bozor: string; platformalar: string[]; mavzular: string[]; brend: BrendUslub;
  ovoz: string; turlar: string[]; tavsif: string; profil: Record<string, string>; tarjima_manba?: string;
};

export const KUN_NOMI = ["", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
export const TAHLIL_KUNI = 7;

export const LOYIHALAR_V3: LoyihaV3[] = [
  {
    bilim: "avtomobil", nom: "Avtomobil", tartib: 1, rang: "pul", kun: 1, vaqt: "20:00", til: "uz", bozor: "O'zbekiston",
    platformalar: ["instagram", "youtube"], mavzular: ["neon", "editorial", "kino"],
    brend: { f: { sar: "Barlow Condensed", raq: "Barlow Condensed", sub: "Barlow Condensed", mat: "Inter" }, r: { ak: "#ffcc00", ak2: "#e53935" } },
    ovoz: "Navoiy TTS, hikoyachi; tezlik 1.05; hissiyot xotirjam/hayratda; aniq va do'stona",
    turlar: ["prava", "top"], // egasi 2026-12-01 kech: faqat prava imtihoniga tayyorlash, jarimasiz («qonun» turi — jarimali, ishlatilmaydi)
    tavsif: "Avtomobil — «PRAVA IMTIHONIGA TAYYORLASH» (egasi 2026-12-01 kech, QAT'IY; «Haydovchi bilimi» o'rnini bosadi): faqat haydovchilik guvohnomasini (prava) olishga o'rgatish — imtihonda tushadigan vaziyatlar va ularning qoidasi: chorraha (kim birinchi o'tadi, asosiy yo'l), svetofor va tartibga soluvchi, yo'l chiziqlari, yo'l belgilari, quvib o'tish, burilish va qayrilish, piyoda o'tish joyi, to'xtash qoidalari, tezlik. Har javob — YHQ bandi (lex.uz). Seriyalar: «PRAVA SAVOLI · №» (savol → variantlar + sanoq → mashinalar to'g'ri javobni yurib ko'rsatadi → YHQ qoidasi) va «QOIDANI TUSHUNING · №» (bitta chiziq/belgi/chorraha qoidasi 3D da, imtihonda qanday so'raladi). JARIMA YO'Q: MJtK, so'm, BHM, ball, jarima kartasi va jarima hook'i ishlatilmaydi; «YPX to'xtatsa», «avariyadan keyin», mashina texnikasi (panel chiroqlari, shina, motor) — bu loyihada emas.",
    profil: { til: "o'zbek (lotin)", bozor: "O'zbekiston", auditoriya: "18–45 yosh, yangi va tajribali haydovchilar, avtomaktab o'quvchilari; erkaklar ko'proq", platformalar: "instagram, youtube", format: "shorts 30–45 s", chastota: "haftasiga 1 (Dushanba 20:00)", maqsad: "saqlash va ulashish (foydali bilim), keyin obuna" },
  },
  {
    bilim: "multik", nom: "Multik", tartib: 2, rang: "oila", kun: 2, vaqt: "23:00", til: "uz", bozor: "O'zbekiston",
    platformalar: ["youtube", "instagram"], mavzular: ["arxiv", "kino", "kolaj", "editorial"],
    brend: { f: { sar: "Fraunces", raq: "Fraunces", sub: "Montserrat", mat: "Inter" }, r: { ak: "#c0392b", ak2: "#d4a537" }, imzo: "INKFRAME" },
    ovoz: "Gapiring Large m1 (jonli hikoyachi, o'zbekcha)",
    turlar: ["tarix", "texno_tarix", "sir", "faktlar", "mif", "top"],
    tavsif: "Multik — «Aql bovar qilmaydigan faktlar va masalalar» (egasi 2026-12-01, FOYDA BIRINCHI): odamni ushlab turadigan hayratli fakt yoki masala, raqam bilan, do'stga aytib beradigan. Seriyalar: «TASAVVUR QILING» (miqyos zinasi — natija birinchi, tanish narsalar bilan solishtirish, O'zbekiston bilan taqqoslash, loop; egasi namunasi diqqatqil «shaxmat va guruch»), «MASALA» (mantiq/ehtimollik — savol → taxmin → kutilmagan javob → isbot ekranda; izohga savol). Zaxira: «TANA SIRLARI». Texnika, avtomobil, qurilish mavzulari — boshqa loyihalarniki. Har raqam 2 manba.",
    profil: { til: "o'zbek (lotin)", bozor: "O'zbekiston", auditoriya: "16–40 yosh, qiziquvchan, hayratli fakt va masalani do'stiga yuboradigan o'zbek tomoshabin", platformalar: "youtube, instagram", format: "shorts 35–45 s", chastota: "haftasiga 1 (Seshanba 23:00 Toshkent = 18:00 UTC)", maqsad: "ulashish (do'stga yuborish) va izoh, keyin obuna" },
  },
  {
    bilim: "ingliz-tili", nom: "Ingliz tili", tartib: 3, rang: "oqish", kun: 3, vaqt: "20:00", til: "uz", bozor: "O'zbekiston",
    platformalar: ["instagram", "youtube"], mavzular: ["editorial", "kolaj", "neon"],
    brend: { f: { sar: "Nunito", raq: "Nunito", sub: "Nunito", mat: "Nunito" }, r: { ak: "#2ec4b6", ak2: "#ff6b6b" } },
    ovoz: "Tushuntirish — Navoiy TTS (mehribon, tezlik 1.0); inglizcha iboralar — Kokoro af_heart (sekin, aniq)",
    turlar: ["til_dars", "maslahat", "mif", "top"],
    tavsif: "Ingliz tili — «Sertifikatga tayyorlov: B1 → B2+» (egasi 2026-12-01, FOYDA BIRINCHI): O'zbekistonda ingliz tili asosan IELTS va Milliy sertifikat (CEFR) uchun o'rganiladi — har video imtihonda ball oshiradigan aniq narsa beradi. Seriyalar: «ODDIY → KUCHLI» (very good, I think, a lot of, because → 3–5 ta B2/C1 muqobil, CEFR darajasi lug'atdan, har biri imtihon gapida, talaffuz 2 marta), «IELTS LAYFXAK» (rasmiy formatga asoslangan strategiya: Speaking Part 2, Listening imlo, Writing Task 2 tuzilmasi). Zaxira: «BUNDAY DEMANG». Ball va'dasi yo'q. Tushuntirish o'zbekcha.",
    profil: { til: "o'zbek (lotin) + inglizcha iboralar", bozor: "O'zbekiston", auditoriya: "15–30 yosh, IELTS va Milliy sertifikat (CEFR) uchun o'qiyotganlar, B1 → B2", platformalar: "instagram, youtube", format: "shorts 25–45 s", chastota: "haftasiga 1 (Chorshanba 20:00)", maqsad: "saqlash (imtihonga tayyorlov), qaytish, obuna" },
  },
  {
    bilim: "qurilish-global", nom: "Qurilish Global", tartib: 4, rang: "ish", kun: 4, vaqt: "23:00", til: "uz", bozor: "O'zbekiston",
    platformalar: ["youtube", "instagram"], mavzular: ["chizma", "editorial"],
    brend: { f: { sar: "Oswald", raq: "Oswald", sub: "Oswald", mat: "Inter" }, r: { ak: "#ff7a1a", ak2: "#7fd3ff" } },
    ovoz: "Gapiring Large m1 (xotirjam usta-ekspert, «siz» ohangida)",
    turlar: ["maslahat", "qanday", "mif", "faktlar", "tushuntirish", "top"],
    tavsif: "Qurilish Global — O'ZBEK tilida, «Uy qanday quriladi» (egasi 2026-12-01, FOYDA BIRINCHI): O'zbekistonda uy qurish bosqichma-bosqich — bosqichlar tartibi va pul taqsimoti, poydevor (necha kub beton), beton quyish va qotishi, g'isht terish (1 m² ga nechta), seysmik kamar, yopma, tom, elektr, suvoq; material miqdorini tomoshabin o'zi hisoblay oladigan formula va narx so'mda (sana bilan). Seriyalar: «UY QANDAY QURILADI · №» (tartib bilan, har qism oldingisiga ulanadi), «O'ZBEKISTONDA QANDAY UYLAR» (g'isht, gazoblok, paxsa; 1 sotixga qanday uy). Norma faqat O'zbekiston (QMQ/ShNK, matni o'qilgan bo'lsa); gaz va elektr — litsenziyali ustaga.",
    profil: { til: "o'zbek (lotin)", bozor: "O'zbekiston", auditoriya: "28–60 yosh, uy quruvchi oilalar va uy olishga tayyorlanayotganlar, o'rta daromad, amaliy va tejamkor, DIY + usta aralash", platformalar: "youtube, instagram", format: "shorts 40–55 s", chastota: "haftasiga 1 (Payshanba 23:00 Toshkent = 18:00 UTC)", maqsad: "saqlash va seriyani kuzatish (keyingi bosqich), obuna" },
  },
  {
    bilim: "kino", nom: "Kino", tartib: 5, rang: "sog", kun: 5, vaqt: "20:00", til: "uz", bozor: "O'zbekiston",
    platformalar: ["instagram", "telegram"], mavzular: ["kino", "neon", "kolaj"],
    brend: { f: { sar: "Bebas Neue", raq: "Bebas Neue", sub: "Bebas Neue", mat: "Inter" }, r: { ak: "#ffc83d", ak2: "#e63946" } },
    ovoz: "Navoiy TTS, hikoyachi; tezlik 1.1; hissiyot hayratda/kinoyali; energik",
    turlar: ["kino_sharh", "top", "faktlar", "mif", "trend"],
    tavsif: "Kino — o'zbekcha kino sharhi va tahlili: eng kuchli lahzalar, nega ko'rish kerak, kadr ortidagi faktlar, «nima ko'raman?» tavsiyalari. Instagram Reels + Telegram kanal (sharh, top, reyting, QONUNIY tomosha joyi). To'liq kino va pirat havola YO'Q.",
    profil: { til: "o'zbek (lotin)", bozor: "O'zbekiston", auditoriya: "16–35 yosh, kino ishqibozlari, juma kechqurun «nima ko'raman?» deydiganlar", platformalar: "instagram, telegram", format: "shorts 40–55 s + Telegram post", chastota: "haftasiga 1 (Juma 20:00)", maqsad: "Telegram kanalga auditoriya, saqlash, ulashish" },
  },
  {
    bilim: "qurilish-uz", nom: "Qurilish (O'zbek)", tartib: 6, rang: "loy", kun: 6, vaqt: "20:00", til: "uz", bozor: "O'zbekiston",
    platformalar: ["instagram", "telegram"], mavzular: ["chizma", "editorial"],
    brend: { f: { sar: "Roboto Slab", raq: "Roboto Slab", sub: "Roboto Slab", mat: "Manrope" }, r: { ak: "#c8553d", ak2: "#e9c46a" } },
    ovoz: "Navoiy TTS, hikoyachi; tezlik 0.95; hissiyot xotirjam; hurmatli «siz» ohang",
    turlar: ["maslahat", "qanday", "mif", "faktlar", "tushuntirish", "top"], tarjima_manba: "qurilish-global",
    tavsif: "Qurilish (O'zbek) — «Qurilish Global» videolarining o'zbekcha versiyasi: ssenariy va tuzilma o'sha, til o'zbekcha, misollar mahalliylashtiriladi (narx so'mda, ShNK/QMQ normalari, lyoss grunt, seysmika, iqlim — bilim/loyihalar/qurilish). Instagram + Telegram kanal (video + tekshiruv ro'yxati).",
    profil: { til: "o'zbek (lotin)", bozor: "O'zbekiston", auditoriya: "30–55 yosh, uy quruvchi va ta'mirlovchi oila boshliqlari, ustalar, kichik pudratchilar; erkaklar ko'proq", platformalar: "instagram, telegram", format: "shorts 40–55 s + Telegram post", chastota: "haftasiga 1 (Shanba 20:00)", maqsad: "saqlash, ishonch, Telegram kanal" },
  },
];

// Agent buyruqlari uchun loyiha pasporti (til, bozor, platforma, kun, brend uslubi)
// real: true — real media buyrug'i, false — 2D buyrug'i, null — ikkalasi (kontekst/reja: vizual har videoda tanlanadi)
// Til va bozor — kod manbai (LOYIHALAR_V3) ustun: egasi 2026-11-28 da Multik va Qurilish Global'ni o'zbekchaga o'tkazdi,
// bazadagi eski sozlama («en», «Global») e'tiborga olinmaydi. Tavsif ham shu yerdan (bazadagi eski inglizcha tavsif o'rniga).
export const loyihaV3 = (bilim?: string | null) => LOYIHALAR_V3.find((x) => x.bilim === bilim) || null;
export function tilManba<T extends Record<string, any>>(s: T): T {
  const L = loyihaV3(s?.bilim);
  return L && L.til && L.til !== s?.til ? { ...s, til: L.til, bozor: L.bozor, ovoz: L.ovoz ?? s.ovoz } : s;
}
export function pasportQator(s: any, real: boolean | null = null): string {
  s = tilManba(s || {});
  if (!s?.til) return "";
  const b = s.brend || {};
  return [
    `LOYIHA PASPORTI: til — ${s.til === "en" ? "INGLIZ (ovoz, ekrandagi matn, sarlavha, caption — hammasi inglizcha)" : "O'ZBEK lotin (ekranda o‘ g‘ uchun ‘ belgisi)"}; bozor — ${s.bozor || "?"}; platformalar — FAQAT ${(s.platformalar || []).join(" + ")}; joylash — ${KUN_NOMI[s.kun] || "?"} ${s.vaqt || ""} (Toshkent).`,
    b.f ? (real === null
      ? `BREND USLUBI: shriftlar ${JSON.stringify(b.f)}, aksent ranglari ${JSON.stringify(b.r)}. Vizual har videoda tanlanadi: 📷 real media (brendbuk §4) yoki 🎨 2D (motion-kit mavzulari: ${(s.mavzular || []).join(", ")}). Ovoz: ${s.ovoz || "loyiha brendbukidagi"}.`
      : real
      ? `BREND USLUBI (majburiy): shriftlar ${JSON.stringify(b.f)}, aksent ranglari ${JSON.stringify(b.r)} — real media kadrlar ustidagi sarlavha, belgi va subtitrda; vizual — brendbuk §4 (real surat/video). Ovoz: ${s.ovoz || "loyiha brendbukidagi"}.`
      : `BREND USLUBI (motion-kit, majburiy): video.json ildizida "brend": ${JSON.stringify(b)} — shriftlar va aksent ranglari shu; mavzu faqat: ${(s.mavzular || []).join(", ")}. Ovoz: ${s.ovoz || "loyiha brendbukidagi"}.`) : "",
    `OVOZ VA MIKS (barcha loyihalar, egasi tasdiqlagan «B»): har gapga mos hissiyot, tezlik 0.97–1.03, pauzalar 0.2–0.65 s turlicha; miks — bilim/media-kit/ovoz-miks.py (musiqa −23 dB yumshoq ducking, loyihaga mos atmosfera −27 dB, 2–4 ta haqiqiy SFX, −14 LUFS, limiter yo'q) — bilim/17-kod-video-tizimi.md «Tabiiy ovoz».`,
  ].filter(Boolean).join("\n");
}
