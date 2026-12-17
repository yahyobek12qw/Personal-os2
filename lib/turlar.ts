import { realDvigatelQatori } from "./realmedia";
// Video kontent turlari katalogi (2026-11-21). Server (ssenariy/kadr/video/reja buyruqlari) va frontend
// (chat, kalendar, loyiha sahifasi) shu yagona ro'yxatdan foydalanadi. Har tur — aniq dvigatel + janr,
// uzunlik oralig'i, ssenariy formulasi va hook qoidasi. Format (shorts/uzun) — lib/format.ts.
import type { Format } from "./format";

export type Dvigatel = "2d" | "stickman";
export type Ustun = "kulgi" | "ijtimoiy" | "seriya" | "bilim" | "hikoya" | "bolalar" | "reklama" | "sahna";

type FormatSozlama = { uzunlik: [number, number]; dvigatel: Dvigatel; janr?: string; skill?: string };
export type VideoTur = {
  id: string; nom: string; emoji: string; qisqa: string; ustun: Ustun;
  shorts?: FormatSozlama; uzun?: FormatSozlama;
  formula: string; hook: string; maqsad: string; misol: string; ogoh?: string;
};

export const USTUNLAR: Record<Ustun, string> = {
  kulgi: "Kulgili voqealar", ijtimoiy: "Ijtimoiy muammo", seriya: "Seriya / qahramon", bilim: "Bilim va faktlar",
  hikoya: "Hikoya va sir", bolalar: "Bolalar", reklama: "O‘z mahsulotimiz", sahna: "Sahna ortidan",
};

// 2D dvigatel: multijanr-short (useGenre: kids, comedy, history, tech, horror, facts, parable, mystery), ≤60 s, 9:16.
// Stickman: growkaz-stickman (9:16 yoki 16:9, uzunlik cheklanmagan). Texno-tarix: texno-tarix-video (stickman ustida).
export const VIDEO_TURLAR: VideoTur[] = [
  { id: "skit", nom: "Kulgili skit", emoji: "😂", ustun: "kulgi", qisqa: "POV yoki maishiy sahna, tez punchline",
    shorts: { uzunlik: [20, 35], dvigatel: "2d", janr: "comedy" },
    formula: "POV holat (1 jumla) → 2–3 kuchayish → kutilmagan punchline → boshiga qaytuvchi loop",
    hook: "Birinchi 1.5 s da tanish holat + qahramonning yuz ifodasi; sarlavha yoki logo yo‘q",
    maqsad: "oxirigacha ko‘rish, ulashish (sends)", misol: "«Mehmon ketaman dedi»" },
  { id: "ijtimoiy", nom: "Ijtimoiy muammo", emoji: "🗣", ustun: "ijtimoiy", qisqa: "Tanqidiy, lekin kulgili — muammoni, odamni emas",
    shorts: { uzunlik: [30, 45], dvigatel: "2d", janr: "comedy" },
    formula: "Hammaga tanish muammo (hook) → «bu menda ham bo‘lgan» detali → absurd kuchayish → kinoyali xulosa → izohga bitta savol",
    hook: "Muammoni bitta aniq kadr va raqam/holat bilan boshla («3 soat navbat…»)",
    maqsad: "izoh, ulashish, muhokama", misol: "«Marshrutkada oxirgi o‘rindiq»",
    ogoh: "Real shaxs, tashkilot, siyosat, din, millat ustidan hazil yo‘q" },
  { id: "seriya", nom: "Seriya epizodi", emoji: "🎞", ustun: "seriya", qisqa: "Takrorlanuvchi qahramon, har qismda yangi holat",
    shorts: { uzunlik: [25, 40], dvigatel: "2d", janr: "comedy" },
    formula: "Qahramonning tanish xususiyati → yangi holat → odatdagi xatosi → kutilmagan yechim → «davomi…» ilmog‘i",
    hook: "Qahramon darhol harakatda; oldingi qismni bilmagan ham tushunadi",
    maqsad: "obunachi, qaytib kelish", misol: "«Bek va qarz daftar» 3-qism" },
  { id: "trend", nom: "Trend formati", emoji: "📈", ustun: "kulgi", qisqa: "Hozir tarqalayotgan format loyiha mavzusiga moslanadi",
    shorts: { uzunlik: [15, 30], dvigatel: "2d", janr: "comedy" },
    formula: "Trend tuzilmasi (meme / «hamma … qiladi, men esa …») → loyiha mavzusiga moslangan 3–4 tez kesim → loop",
    hook: "Trendning taniladigan birinchi jumlasi yoki kadri",
    maqsad: "qamrov (reach), yangi auditoriya", misol: "«Hamma qiladi vs men»",
    ogoh: "Trend 7 kundan eski bo‘lmasin; begona musiqa/ovoz ishlatilmaydi" },
  { id: "faktlar", nom: "«Bilasizmi?» faktlar", emoji: "💡", ustun: "bilim", qisqa: "3 ta tez fakt, eng hayratlisi oxirida",
    shorts: { uzunlik: [30, 45], dvigatel: "2d", janr: "facts" },
    formula: "Savol hook → 3 tezkor fakt (har biriga rasm/hisoblagich) → eng hayratlisi oxirida → «saqlab qo‘ying»",
    hook: "Ishonish qiyin bo‘lgan raqam yoki savol bilan boshla",
    maqsad: "saqlash, ulashish", misol: "«Telefoningiz kuniga necha marta…»",
    ogoh: "Faktlar manbali; raqam to‘qilmaydi" },
  { id: "top", nom: "Top-ro‘yxat", emoji: "🔢", ustun: "bilim", qisqa: "Top-5 (Shorts) yoki Top-10 (uzun), teskari sanash",
    shorts: { uzunlik: [40, 55], dvigatel: "2d", janr: "facts" },
    uzun: { uzunlik: [360, 480], dvigatel: "stickman" },
    formula: "Va’da hook («5-raqam hammani hayron qoldiradi») → teskari sanash, har band 1 hook-jumla + dalil → 1-o‘rin eng kuchlisi",
    hook: "Ro‘yxat mavzusi + 1-o‘rinni yashirib qo‘yish",
    maqsad: "oxirigacha ko‘rish", misol: "«Eng g‘alati 5 ixtiro»" },
  { id: "mif", nom: "Mif va haqiqat", emoji: "❓", ustun: "bilim", qisqa: "«Hamma ishonadi… aslida…» ×3",
    shorts: { uzunlik: [30, 45], dvigatel: "2d", janr: "facts" },
    formula: "«Hamma ishonadi: …» → «Aslida: …» (dalil bilan) ×3 → eng kutilmagani oxirida → izohga savol",
    hook: "Eng keng tarqalgan noto‘g‘ri gap bilan boshla",
    maqsad: "izoh (bahs), saqlash", misol: "«Oltin baliqning xotirasi 3 soniya?»" },
  { id: "qanday", nom: "Qanday ishlaydi?", emoji: "🤖", ustun: "bilim", qisqa: "Texnologiya yoki hodisa 3 qadamda",
    shorts: { uzunlik: [35, 55], dvigatel: "2d", janr: "tech" },
    uzun: { uzunlik: [300, 480], dvigatel: "stickman" },
    formula: "«Bilasizmi…?» → 3 qadamda qanday ishlaydi (chizma, HUD) → kutilmagan qo‘llanilish → kelajak twist",
    hook: "Kundalik narsaning ichiga zoom yoki kutilmagan savol",
    maqsad: "saqlash, obunachi", misol: "«Wi-Fi devordan qanday o‘tadi?»" },
  { id: "maslahat", nom: "Foydali maslahat", emoji: "🧭", ustun: "bilim", qisqa: "Og‘riqli muammo → 3 aniq qadam",
    shorts: { uzunlik: [30, 50], dvigatel: "2d", janr: "facts" },
    formula: "Og‘riqli muammo hook → 3 aniq qadam (ekranda raqam bilan) → natija → «saqlab qo‘ying»",
    hook: "Tomoshabin hozir yo‘qotayotgan narsa (vaqt, pul, asab)",
    maqsad: "saqlash, ishonch", misol: "«Oy oxiri hisob-kitobini 10 daqiqada yopish»" },
  { id: "tarix", nom: "Tarixiy hikoya", emoji: "📜", ustun: "hikoya", qisqa: "Bitta lahza, kontekst, burilish, oqibat",
    shorts: { uzunlik: [45, 60], dvigatel: "2d", janr: "history" },
    uzun: { uzunlik: [300, 480], dvigatel: "stickman" },
    formula: "Hook fakt → kontekst → burilish nuqtasi → oqibat → «mana shuning uchun…»",
    hook: "Hikoyaning eng dramatik lahzasidan boshla, keyin orqaga qayt",
    maqsad: "oxirigacha ko‘rish, obunachi", misol: "«Ulug‘bek rasadxonasi qanday yo‘qoldi»",
    ogoh: "Sana va faktlar tekshiriladi" },
  { id: "texno_tarix", nom: "Texno-tarix", emoji: "🏛", ustun: "hikoya", qisqa: "Ixtiro, kompaniya, unutilgan ixtirochi — uzun hikoya",
    uzun: { uzunlik: [300, 600], dvigatel: "stickman", skill: "texno-tarix-video" },
    formula: "Sovuq ochilish (eng keskin lahza) → 3–5 bob, har bobda mini-hook → burilish → bugungi kunga ta’siri → keyingi videoga ilmoq",
    hook: "Hamma biladigan narsaning hech kim bilmagan boshlanishi",
    maqsad: "tomosha vaqti (YouTube), obunachi", misol: "«Nokia qanday qulagan»" },
  { id: "sir", nom: "Sirli voqea / detektiv", emoji: "🔍", ustun: "hikoya", qisqa: "G‘alati hodisa, 3 ta dalil, javob",
    shorts: { uzunlik: [40, 60], dvigatel: "2d", janr: "mystery" },
    uzun: { uzunlik: [300, 480], dvigatel: "stickman" },
    formula: "G‘alati hodisa → 3 dalil → noto‘g‘ri taxmin → haqiqiy javob yoki ochiq yakun",
    hook: "Tushuntirib bo‘lmaydigan bitta detal",
    maqsad: "oxirigacha ko‘rish, izoh", misol: "«Har kecha 3:00 da yonadigan chiroq»" },
  { id: "vahima", nom: "Vahimali hikoya", emoji: "🌑", ustun: "hikoya", qisqa: "Sekin kuchayadigan sirli-qo‘rqinchli hikoya",
    shorts: { uzunlik: [35, 60], dvigatel: "2d", janr: "horror" },
    formula: "Tinch, oddiy holat → kichik noto‘g‘ri detal → yomonlashadi → oshkor bo‘lish → so‘nggi bezovta jumla",
    hook: "Oddiy joydagi bitta g‘ayrioddiy narsa",
    maqsad: "oxirigacha ko‘rish, qayta ko‘rish", misol: "«Liftdagi 13-qavat tugmasi»",
    ogoh: "Qon, zo‘ravonlik va o‘ta qo‘rqituvchi tasvir yo‘q; bolalar loyihasiga emas" },
  { id: "hikoya", nom: "Hikoya (hikoyachi bilan)", emoji: "📖", ustun: "hikoya", qisqa: "Bitta qahramon hayotidan voqea, kinematik",
    shorts: { uzunlik: [45, 58], dvigatel: "stickman" },
    uzun: { uzunlik: [300, 480], dvigatel: "stickman" },
    formula: "Kuchli boshlanish (oxiridan 1 lahza) → kontekst → burilish → oqibat → xulosa jumla",
    hook: "Qahramonning eng og‘ir lahzasi yoki kutilmagan qaror",
    maqsad: "oxirigacha ko‘rish, obunachi", misol: "«Bir kunda 3 ta mijoz yo‘qotgan tikuvchi»" },
  { id: "tushuntirish", nom: "Chuqur tushuntirish", emoji: "🧠", ustun: "bilim", qisqa: "Katta savolga bob-bob javob (uzun)",
    uzun: { uzunlik: [300, 480], dvigatel: "stickman" },
    formula: "Katta savol → 3–5 bob (har biri mini-hook bilan, chizma/raqamlar) → xulosa → keyingi videoga ilmoq",
    hook: "Tomoshabin javobini bilaman deb o‘ylagan, lekin bilmaydigan savol",
    maqsad: "tomosha vaqti, saqlash", misol: "«Nega kichik biznes 2-yilda yopiladi?»" },
  { id: "masal", nom: "Masal / hikmat", emoji: "🌅", ustun: "hikoya", qisqa: "Holat, xato, saboq, bir qatorli hikmat",
    shorts: { uzunlik: [35, 55], dvigatel: "2d", janr: "parable" },
    formula: "Holat → xato → donishmand yoki saboq → bir qatorli hikmat",
    hook: "Tomoshabin o‘zini ko‘radigan xato",
    maqsad: "ulashish, saqlash", misol: "«Ikki do‘kondor va bitta qarz»" },
  { id: "bolalar", nom: "Bolalar multfilmi", emoji: "🧸", ustun: "bolalar", qisqa: "Yorqin, mehribon, oxirida saboq",
    shorts: { uzunlik: [25, 40], dvigatel: "2d", janr: "kids" },
    formula: "Qahramon X ni xohlaydi → 2 kulgili urinish → g‘oya → muvaffaqiyat → bir jumlali saboq",
    hook: "Yoqimli qahramon va aniq istak birinchi kadrda",
    maqsad: "qayta ko‘rish, oilaviy ulashish", misol: "«Quyonchaning birinchi soati»",
    ogoh: "Qo‘rqinchli sahna, reklama va havola yo‘q; real bola ovozi klonlanmaydi" },
  // Loyihalar v2 (2026-11-21 kech): Kino, Avtomobil, Ingliz tili uchun maxsus turlar
  { id: "kino_sharh", nom: "Kino sharhi", emoji: "🍿", ustun: "hikoya", qisqa: "Kinoning eng kuchli lahzasi, nega ko'rish kerak, rejissyor sirlari",
    shorts: { uzunlik: [40, 60], dvigatel: "2d", janr: "mystery" }, uzun: { uzunlik: [300, 480], dvigatel: "stickman" },
    formula: "Hook (eng kuchli savol yoki lahza, spoilersiz) → kontekst 1 jumla → 2–3 sabab/sahna tahlili (kadr, musiqa, aktyor o'yini) → baho va kimga mos → qayerda qonuniy ko'rish + Telegram kanal",
    hook: "Tomoshabin ko'rgan, lekin sezmagan detal yoki «bu kinoni nega hamma muhokama qilyapti»",
    maqsad: "saqlash, ulashish, Telegram kanalga o'tish", misol: "«Interstellar'dagi soat sahnasi nega shunday uzun?»",
    ogoh: "Parchalar qisqa (har biri ≤ 5–8 s, jami ≤ 30%) va ustida izoh; rasmiy treyler mumkin; to'liq kino, pirat havola, reytingi 18+ sahnalar YO'Q; spoiler bo'lsa ogohlantir" },
  { id: "qonun", nom: "Holat → qonun", emoji: "⚖️", ustun: "bilim", qisqa: "Haydovchi real muammoga tushadi → modda → to'g'ri harakat",
    shorts: { uzunlik: [35, 55], dvigatel: "2d", janr: "facts" },
    formula: "Real holat hook (yo'lda nima bo'ldi) → savol «kim haq / nima qilish kerak?» → YHQ bandi yoki MJtK moddasi (raqami, jarima BHM va so'mda, tahrir sanasi) → to'g'ri harakat 2–3 qadam → «saqlab qo'ying, do'stingizga yuboring»",
    hook: "Ko'pchilik xato qiladigan yoki noto'g'ri biladigan holat",
    maqsad: "saqlash, ulashish, ishonch", misol: "«YPX to'xtatdi: hujjatlarni ko'rsatishdan oldin nima so'rash huquqingiz bor?»",
    ogoh: "Faqat loyiha bilim bazasidagi joriy tahrir; jarima — BHM va sana bilan; «yuridik maslahat emas» deb yoziladi; YPX va davlat organlari ustidan masxara yo'q" },
  { id: "prava", nom: "Prava savoli (imtihon)", emoji: "🚦", ustun: "bilim", qisqa: "Imtihonda tushadigan vaziyat → variantlar + sanoq → mashinalar javobni yurib ko'rsatadi → YHQ bandi",
    shorts: { uzunlik: [15, 25], dvigatel: "2d", janr: "facts" },
    formula: "Savol (0–3 s, «Siz …dasiz — kim birinchi / mumkinmi?») → 2–3 variant + 3-2-1 sanoq → mashinalar to'g'ri javobni yurib ko'rsatadi (noto'g'ri yo'l — qizil ✕, to'g'ri — yashil) → bitta YHQ bandi oddiy so'z bilan (qoida kartasi ≥ 3,5 s) → «Imtihonda shunday so'raladi — saqlab qo'ying»",
    hook: "Imtihonda ko'p yiqitadigan savol yoki ko'pchilik noto'g'ri javob beradigan vaziyat",
    maqsad: "saqlash, ulashish, obunachi (imtihonga tayyorlanayotganlar)", misol: "«Teng yo'llar chorrahasi: kim birinchi o'tadi?», «1.11-chiziq: quvib o'ta olasizmi?»",
    ogoh: "Faqat YHQ (lex.uz, VM 172) — band raqami bilan; JARIMA YO'Q (MJtK, so'm, BHM, ball ishlatilmaydi); mashinalar hech bir kadrda bir-biriga kirmaydi" },
  { id: "til_dars", nom: "Kunlik ingliz tili", emoji: "📘", ustun: "bilim", qisqa: "Bir holat → 3–5 ibora, talaffuz, xato/to'g'ri, mini test",
    shorts: { uzunlik: [25, 45], dvigatel: "2d", janr: "facts" },
    formula: "Holat hook (uchrashuv, kafe, ish, sayohat) → 3–5 ibora (ingliz + o'zbekcha ma'no + talaffuz) → tipik xato ✗ / to'g'ri ✓ → 3 soniyalik mini test → seriya raqami va «ertaga: …»",
    hook: "O'zbeklar ko'p xato qiladigan ibora yoki «buni inglizcha qanday aytasiz?» savoli",
    maqsad: "saqlash, kunlik qaytish, obuna", misol: "«Meeting'da gapni bo'lishning 3 xushmuomala usuli»",
    ogoh: "Inglizcha iboralar ingliz ovozida (Kokoro), tushuntirish o'zbek ovozida; daraja (A1–B2) ko'rsatiladi; faqat tekshirilgan ma'no va qo'llanish" },
  { id: "integratsiya", nom: "Mahsulot gag (integratsiya)", emoji: "🛍", ustun: "reklama", qisqa: "Hikoya ichida o‘z mahsulotimiz — reklama emas, gag",
    shorts: { uzunlik: [25, 40], dvigatel: "2d", janr: "comedy" },
    formula: "Hook (sohadan kulgili holat) → muammo kuchayadi → burilish: mahsulot syujetning tabiiy qismi (≤4 s, nomi 1 marta) → punchline → yumshoq CTA",
    hook: "Mahsulot emas — og‘riqli holat bilan boshla",
    maqsad: "Telegram/bot’ga o‘tish, demo so‘rov", misol: "«Qarz daftar nafaqaga chiqdi»",
    ogoh: "Faqat shu loyihaning o‘z mahsuloti va haqiqiy da’volari; reklama ekani ko‘rinsin (o‘zbekcha)" },
  { id: "sahna", nom: "Sahna ortidan", emoji: "🎬", ustun: "sahna", qisqa: "Video qanday yasalgani — kurslarga qiziqish",
    shorts: { uzunlik: [30, 50], dvigatel: "stickman" },
    formula: "Tayyor natija 2 s → «buni AI va kod bilan yasadik» → 3 bosqich (ssenariy, ovoz, render) → natija + yumshoq ishora",
    hook: "Tayyor kadrning eng chiroylisi + «buni qanday qildik?»",
    maqsad: "ishonch, kursga qiziqish", misol: "«Bitta multfilm — 1 soat»" },
];

export const TUR_MAP: Record<string, VideoTur> = Object.fromEntries(VIDEO_TURLAR.map((t) => [t.id, t]));

export function turOl(x: unknown): VideoTur | null {
  const s = String(x ?? "").trim().toLowerCase().replace(/[‘’'`]/g, "").replace(/[\s-]+/g, "_");
  if (!s) return null;
  if (TUR_MAP[s]) return TUR_MAP[s];
  const nom = VIDEO_TURLAR.find((t) => t.nom.toLowerCase().replace(/[‘’'`«»?]/g, "").replace(/[\s-]+/g, "_").startsWith(s));
  return nom ?? null;
}

// Erkin matndan tur taxmini (kalendar bandi nomi/izohi, egasining so'rovi)
const TAXMIN: Array<[RegExp, string]> = [
  [/texno[- ]?tarix/, "texno_tarix"], [/\btop[- ]?\d+|\btop[- ]ro.?yxat/, "top"], [/bilasizmi|fakt/, "faktlar"], [/\bmif\b|haqiqat/, "mif"],
  [/qanday ishlaydi|how .* works/, "qanday"], [/maslahat|qadamda|lifehack|layfxak/, "maslahat"], [/detektiv|sirli|mystery/, "sir"],
  [/vahima|qo.?rqinchli|horror/, "vahima"], [/masal|hikmat|parable/, "masal"], [/bolalar|kids|multfilm.*bola/, "bolalar"],
  [/integratsiya|reklama|mahsulot gag/, "integratsiya"], [/sahna ortidan|behind the scenes|bts/, "sahna"], [/seriya|epizod|\d+-qism/, "seriya"],
  [/tarix|history/, "tarix"], [/tushuntir|explainer/, "tushuntirish"], [/\btrend/, "trend"], [/ijtimoiy|muammo/, "ijtimoiy"], [/hikoya|story/, "hikoya"], [/skit|pov|kulgili/, "skit"],
];
export function turTaxmin(...matnlar: unknown[]): VideoTur | null {
  const t = matnlar.map((x) => String(x ?? "")).join(" ").toLowerCase();
  if (!t.trim()) return null;
  for (const [re, id] of TAXMIN) if (re.test(t)) return TUR_MAP[id];
  return null;
}

export const turFormatlar = (t: VideoTur): Format[] => [t.shorts ? "shorts" : null, t.uzun ? "uzun" : null].filter(Boolean) as Format[];
// Tur shu formatni qo'llamasa — qo'llaydiganiga o'tadi
export const turFormat = (t: VideoTur, f?: Format | null): Format => (f && t[f] ? f : t.shorts ? "shorts" : "uzun");
export function turSozlama(t: VideoTur, f?: Format | null) { const k = turFormat(t, f); return { format: k, ...(t[k] as FormatSozlama) }; }
const davom = (s: [number, number]) => (s[1] >= 120 ? `${Math.round(s[0] / 60)}–${Math.round(s[1] / 60)} daqiqa` : `${s[0]}–${s[1]} s`);
export const turUzunlik = (t: VideoTur, f?: Format | null) => davom(turSozlama(t, f).uzunlik);

// Dvigatel qatori (agent buyrug'i uchun): skill + janr
export function dvigatelQatori(t: VideoTur, f?: Format | null, real = false) {
  const s = turSozlama(t, f);
  if (real) return realDvigatelQatori(s.format === "uzun" ? "uzun" : "shorts") + ` · ritm va janr: ${s.janr || t.id}`;
  if (s.skill) return `Dvigatel: stickman · Skill ${s.skill} (u growkaz-stickman ustida ishlaydi)`;
  return s.dvigatel === "2d" ? `Dvigatel: 2d · Skill multijanr-short · useGenre('${s.janr}')` : `Dvigatel: stickman · Skill growkaz-stickman${s.format === "uzun" ? " (16:9)" : " (9:16)"}`;
}

// Agent buyrug'iga: aniq tur talabi
export function turTalabi(t: VideoTur, f?: Format | null, real = false) {
  const s = turSozlama(t, f);
  return [
    `VIDEO TURI: ${t.emoji} ${t.nom} (${t.id}) — ${t.qisqa}.`,
    `${dvigatelQatori(t, s.format, real)} · uzunlik ${davom(s.uzunlik)}.`,
    `Ssenariy formulasi: ${t.formula}.`,
    `Hook: ${t.hook}.`,
    `Maqsad metrikasi: ${t.maqsad}.`,
    t.ogoh ? `Cheklov: ${t.ogoh}.` : "",
  ].filter(Boolean).join("\n");
}

// Opus'ga katalog (qisqa): loyihada yoqilgan turlar, kerak bo'lsa formatga qarab saralangan
export function turlarRoyxati(ruxsat?: string[] | null, f?: Format | null) {
  const l = VIDEO_TURLAR.filter((t) => (!ruxsat?.length || ruxsat.includes(t.id)) && (!f || t[f]));
  return l.map((t) => `- ${t.id} — ${t.emoji} ${t.nom}: ${t.qisqa}. Formatlar: ${turFormatlar(t).map((k) => `${k} ${davom((t[k] as FormatSozlama).uzunlik)}`).join(", ")}. Formula: ${t.formula}.${t.ogoh ? ` Cheklov: ${t.ogoh}.` : ""}`).join("\n");
}

// Loyihada yoqilgan turlar (sozlama.turlar bo'sh — hammasi)
export const yoqilganTurlar = (sozlama: any): string[] => (Array.isArray(sozlama?.turlar) ? sozlama.turlar.filter((x: unknown) => TUR_MAP[String(x)]) : []);
