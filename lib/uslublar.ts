// Vizual uslublar katalogi (2026-11-21, egasi: «hammasini qo'sh»). Tur (lib/turlar.ts) — NIMA haqida va qanday tuzilma;
// uslub — QANDAY ko'rinish va qaysi dvigatelda yasaladi. Namuna rasmlar: public/uslub/<id>.jpg (bitta sahna, 10 uslub).
// Agent uchun ishlab chiqarish qo'llanmasi: bilim/uslublar.md, 2D to'plam: bilim/uslub-kit.js, Blender: bilim/blender-sahna.py,
// motion (HTML sahnalar + aralash videoni yig'ish): bilim/motion-kit.mjs.
// ARALASH (egasi, 2026-11-21): auditoriya bir xillikdan tez zerikadi — bitta videoda 3–5 uslub, har sahnaga mazmuniga mos uslub.
import type { Format } from "./format";
import { TUR_MAP, type VideoTur } from "./turlar";

export type UslubDvigatel = "2d" | "stickman" | "blender" | "motion" | "real";
export type Uslub = {
  id: string; nom: string; emoji: string; qisqa: string; dvigatel: UslubDvigatel;
  kit?: string;          // 2D: useUslub('<kit>') — bilim/uslub-kit.js
  janr?: string;         // 2D: majburiy janr (detektiv → mystery) yoki tur janri bo'lmasa standart
  majburiyJanr?: boolean;
  formatlar: Format[]; mos: string[]; tayyorlash: string; cheklov?: string; yangi?: boolean;
  qachon?: string;       // aralash videoda qaysi sahnaga qo'yiladi (mazmun belgisi)
};

import { realDvigatelQatori } from "./realmedia";
export { STANDART_VIZUAL, VIZUAL_NOM, vizualOl, realmi, ikkiDQatori } from "./realmedia";
export type { Vizual } from "./realmedia";

export const USLUBLAR: Uslub[] = [
  { id: "real", nom: "Real media", emoji: "📷", dvigatel: "real", formatlar: ["shorts", "uzun"],
    qisqa: "Haqiqiy surat va video (stok, arxiv, jamoat mulki film kadri) + ustida loyiha belgilari, sarlavha va subtitr — har loyihaning o'z uslubi (brendbuk §4)",
    mos: ["skit", "ijtimoiy", "seriya", "trend", "integratsiya", "maslahat", "faktlar", "mif", "bolalar", "qanday", "sir", "vahima", "tarix", "hikoya", "tushuntirish", "texno_tarix", "top", "sahna", "masal", "kino_sharh", "qonun"],
    tayyorlash: "bilim/loyihalar/<loyiha>/brendbuk.md §4 + vizual-tadqiqot-2026-11.md; namuna: bilim/media-kit/<loyiha>/kadr1.html va test-01/ (video.html + kadrlar.mjs + miks.py); media: bilim/media-kit/media.py stok/sget (STUDIYA_LOYIHA=<loyiha>)",
    cheklov: "2D multfilm, stickman, Blender va chizilgan qahramon ISHLATILMAYDI; har kadr real surat/video, chizma faqat ustida yoki kichik inset sifatida" },
  { id: "multfilm", nom: "2D multfilm", emoji: "🎨", dvigatel: "2d", janr: "comedy", formatlar: ["shorts"], qisqa: "Yorqin vektor multfilm, qalin kontur, iliq yorug'lik",
    mos: ["skit", "ijtimoiy", "seriya", "trend", "integratsiya", "maslahat", "faktlar", "mif", "bolalar", "qanday"], tayyorlash: "multijanr-short, odatdagi uslub" },
  { id: "detektiv", nom: "2D tungi detektiv", emoji: "🌙", dvigatel: "2d", janr: "mystery", majburiyJanr: true, formatlar: ["shorts"], qisqa: "Tungi ko'k, oy nuri, fonar konusi, sirli kayfiyat",
    mos: ["sir", "vahima", "mif", "tarix", "hikoya"], tayyorlash: "multijanr-short, useGenre('mystery')" },
  { id: "stickman", nom: "Stickman (kinematik)", emoji: "🕴", dvigatel: "stickman", formatlar: ["shorts", "uzun"], qisqa: "Kinematik chiziqli odamchalar, kontur nuri, katta yuz planlari, 3D va chizma kadrlari",
    mos: ["hikoya", "tushuntirish", "texno_tarix", "top", "ijtimoiy", "sahna", "qanday", "tarix", "sir"], tayyorlash: "growkaz-stickman (9:16 yoki 16:9, uzun ham)" },
  { id: "blender", nom: "Blender 3D", emoji: "🧸", dvigatel: "blender", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Hajmli o'yinchoqsimon 3D xona va qahramonlar, yumshoq yorug'lik, chuqurlik",
    mos: ["skit", "seriya", "bolalar", "integratsiya", "ijtimoiy"], tayyorlash: "Dialogli skit (Maktab ko'chasi qahramonlari) — shablon/studiya3d: epizod JSON → yasash.sh (egasi s3d.zip beradi). Boshqa sahnalar — bilim/blender-sahna.py: xona, buyumlar va qahramon primitivlari, har kadr — poza + kamera, 8–14 ta kalit kadr, keyin animatik() Ken Burns + o'tishlar bilan MP4",
    cheklov: "Bulutda har kadr ~1–4 daqiqa: qahramonlar uzluksiz harakatlanmaydi (kalit pozalar + kamera)" },
  { id: "diorama", nom: "Blender diorama (low-poly)", emoji: "🏠", dvigatel: "blender", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Xona maketi tepadan qiya, qirrali low-poly shakllar, izometrik kamera",
    mos: ["maslahat", "qanday", "sahna", "faktlar", "seriya", "skit"], tayyorlash: "bpy, lowpoly rejim, ortografik kamera; bulutda — kalit kadrlar + kamera aylanishi",
    cheklov: "Blender 3D bilan bir xil render cheklovi" },
  { id: "qogoz", nom: "Qog'oz kesma", emoji: "✂️", dvigatel: "2d", kit: "qogoz", janr: "kids", formatlar: ["shorts"], yangi: true, qisqa: "Qatlamli rangli qog'oz, har qatlam ostida soya, qog'oz donadorligi",
    mos: ["bolalar", "masal", "faktlar", "maslahat", "tarix", "qanday"], tayyorlash: "multijanr-short + useUslub('qogoz')" },
  { id: "akvarel", nom: "Akvarel + siyoh", emoji: "🖌", dvigatel: "2d", kit: "akvarel", janr: "parable", formatlar: ["shorts"], yangi: true, qisqa: "Kitob rasmi: suvli bo'yoq dog'lari, siyoh chiziqlari, qog'oz teksturasi",
    mos: ["masal", "tarix", "bolalar", "hikoya", "sir"], tayyorlash: "multijanr-short + useUslub('akvarel')", cheklov: "Filtr og'ir — render ~2 baravar sekin" },
  { id: "komiks", nom: "Komiks", emoji: "💥", dvigatel: "2d", kit: "komiks", janr: "comedy", formatlar: ["shorts"], yangi: true, qisqa: "Qalin qora kontur, to'yingan ranglar, halftone nuqtalar, nutq pufaklari",
    mos: ["skit", "seriya", "trend", "ijtimoiy", "integratsiya", "mif"], tayyorlash: "multijanr-short + useUslub('komiks')" },
  { id: "siluet", nom: "Siluet / soya teatri", emoji: "🏮", dvigatel: "2d", kit: "siluet", janr: "parable", formatlar: ["shorts"], yangi: true, qisqa: "Chiroq yorug'ida qora siluetlar, iliq gradient, yoritilgan eshik va derazalar",
    mos: ["masal", "tarix", "sir", "vahima", "hikoya"], tayyorlash: "multijanr-short + useUslub('siluet')", cheklov: "Yuz ifodasi ko'rinmaydi — hikoya harakat va siluet bilan aytiladi" },
  { id: "piksel", nom: "Piksel-art", emoji: "👾", dvigatel: "2d", kit: "piksel", janr: "tech", formatlar: ["shorts"], yangi: true, qisqa: "Retro o'yin: katta piksellar, cheklangan palitra, piksel shrift",
    mos: ["trend", "top", "qanday", "faktlar", "skit", "mif"], tayyorlash: "multijanr-short + useUslub('piksel')" },
  // ---- 2-to'plam: yasalish texnikasi boshqa (2026-11-21) ----
  { id: "kinetik", nom: "Kinetik tipografiya", emoji: "🔤", dvigatel: "motion", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Rasm yo'q — so'zlar ovoz ritmida otilib chiqadi, raqam sanaladi, zarb",
    mos: ["trend", "faktlar", "top", "mif", "maslahat", "integratsiya", "skit", "qonun", "til_dars", "kino_sharh"], qachon: "hook (birinchi 2–5 s), kuchli raqam yoki iqtibos, yakuniy chaqiriq", tayyorlash: "motion-kit sahna turi «kinetik» (qatorlar, uslub: outline/blok/sariq/oddiy/kichik, {raqam} hisoblagich)" },
  { id: "xarita", nom: "Xarita animatsiyasi", emoji: "🗺", dvigatel: "motion", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Globus, yo'l chizig'i o'sib boradi, shaharlar yonadi, kamera yaqinlashadi",
    mos: ["tarix", "texno_tarix", "sir", "hikoya", "faktlar", "tushuntirish", "top", "qonun"], qachon: "joy, yo'l, sayohat, davlat, «qayerda» savoli", tayyorlash: "motion-kit «xarita» (markaz, aylanish, yo'l [lon, lat, nom], ajrat — ISO raqam)" },
  { id: "infografika", nom: "Infografika", emoji: "📊", dvigatel: "motion", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Raqamlar aylanadi, ustunlar o'sadi, taqqoslash kartalari — faqat haqiqiy ma'lumot va manba",
    mos: ["faktlar", "top", "tushuntirish", "texno_tarix", "maslahat", "integratsiya", "qonun"], qachon: "raqam, taqqoslash, statistika, «qancha» savoli", tayyorlash: "motion-kit «infografika» (rejim taqqoslash yoki ustun); raqam to'qilmaydi, manba yoziladi" },
  { id: "chat", nom: "Chat-hikoya", emoji: "💬", dvigatel: "motion", formatlar: ["shorts"], yangi: true, qisqa: "Messenjer ekrani: xabarlar birma-bir, «yozmoqda…», o'z dizayni (brend UI emas)",
    mos: ["skit", "ijtimoiy", "hikoya", "seriya", "integratsiya", "trend", "til_dars", "qonun"], qachon: "dialog, yozishma, kutilmagan javob (punchline)", tayyorlash: "motion-kit «chat» (xabarlar: kim l/r, matn, vaqt; yozmoqda oraliqlari)" },
  { id: "taxta", nom: "Tergov taxtasi", emoji: "📌", dvigatel: "motion", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Probka taxta: eslatma, foto, gazeta, muhr, qizil ip — kamera taxta bo'ylab yuradi",
    mos: ["sir", "tarix", "vahima", "mif", "hikoya", "texno_tarix", "qonun", "kino_sharh"], qachon: "sana va voqealar zanjiri, sir, dalillar, «nima bo'ldi?»", tayyorlash: "motion-kit «taxta» (elementlar, iplar, kamera kalit nuqtalari); fotoga boshqa uslub kadri qo'yiladi" },
  { id: "demo", nom: "Mahsulot demo", emoji: "📱", dvigatel: "motion", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Haqiqiy ilova ekrani telefon maketida, lupa va bosish belgisi",
    mos: ["integratsiya", "qanday", "maslahat", "sahna"], qachon: "mahsulotni ko'rsatish (product CRM, EduFlow, Studiya OS), «qanday ishlaydi»", tayyorlash: "motion-kit «demo» (ekran — ilovaning haqiqiy skrinshoti, Playwright bilan olinadi)" },
  { id: "ilmiy3d", nom: "Ilmiy 3D", emoji: "🪐", dvigatel: "blender", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Realistik 3D: sayyoralar, inshootlar, asboblar, yulduzli osmon — Cycles",
    mos: ["faktlar", "tarix", "tushuntirish", "texno_tarix", "sir", "top", "qanday", "maslahat"], qachon: "kosmos, fan, qurilma yoki inshoot qanday ko'rinishi", tayyorlash: "bpy (Cycles) bilan sahna → 1–2 kadr (~1,5–3 daq/kadr) → motion-kit «rasm» sahnasi (Ken Burns, belgi, hisoblagich)", cheklov: "Bulutda harakatsiz kadr + kamera siljishi" },
  { id: "loy", nom: "Loy (claymation)", emoji: "🧱", dvigatel: "blender", formatlar: ["shorts", "uzun"], yangi: true, qisqa: "Plastilin 3D: barmoq izlari, qo'lda yasalgan notekislik, stop-motion 12 kadr/s",
    mos: ["skit", "bolalar", "integratsiya", "seriya", "ijtimoiy", "masal"], qachon: "qahramonlar sahnasi, hazil, reklama — iliq «qo'lda yasalgan» kayfiyat", tayyorlash: "bilim/blender-sahna.py --loy: har kadr poza + kamera → motion-kit «rasm» yoki animatik()", cheklov: "Kadr ~2 daq; uzluksiz animatsiya yo'q" },
];
export const USLUB_MAP: Record<string, Uslub> = Object.fromEntries(USLUBLAR.map((u) => [u.id, u]));
export const uslubRasm = (id: string) => `/uslub/${id}.jpg`;

export function uslubOl(x: unknown): Uslub | null {
  const s = String(x ?? "").trim().toLowerCase().replace(/[‘’'`]/g, "").replace(/[\s-]+/g, "_");
  if (!s) return null;
  if (USLUB_MAP[s]) return USLUB_MAP[s];
  const al: Record<string, string> = { "2d": "multfilm", multik: "multfilm", "3d": "blender", blender_3d: "blender", lowpoly: "diorama", low_poly: "diorama", qogoz_kesma: "qogoz", paper: "qogoz",
    watercolor: "akvarel", comic: "komiks", silhouette: "siluet", soya: "siluet", pixel: "piksel", piksel_art: "piksel", tungi_detektiv: "detektiv", stick: "stickman",
    map: "xarita", globus: "xarita", kinetic: "kinetik", typography: "kinetik", matn: "kinetik", infographic: "infografika", grafik: "infografika", data: "infografika",
    messenger: "chat", sms: "chat", board: "taxta", tergov: "taxta", product: "demo", ekran: "demo", ilmiy: "ilmiy3d", science: "ilmiy3d", kosmos: "ilmiy3d", clay: "loy", claymation: "loy", plastilin: "loy" };
  if (al[s]) return USLUB_MAP[al[s]];
  return USLUBLAR.find((u) => u.nom.toLowerCase().replace(/[‘’'`]/g, "").replace(/[\s-]+/g, "_").startsWith(s)) ?? null;
}

// 2D yo'li uchun loyihada yoqilgan uslublar («real» bu ro'yxatga kirmaydi — u alohida tanlov)
export const yoqilganUslublar = (sozlama: any): string[] => (Array.isArray(sozlama?.uslublar) ? sozlama.uslublar.filter((x: unknown) => USLUB_MAP[String(x)] && String(x) !== "real") : []);
export const USLUBLAR_2D = USLUBLAR.filter((u) => u.dvigatel !== "real");

// Uslub va formatni moslash: uslub formatni qo'llamasa — format egasining aniq tanlovi bo'lsa uslub olib tashlanadi,
// aks holda format uslubnikiga o'tadi (tur ham qo'llasa).
export function moslash(tur: VideoTur | null, uslub: Uslub | null, fmt: Format | null, fmtAniq: boolean): { fmt: Format | null; uslub: Uslub | null; izoh?: string } {
  if (!uslub || !fmt || uslub.formatlar.includes(fmt)) return { fmt, uslub };
  const alt = uslub.formatlar.find((f) => !tur || tur[f]);
  if (!fmtAniq && alt) return { fmt: alt, uslub, izoh: `«${uslub.nom}» faqat ${alt === "shorts" ? "Shorts" : "uzun"} formatda — format moslandi` };
  return { fmt, uslub: null, izoh: `«${uslub.nom}» ${fmt === "uzun" ? "uzun (16:9)" : "Shorts"} formatni qo'llamaydi — uslub olib tashlandi (uzun uchun: Stickman yoki Blender)` };
}

// Dvigatel qatori (agent buyrug'i): uslub bo'lsa — uslub dvigateli; janr turdan (2D bo'lsa), yo'q bo'lsa uslubniki
export function uslubDvigatel(u: Uslub, tur: VideoTur | null, fmt: Format) {
  if (u.dvigatel === "real") return realDvigatelQatori(fmt);
  if (u.dvigatel === "motion") return `Dvigatel: motion · bilim/motion-kit.mjs · sahna turi «${u.id}» · ${fmt === "uzun" ? "1920×1080" : "1080×1920"}`;
  if (u.id === "ilmiy3d") return `Dvigatel: blender (Cycles, realistik) · kadrlar → bilim/motion-kit.mjs «rasm» sahnasi · ${fmt === "uzun" ? "1920×1080" : "1080×1920"}`;
  if (u.id === "loy") return `Dvigatel: blender · bilim/blender-sahna.py --loy · kadrlar → motion-kit «rasm» yoki animatik() 12 fps · ${fmt === "uzun" ? "1920×1080" : "1080×1920"}`;
  if (u.dvigatel === "stickman") return `Dvigatel: stickman · Skill growkaz-stickman (${fmt === "uzun" ? "16:9" : "9:16"})${tur && tur[fmt]?.skill ? ` · oqim ${tur[fmt]!.skill}` : ""}`;
  if (u.dvigatel === "blender") return `Dvigatel: blender · bilim/blender-sahna.py${u.id === "diorama" ? " (lowpoly rejim)" : ""} · ${fmt === "uzun" ? "1920×1080" : "1080×1920"} · bulutda kalit kadrlar + kamera harakati (bilim/uslublar.md)`;
  const tj = tur && tur.shorts?.dvigatel === "2d" ? tur.shorts.janr : undefined;
  const janr = u.majburiyJanr ? u.janr : tj || u.janr || "comedy";
  return `Dvigatel: 2d · Skill multijanr-short · useGenre('${janr}')${u.kit ? ` · useUslub('${u.kit}') (bilim/uslub-kit.js — web/uslub.js sifatida, index.html'da genres.js dan keyin)` : ""}`;
}

export function uslubTalabi(u: Uslub, tur: VideoTur | null, fmt: Format) {
  return [`VIZUAL USLUB: ${u.emoji} ${u.nom} (${u.id}) — ${u.qisqa}.`, uslubDvigatel(u, tur, fmt) + ".", `Tayyorlash: ${u.tayyorlash}.`, u.cheklov ? `Cheklov: ${u.cheklov}.` : ""].filter(Boolean).join("\n");
}

// Kadr/video buyrug'i uchun qisqa blok (dvigatel qatori alohida)
export const uslubQator = (u: Uslub) => `Vizual uslub: ${u.emoji} ${u.nom} (${u.id}) — ${u.qisqa}. Tayyorlash: ${u.tayyorlash}.${u.cheklov ? ` Cheklov: ${u.cheklov}.` : ""} Qo'llanma: bilim/uslublar.md`;

export function uslublarRoyxati(ruxsat?: string[] | null, fmt?: Format | null, tur?: VideoTur | null) {
  const l = USLUBLAR_2D.filter((u) => (!ruxsat?.length || ruxsat.includes(u.id)) && (!fmt || u.formatlar.includes(fmt)) && (!tur || u.formatlar.some((f) => tur[f])));
  return l.map((u) => `- ${u.id} — ${u.emoji} ${u.nom}: ${u.qisqa}.${u.qachon ? ` Qachon: ${u.qachon}.` : ""} Formatlar: ${u.formatlar.join("/")}. Mos turlar: ${u.mos.join(", ")}.${u.cheklov ? ` Cheklov: ${u.cheklov}.` : ""}`).join("\n");
}

// Tur uchun tavsiya etilgan uslublar (yoqilganlar orasidan)
export const turgaMos = (turId: string, ruxsat?: string[]) => USLUBLAR_2D.filter((u) => (!ruxsat?.length || ruxsat.includes(u.id)) && u.mos.includes(turId) && (!TUR_MAP[turId] || u.formatlar.some((f) => TUR_MAP[turId][f])));

// ---------------- ARALASH: bitta videoda bir nechta uslub (egasi, 2026-11-21) ----------------
// «Kanallarda doim bir xil narsa bo'lmasin — auditoriya bir xillikdan tez zerikadi»: har sahnaga mazmuniga mos uslub,
// video ichida 3–5 uslub, oxirgi videolardagi kombinatsiya takrorlanmaydi. Yig'ish — motion-kit (umumiy ovoz, subtitr, musiqa).
// motion-kit v2 MAVZULARI (egasi, 2026-11-21): butun videoning tekstura, shrift, rang va yorug'ligi.
// Har video boshqa mavzuda — oxirgi videolar mavzusi takrorlanmaydi (kanal bir xil ko'rinmasin).
export type Mavzu = { id: string; nom: string; qisqa: string; mos: string[] };
export const MAVZULAR: Mavzu[] = [
  { id: "arxiv", nom: "Eski arxiv", qisqa: "pergament, Cinzel + IM Fell, qizil/oltin, projektor chirog'i, muhrlar", mos: ["tarix", "texno_tarix", "sir", "masal", "hikoya", "mif"] },
  { id: "neon", nom: "Neon duotone", qisqa: "qora fon, Inter 900, yashil/qizil nur, glitch, tez zarbli ritm", mos: ["trend", "faktlar", "top", "vahima", "texno_tarix", "integratsiya", "kino_sharh", "qonun"] },
  { id: "kolaj", nom: "Kolaj / skrapbuk", qisqa: "karton, Anton + Permanent Marker, kesib olingan rasmlar, jalyuzi soyasi", mos: ["skit", "ijtimoiy", "trend", "maslahat", "seriya", "integratsiya", "til_dars"] },
  { id: "editorial", nom: "Editorial jurnal", qisqa: "kulrang qog'oz, Playfair + Inter, oltin/limon aksent, toza joylashuv", mos: ["tushuntirish", "qanday", "maslahat", "faktlar", "integratsiya", "sahna", "qonun", "til_dars"] },
  { id: "kino", nom: "Kino", qisqa: "qora, Inter, sariq/pushti light leak, keng kadrlar, sekinroq ritm", mos: ["hikoya", "sir", "vahima", "tarix", "seriya", "bolalar", "kino_sharh"] },
  { id: "chizma", nom: "Chizma (blueprint)", qisqa: "to'q ko'k chizma qog'ozi, katak to'r, Oswald + Inter, to'q sariq/och ko'k aksent, o'lcham chiziqlari", mos: ["tushuntirish", "qanday", "maslahat", "faktlar", "mif", "top"] },
];
export const mavzuOl = (x: unknown) => MAVZULAR.find((m) => m.id === String(x ?? "").toLowerCase().trim()) ?? null;
// Tanlov: taklif qilingan (Opus) mavzu oxirgi 2 videoda bo'lmasa — o'sha; aks holda oxirgi 3 tasida yo'q, turga mos birinchisi; bo'lmasa eng eski ishlatilgan.
// ruxsat — loyihada yoqilgan mavzular (sozlama.mavzular); bo'sh — hammasi
export function mavzuTanla(oxirgi: string[], taklif?: unknown, tur?: string | null, ruxsat?: string[] | null): Mavzu {
  const R = ruxsat?.length ? MAVZULAR.filter((m) => ruxsat.includes(m.id)) : MAVZULAR;
  const t = mavzuOl(taklif);
  if (t && R.includes(t) && !oxirgi.slice(0, 2).includes(t.id)) return t;
  const yangi = R.filter((m) => !oxirgi.slice(0, Math.min(3, R.length - 1)).includes(m.id));
  const tanla = yangi.find((m) => tur && m.mos.includes(tur)) ?? yangi[0];
  if (tanla) return tanla;
  // eng uzoq vaqt ishlatilmagani (oxirgi ishlatilgan joyi eng uzoq)
  const yosh = (id: string) => (oxirgi.indexOf(id) < 0 ? 1e9 : oxirgi.indexOf(id));
  return [...R].sort((a, b) => yosh(b.id) - yosh(a.id))[0];
}
export const mavzularRoyxati = () => MAVZULAR.map((m) => `- ${m.id} — ${m.nom}: ${m.qisqa}`).join("\n");
// Video buyrug'idagi sifat talabi (bilim/video-sifat.md)
export function motionSifat(m: Mavzu, oxirgi: string[]) {
  return `MOTION-KIT v2 · MAVZU: "${m.id}" (${m.nom} — ${m.qisqa})${oxirgi.length ? `; oxirgi videolar mavzusi: ${oxirgi.join(", ")} — takrorlanmadi` : ""}. video.json ildizida "mavzu":"${m.id}", "subtitr_uslub":"kinetik". SIFAT (bilim/video-sifat.md — majburiy): kadr 1,5–3 s (40 s da 13–18 kadr), har kadrda kamera harakati, «kompozitsiya» qatlamlari, matn iyerarxiyasi (bir iborada 2–3 o'lcham, kalit so'z rangli/markerli, so'zlar aytilganda animatsiya bilan), har 3–4 kadrda teg/muhr/doira/strelka, o'tishlar asosan kesish + whoosh, burilishda flash/zoom/doira/whip. Namuna generator: bilim/namuna-motion-v2.py. QA: --varaq (matn chetga chiqmaydi, mayda emas) → tuzat → to'liq render.`;
}

export const ARALASH = "aralash";
export const aralashmi = (x: unknown) => String(x ?? "").toLowerCase() === ARALASH;
export const uslublarOl = (x: unknown): Uslub[] => (Array.isArray(x) ? x.map(uslubOl).filter((u): u is Uslub => !!u) : []).filter((u, i, a) => a.findIndex((v) => v.id === u.id) === i);

export function aralashTalabi(ruxsat: string[] | null, fmt: Format | null, tur: VideoTur | null, oxirgi: string[][] = [], oxirgiMavzu: string[] = []) {
  const ro = uslublarRoyxati(ruxsat, fmt, tur);
  return [
    `VIZUAL USLUB — ARALASH (egasi qoidasi): auditoriya bir xillikdan tez zerikadi, shuning uchun har video ichida 3–5 xil uslub. Har sahnaga MAZMUNIGA mos uslub tanla (joy/yo'l → xarita, raqam/taqqoslash → infografika, sana va dalillar → taxta, dialog → chat yoki multfilm/loy, hook va yakun → kinetik, inshoot/kosmos → ilmiy3d, mahsulot → demo). Uslub har 4–10 s da almashadi; bitta uslub ketma-ket ikki sahnada bo'lmasin (davomi bundan mustasno).`,
    `Variantlar bir-biridan uslub kombinatsiyasi bilan ham farq qilsin.${oxirgi.length ? ` Oxirgi videolar kombinatsiyalari — TAKRORLAMA: ${oxirgi.map((l) => l.join("+")).join("; ")}.` : ""}`,
    `Ssenariy matnida har sahna boshida [uslub: id] yoz. Natijada har variantda "uslub":"aralash" va "uslublar":["kinetik","xarita",...] (sahnalar tartibida, takrorsiz).`,
    `MAVZU (butun video ko'rinishi, motion-kit v2): har variantga ssenariy ohangiga mos bittasini tanla va "mavzu":"id" deb yoz; variantlar mavzusi har xil bo'lsin.${oxirgiMavzu.length ? ` Oxirgi videolar mavzusi — TAKRORLAMA: ${oxirgiMavzu.join(", ")}.` : ""}\n${mavzularRoyxati()}`,
    `Yig'ish: bilim/motion-kit.mjs — bitta video.json, umumiy ovoz va subtitr; 2D/stickman/Blender sahnalari alohida yasalib, kit ichiga «klip» (video) yoki «rasm» (kadr) sahnasi bo'lib kiradi (bilim/uslublar.md «Aralash video»).`,
    `Mumkin uslublar:\n${ro}`,
  ].join("\n");
}

export function aralashDvigatel(l: Uslub[], tur: VideoTur | null, fmt: Format) {
  const q = l.map((u) => `${u.emoji} ${u.id} → ${u.dvigatel === "motion" ? "motion-kit «" + u.id + "»" : u.dvigatel === "blender" ? "Blender kadr → «rasm»" : u.dvigatel === "stickman" ? "growkaz-stickman klip → «klip»" : "multijanr-short klip" + (u.kit ? " (useUslub('" + u.kit + "'))" : "") + " → «klip»"}`).join("; ");
  return `Dvigatel: ARALASH (${l.length} uslub) · yig'ish bilim/motion-kit.mjs · ${fmt === "uzun" ? "1920×1080" : "1080×1920"} · sahnalar: ${q}`;
}
