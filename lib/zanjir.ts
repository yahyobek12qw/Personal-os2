import { APP_URL } from "./url";
// Video zanjiri (egasi qarori, 2026-11-21):
//   1) SSENARIY — har doim Claude Opus (agent): kamida 2 variant + bozor/trend izohi, loyiha xotirasiga tayanib.
//   2) TANLOV — egasi variant tanlaydi va fikrini aytadi (xotiraga yoziladi).
//   3) NAZORAT rejimi: KADR NAMUNASI (1–2 kadr) → egasi tasdiqlaydi → VIDEO → joylashni egasi tasdiqlaydi.
//      AVTONOM rejim: tanlovdan keyin darhol VIDEO → oxirida bitta «Joylash» tasdig'i.
//      TO'LIQ AVTONOM (2026-11-23): menejer reja va ssenariyni buyuradi, avtopilot (lib/avtopilot.ts) tavsiya qilingan
//      variantni o'zi tanlaydi, video tayyor bo'lgach loyiha akkauntlariga o'zi joylaydi; egasi Telegram'da xabar oladi va istalgan payt o'chiradi.
// Oddiy suhbat — Gemini; ssenariy va video bilan bog'liq muhim ish — faqat Opus.
import { q } from "./db";
import { FORMAT, formatOl, formatTaxmin, formatUzunlikdan, formatTalabi, type Format } from "./format";
import * as zernio from "./zernio";
import * as X from "./xotira";
import { claudeChaqir, kutishMatni } from "./chaqir";
import { TUR_MAP, turOl, turTalabi, turlarRoyxati, turSozlama, dvigatelQatori, yoqilganTurlar, type VideoTur } from "./turlar";
import { bilimQator, pasportQator } from "./loyihalar";
import { kontekstQator as uslubKontekst } from "./uslubKutubxona";
import { v3Qator, v3Tts, v3Ol, GAPIRING_MUALLIF } from "./uslubV3";
import { realmi, vizualOl, ikkiDQatori, VIZUAL_NOM, STANDART_VIZUAL, type Vizual, USLUB_MAP, uslubOl, uslubTalabi, uslubQator, uslublarRoyxati, uslubDvigatel, yoqilganUslublar, moslash, aralashmi, uslublarOl, aralashTalabi, aralashDvigatel, mavzuTanla, motionSifat, type Uslub } from "./uslublar";

const API = `${APP_URL}/api/os`;
const agentApi = (amal: string, misol: string) => `curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" -d '${misol}'  # ${amal}`;

export type Rejim = "nazorat" | "avtonom" | "toliq";
export const REJIMLAR: Rejim[] = ["nazorat", "avtonom", "toliq"];
export const rejimNorm = (x: unknown): Rejim => (REJIMLAR.includes(x as Rejim) ? (x as Rejim) : "nazorat");
// Kadr namunasi bosqichisiz (darhol video): avtonom va to'liq avtonom
export const avtonommi = (r: unknown) => r === "avtonom" || r === "toliq";
export async function rejimOl(brendId: number | null, berilgan?: unknown): Promise<Rejim> {
  if (REJIMLAR.includes(berilgan as Rejim)) return berilgan as Rejim;
  if (!brendId) return "nazorat";
  const s = (await X.profilOl(brendId)).sozlama || {};
  return rejimNorm(s.rejim);
}

export async function brendTop(brend: number | string | null | undefined) {
  const l = await zernio.brendlar();
  if (typeof brend === "number" || /^\d+$/.test(String(brend ?? ""))) return l.find((b) => b.id === Number(brend)) ?? null;
  const n = String(brend ?? "").trim().toLowerCase();
  if (!n) return l.length === 1 ? l[0] : null;
  return l.find((b) => b.nom.toLowerCase() === n) ?? l.find((b) => b.nom.toLowerCase().includes(n) || n.includes(b.nom.toLowerCase())) ?? null;
}

export async function navbat(x: { tur: string; bosqich: string; buyruq: string; brend: number; rejim: Rejim; suhbat?: string | null; ota?: number | null; kontent?: string | null; zanjir?: unknown; taxmin: number }) {
  await X.jadval();
  await q(`alter table agent_vazifalar add column if not exists zanjir jsonb`).catch(() => {});
  const r = await q(`insert into agent_vazifalar (loyiha, tur, buyruq, holat, taxmin_daq, brend_id, rejim, bosqich, suhbat_id, ota_id, kontent_id, zanjir)
                     values ('studiya', $1, $2, 'navbatda', $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
    [x.tur, x.buyruq.slice(0, 30000), x.taxmin, x.brend, x.rejim, x.bosqich, x.suhbat ?? null, x.ota ?? null, x.kontent ?? null, x.zanjir ? JSON.stringify(x.zanjir) : null]);
  await claudeChaqir(x.bosqich, x.tur === "video" ? "video" : "tahlil", x.bosqich);
  return r[0].id as number;
}

// Dvigatel qatori: vizual uslub shu formatni qo'llasa — uslub dvigateli (janr turdan); keyin tur; aks holda eski qoida (2d / stickman, uzun → stickman)
function dvigatel(s: any, fmt: Format): { qator: string; dv: string; tur: VideoTur | null; uslub: Uslub | null; uslublar?: Uslub[] } {
  const t = turOl(s?.tur);
  if (realmi(s)) { const r = USLUB_MAP.real; return { qator: uslubDvigatel(r, t && t[fmt] ? t : null, fmt), dv: "real", tur: t, uslub: r }; }
  const d = dvigatel2d(s, fmt, t);
  return { ...d, qator: `${ikkiDQatori}\n${d.qator}` };
}
function dvigatel2d(s: any, fmt: Format, t: VideoTur | null): { qator: string; dv: string; tur: VideoTur | null; uslub: Uslub | null; uslublar?: Uslub[] } {
  const al = uslublarOl(s?.uslublar).filter((u) => u.dvigatel !== "real" && u.formatlar.includes(fmt));
  if ((aralashmi(s?.uslub) || al.length > 1) && al.length) return { qator: aralashDvigatel(al, t && t[fmt] ? t : null, fmt), dv: "aralash", tur: t, uslub: null, uslublar: al };
  const u0 = uslubOl(s?.uslub), u = u0 && u0.dvigatel !== "real" ? u0 : null;
  if (u && u.formatlar.includes(fmt)) return { qator: uslubDvigatel(u, t && t[fmt] ? t : null, fmt), dv: u.dvigatel, tur: t, uslub: u };
  const ogoh = u ? ` (uslub «${u.nom}» ${fmt === "uzun" ? "uzun 16:9" : "Shorts"} formatni qo'llamaydi — shu dvigatelda, rang va kayfiyatni saqla)` : "";
  if (t && t[fmt]) { const ts = turSozlama(t, fmt); return { qator: dvigatelQatori(t, fmt) + ogoh, dv: ts.dvigatel, tur: t, uslub: null }; }
  const dv = ["2d", "stickman", "blender"].includes(String(s?.dvigatel)) ? String(s.dvigatel) : fmt === "uzun" ? "stickman" : "avto";
  return { qator: `Dvigatel: ${dv}${dv === "2d" && fmt === "uzun" ? " (2D dvigatel 60 s gacha — uzun uchun stickman ishlat)" : ""}${ogoh}`, dv, tur: t, uslub: null };
}

// Oxirgi videolardagi uslub kombinatsiyalari (xilma-xillik uchun — takrorlanmasin)
async function oxirgiUslublar(brend: number): Promise<string[][]> {
  const r = await q(`select zanjir->'uslublar' u from agent_vazifalar where brend_id = $1 and tur = 'video' and jsonb_typeof(zanjir->'uslublar') = 'array' order by id desc limit 4`, [brend]).catch(() => []);
  return r.map((x: any) => (Array.isArray(x.u) ? x.u.map(String) : [])).filter((l: string[]) => l.length);
}

// Oxirgi videolar motion-kit mavzusi (yangisi birinchi) — har video boshqa mavzuda bo'lsin
async function oxirgiMavzular(brend: number): Promise<string[]> {
  const r = await q(`select zanjir->>'mavzu' m from agent_vazifalar where brend_id = $1 and tur = 'video' and zanjir ? 'mavzu' order by id desc limit 4`, [brend]).catch(() => []);
  return r.map((x: any) => String(x.m || "")).filter(Boolean);
}
// Motion-kit ishlatiladigan video (aralash yoki motion/blender uslubi) — mavzu va sifat qatori
const motionmi = (d: { dv: string; uslub: Uslub | null; uslublar?: Uslub[] }) => d.dv === "aralash" || d.uslub?.dvigatel === "motion" || ["ilmiy3d", "loy"].includes(d.uslub?.id ?? "");

// ---------------- 1. SSENARIY (Opus) ----------------
export async function ssenariyBuyurtma(a: { loyiha?: unknown; mavzu?: string; kontent_id?: string | null; rejim?: unknown; suhbat?: string | null; izoh?: string; talab?: string; oldingi_id?: number | null; soni?: number; format?: unknown; tur?: unknown; uslub?: unknown; vizual?: unknown }) {
  const b = await brendTop(a.loyiha as any);
  if (!b) { const l = await zernio.brendlar(); return { xato: `Loyiha tanlanmagan. Egasidan so'ra: qaysi loyiha uchun — ${l.map((x) => x.nom).join(", ")}?` }; }
  const rejim = await rejimOl(b.id, a.rejim);
  const kid = /^[0-9a-f-]{36}$/i.test(String(a.kontent_id || "")) ? String(a.kontent_id) : null;
  let reja: any = null;
  if (kid) reja = (await q(`select nom, izoh, platformalar, format, video_turi, uslub, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt from kontent_reja where id = $1`, [kid]).catch(() => q(`select nom, izoh, platformalar, format, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt from kontent_reja where id = $1`, [kid])))[0] ?? null;
  let oldingi = "";
  if (a.oldingi_id) { const o = (await q(`select natija->'ssenariylar' s from agent_vazifalar where id = $1`, [Number(a.oldingi_id)]))[0]; if (o?.s) oldingi = `\nOLDINGI VARIANTLAR (#${a.oldingi_id}) — egasi ma'qul ko'rmadi, butunlay boshqacha yondash:\n${(o.s as any[]).map((s, i) => `${i + 1}. ${s.nom} — ${s.maqsad || ""}`).join("\n")}`; }
  if (a.izoh) await X.yoz(b.id, "fikr", `Ssenariy so'rovi: ${a.izoh}`, "chat");
  const kontekst = await X.kontekst(b.id);
  const soni = Math.min(3, Math.max(2, Number(a.soni) || 2));
  const mavzu = String(a.mavzu || reja?.nom || "keyingi video").slice(0, 300);
  const takrorQ = await import("./takror").then((m) => m.takrorBlok(b.id, mavzu, reja?.izoh)).catch(() => "");
  // Format: egasi aytgan → kalendar bandi → band nomi/izohi → so'rov matni; aniqlanmasa — Opus har variantga o'zi yozadi
  let fmt: Format | null = formatOl(a.format) ?? formatOl(reja?.format) ?? formatTaxmin(reja?.nom, reja?.izoh) ?? formatTaxmin(a.mavzu, a.izoh);
  // Video turi: egasi aytgan → kalendar bandi. Tur bitta formatni qo'llasa — format o'sha bo'ladi.
  const sozlama = (await X.profilOl(b.id)).sozlama;
  const yoqilgan = yoqilganTurlar(sozlama);
  const tur: VideoTur | null = turOl(a.tur) ?? turOl(reja?.video_turi);
  if (tur && fmt && !tur[fmt]) fmt = tur.shorts ? "shorts" : "uzun";
  if (tur && !fmt && !(tur.shorts && tur.uzun)) fmt = tur.shorts ? "shorts" : "uzun";
  // Vizual uslub: egasi aytgan → kalendar bandi. Uslub formatni qo'llamasa — moslash (format aniq tanlangan bo'lsa uslub tushadi)
  const yoqilganU = yoqilganUslublar(sozlama);
  // Standart — ARALASH (egasi, 2026-11-21): bitta videoda 3–5 uslub; egasi aniq bitta uslubni tanlasa — shu uslub
  // Vizual: egasi tanlagan (chat boshida so'raladi) → aniq uslub → kalendar bandi → standart
  const u2d = (x: unknown) => aralashmi(x) || (!!uslubOl(x) && uslubOl(x)!.dvigatel !== "real");
  const vz: Vizual = vizualOl(a.vizual) ?? (u2d(a.uslub) ? "2d" : uslubOl(a.uslub)?.id === "real" ? "real" : null) ?? vizualOl(reja?.vizual) ?? (u2d(reja?.uslub) ? "2d" : null) ?? (sozlama?.vizual === "real" || sozlama?.vizual === "2d" ? sozlama.vizual : null) ?? STANDART_VIZUAL;
  const real = vz === "real";
  let uslub: Uslub | null = real ? USLUB_MAP.real : aralashmi(a.uslub) ? null : [uslubOl(a.uslub), uslubOl(reja?.uslub)].find((u) => u && u.dvigatel !== "real") ?? null;
  const fmtAniq = !!(formatOl(a.format) ?? formatOl(reja?.format));
  if (uslub && !fmt && uslub.formatlar.length === 1 && (!tur || tur[uslub.formatlar[0]])) fmt = uslub.formatlar[0];
  const mos = moslash(tur, uslub, fmt, fmtAniq); fmt = mos.fmt; uslub = mos.uslub;
  const uslubQ = rejim === "toliq" ? await toliqUslubQ(b.id, real) : uslub
    ? `${uslubTalabi(uslub, tur, fmt ?? uslub.formatlar[0])}\nDvigatel — uslubniki (tur dvigatelidan ustun), janr va formula — turniki. HAMMA variantlar shu uslubda — ssenariy ritmi va sahnalari shu uslubga mos (bilim/uslublar.md §4). Natijada har variantda "uslub":"${uslub.id}".`
    : aralashTalabi(yoqilganU, fmt, tur, await oxirgiUslublar(b.id), await oxirgiMavzular(b.id));
  const turQator = tur
    ? `${turTalabi(tur, fmt, real)}\nHAMMA variantlar shu turda — farqi mavzu, burchak, hook va qahramonda. Natijada har variantda "tur":"${tur.id}".`
    : `VIDEO TURLARI${yoqilgan.length ? " (egasi shu loyihada yoqqanlari — boshqasini tanlama)" : ""}:\n${turlarRoyxati(yoqilgan, fmt)}\nHar variant BOSHQA turda bo'lsin (xilma-xillik: egasi turlarni solishtiradi). Turni loyiha profili, «Turlar bo'yicha natija» va trendga qarab tanla; formula, uzunlik va dvigatel shu turniki. Natijada har variantda "tur": id.`;
  const fmtQator = fmt
    ? `${formatTalabi(fmt)} HAMMA variantlar shu formatda (egasi tanlagan/rejada belgilangan).`
    : `FORMAT aniqlanmagan: loyiha profili va mavzuga qarab har variantga o'zing tanla — "shorts" (${FORMAT.shorts.olcham}, ${FORMAT.shorts.uzunlik}) yoki "uzun" (${FORMAT.uzun.olcham}, ${FORMAT.uzun.uzunlik}). Egasi tanlashda almashtirishi mumkin.`;
  const buyruq = `Studiya OS chatidan SSENARIY: ${mavzu}
Loyiha: ${b.nom} (brend_id ${b.id}) · Rejim: ${rejim}${kid ? ` · Kontent ID: ${kid}` : ""}${reja ? `\nKalendar rejasi: ${reja.nom} — ${reja.sana || "sanasiz"} ${reja.vaqt || ""}, ${(reja.platformalar || []).join(", ")}${reja.izoh ? `; izoh: ${reja.izoh}` : ""}` : ""}${a.izoh ? `\nEgasining so'rovi: ${a.izoh}` : ""}${a.talab ? `\nNAZORATCHI oldingi variantlarni qaytardi — talablari (albatta bajar): ${String(a.talab).slice(0, 2000)}` : ""}${oldingi}

${fmtQator}
${takrorQ ? `\n${takrorQ}\n` : ""}
${turQator}

${uslubQ}

SSENARIY STANDARTI v3 (2026-11-30: o'zbek 3D formulasi — Makon Quruvchi, Tomchi, Bir Foiz tahlili; v2 qoidalari o'z kuchida) — AVVAL TO'LIQ O'QI va qat'iy amal qil: curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=ssenariy-v3.md"
MAVZU FAQAT DALIL BILAN (v3 §0): avval talab kartalarini o'qi — curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=loyihalar/talab-kartalari.md" — mavzu shu kartalardan (kalendar bandi boshqa mavzu bersa ham, unga eng yaqin karta burchagini ishlat) yoki kamida 2 ta mustaqil dalil bilan; har variantga "dalil":[{"manba","raqam"}] va "tur_v3" (ichida | notogri | tejash | qaysi | holat | bilim | masala) yoz. Kuchsiz turlar (mashhur bino tarixi, xorij qiziqishi, quruq ogohlantirish, alohida qoida/ball fakti) — yo'q.
ICHINI KO'RSAT (v3 9-qoida): asosiy kadr — buyum/tizimning ichi yoki kesimi (shaffof korpus, yer kesimi, mexanizm), raqam obyekt yonida; har variantga "ichi" (1 jumla) yoz. TUZILMA (v3 §4): hook 0–3 s (sizning narsangiz + raqam + xavf/foyda/paradoks; 2-gap — yo'qotish yoki ziddiyat) → isbot/hisob → ichi/qadamlar → ~60 % da «yana bir muhim narsa» → natija raqamda + vaziyatga bog'liq savol; uzunlik — loyiha formatida (v3 §6), Shorts 35–60 s, tushuntirish va masal 90 s gacha (v3 §6 ⭐⭐ 9-band).
Qisqasi: bitta tomoshabin + bitta xavf (pul/vaqt/jarima/sharmandalik) birinchi gapda; hook savol ochadi, javobni bermaydi; ABT (…, LEKIN …, SHUNING UCHUN …); kamida bitta manbali KASHFIYOT (tomoshabin bilmaydi); sifat emas — raqam; eskalatsiya; oxirida hook savoliga javob + bugun qilsa bo'ladigan harakat. Ovozda «Xato:», «Qoida:», «Narx:», «Bilasizmi?» kabi dars yorliqlari YO'Q. Kattalar auditoriyasi — bolalarcha ohang yo'q.
Har variantga 5 ta hook (har xil turdan) yoz, eng kuchlisini tanla; yuborishdan oldin o'zingni ssenariy-v3 §5 bo'yicha bahola — hook ≥ 8, kashfiyot ≥ 7, kattalar ≥ 8 bo'lmasa QAYTA YOZ.
SSENARIY HUNARI v4 (2026-11-30 — Loewenstein «information gap», Heath «Made to Stick» SUCCESs, Berger «Contagious» STEPPS, Parker–Stone «lekin/shuning uchun»; v3 ustiga, ziddiyatda v4 ustun) — AVVAL O'QI: curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=ssenariy-v4.md"
v4 MAJBURIY: (1) bitta katta savol 0–2 s da ochiladi, javob oxirgi 5 s da; (2) hook — kadr + ovoz (≤ 6 so'z) + ekran matni bitta narsani aytadi; (3) ssenariy avval BITLAR bo'lib yoziladi, har ikki bit orasi «lekin» yoki «shuning uchun/chunki» — «va keyin» bo'lsa bit o'chiriladi; (4) har 3–5 s yangi ma'lumot yoki mikro-savol (ma'lumotdan OLDIN savol); eng kuchli raqam/burilish 55–75 % nuqtada; (5) gap ≤ 8 so'z, raqam so'z bilan; (6) yechim (1 harakat) bilan tugaydi — faqat qo'rquv yo'q; (7) oxirgi gap birinchi savolga qaytadi (loop), izoh savoli shaxsiy; (8) HAR QATORGA OVOZ REJASI: rol/ohang/tezlik/pauza (v4 §7 jadvali) — video bosqichida bilim/media-kit/ovoz-rejissyor.py shu rejani bajaradi (bitta ohangda butun matnni o'qitish — YO'Q). v4 §10 tekshiruv ro'yxatidan 10 tadan kam «ha» — QAYTA YOZ.
FOYDA BIRINCHI (egasi 2026-12-01 — USTUN qoida, ssenariy-v3 §6 ⭐): mavzu tanlashdan OLDIN javob ber — (1) tomoshabin bu videodan qanday ANIQ bilim/ko'nikma/qaror yoki do'stga aytib beradigan fakt oladi; (2) uni qachon ishlatadi (ertaga yo'lda, xaridda, imtihonda, qurilishda, do'stiga aytganda). «Qiziq, lekin hayotda kerak emas» — yaroqsiz. Bilimni O'RGAT: qoida → ko'rgazmali misol → tomoshabin o'zi qo'llaydigan oxirgi gap. Mavzu — loyiha tavsifidagi seriyalardan (seriya nomi + № muqovada). Vizual zaif bo'lsa ham foyda kuchli bo'lsin. OLTIN SSENARIYLAR — daraja o'lchovi (o'qi, ko'chirma): curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=ssenariy-oltin.md" — har variant shu darajadan past bo'lmasin. EGASI NAMUNALARI QOLIPI (ssenariy-v3 §6 ⭐⭐) — majburiy: 5 hook formulasidan biri (tuzatish «ko'pchilik buni X deydi, aslida Y» / aybni burish / katta savol + kichik misol / yashirin kod / natija birinchi), «avval muammoni ko'raylik» (mexanizm ekranda), «lekin buning ham narxi bor», manba kartasi (qonun bandi yoki manba), «xullas, qoida oddiy: …», savol yoki A/B/C test, aniq kishiga ulashish («… do'stingizga yuboring»). Har variantga "foyda" va "qachon_ishlatadi" yoz.
8-QOIDA (egasi 2026-11-26: «video nima haqida ekanini tushunmadim»): mavzu — loyiha brendbukidagi AUDITORIYA o'zi izlaydigan savol (brendbukni o'qi: loyihalar/<loyiha>/brendbuk.md); asosiy dalil his qilinadigan birlikda (so'm, sm, litr, kg, daqiqa, jarima) — yiliga km, qadam kabi mavhum hosila hisob YO'Q (istisno: Multik «TASAVVUR QILING» — har katta raqam tanish narsaga aylantiriladi: litr → basseyn, km → Toshkent–Samarqand); sahna hayotdagidek (buyum o'z joyida). Har variantga "bir_jumla" (bu video nima haqida — ≤ 10 so'z) va "foyda" (ko'rgan odam nimani boshqacha qiladi) yoz — yoza olmasang, variant yaroqsiz. ssenariy-v3 dagi MISOLLARNI va raqobatchi videolaridagi sarlavha/hook/gaplarni ko'chirma (mavzu burchagi ham, raqamlar ham o'zingniki bo'lsin).

VAZIFA (faqat Opus): shu loyihaning keyingi videosi uchun aniq ${soni} ta BIR-BIRIDAN FARQ QILADIGAN ssenariy varianti tayyorla (ortiqcha variant yozma).
1. Pastdagi LOYIHA KONTEKSTINI o'qi: profil, eng ko'p ko'rilgan va zaif postlar, egasining tanlovlari, oldingi videolar. TIL, auditoriya, format, uzunlik, ovoz — shu loyihaniki (masalan, postlari ingliz tilida bo'lib ishlagan bo'lsa — ingliz tilida). Boshqa loyihaning mavzusi, mahsuloti yoki havolasi aralashmasin.
2. Trend: kontekstdagi «Trendlar» 7 kundan yangi bo'lsa — ularga tayan, WebSearch bilan faqat 1–2 ta aniq tekshiruv qil (sahifalarni to'liq o'qima). Eski yoki yo'q bo'lsa — shu nisha bo'yicha hozirgi holatni tekshir (oxirgi 2–4 hafta): ishlayotgan mavzular, hook usullari, raqobatchilar. Raqam to'qima, manbani ko'rsat.
3. Har variant: nom; maqsad (qaysi metrikani ko'taradi va nega); trend/bozor asosi; hook (birinchi 2 soniya); TO'LIQ ssenariy sahnalar bilan (vaqt · kadr tavsifi · hikoyachi/qahramon matni · ekrandagi yozuv · SFX); format ("shorts" yoki "uzun"); uzunlik (s) — HIKOYACHI matnining so'zlar sonidan hisobla (ingliz ≈2.4 so'z/s, o'zbek ≈2 so'z/s), sahna vaqtlaridan emas; uzun video uchun matn kamida ~750 so'z bo'lsin — mavzu yetmasa, kontekst va faktlar bilan kengaytir yoki Shorts tavsiya qil; so'zlar soni; tur (VIDEO TURLARI id); uslub (bitta uslub id yoki "aralash") va uslublar (sahnalar tartibida); ovoz (kim, qanday ohang); dvigatel (${real ? `"real" — barcha loyihalar real media; kadr tavsifida qaysi real surat/video (stok, arxiv, film parchasi) ishlatilishini yoz, chizilgan qahramon yo'q` : `uslubniki: "2d", "stickman", "blender", "motion" yoki "aralash"`}); xavf (nima ishlamasligi mumkin).
4. Oxirida "Tavsiyam": qaysi biri va nega — lekin tanlov egasiniki. Videoni BOSHLAMA.

NATIJA — {"amal":"natija","id":<shu vazifa>, ...}:
- "matn": markdown. Tartib: "### Bozor va trend holati" (3–6 qator + manbalar) → har variant "### 1. <nom>" (maqsad, trend asosi, hook, qisqa mazmun 3–5 qator) → "### Tavsiyam". To'liq ssenariy matnini bu yerga yozma — u "ssenariylar" ichida.
- "ssenariylar": [{"nom","tur":"${tur?.id || "faktlar"}","maqsad","trend","hook","hooklar":[{"tur":"narx|ogriq|teskari|natija|sir","matn":"…","tanlandi":true}],"abt":"… va …, LEKIN …, SHUNING UCHUN …","kashfiyot":"tomoshabin bilmaydigan narsa + manba","raqamlar":[{"qiymat":"…","manba":"… yoki hisob"}],"bir_jumla":"≤ 10 so'z","foyda":"1 jumla","tur_v3":"ichida|notogri|tejash|qaysi|holat|bilim|masala","qachon_ishlatadi":"1 jumla","dalil":[{"manba":"havola, post yoki talab kartasi (T-1)","raqam":"…"}],"ichi":"1 jumla: qaysi kesim yoki ichki ko'rinish","bitlar":[{"bog":"—|lekin|shuning uchun|chunki","matn":"bitta gap"}],"ovoz_rejasi":[{"matn":"qator","rol":"emotional|assistant|assistant_formal","ohang":"irritated|sceptical|curious|worried|hurried|calm|dictation|warm|friendly","tezlik":1.0,"pauza":0.25,"belgi":"hook|savol|…"}],"v4_tekshiruv":12,"oz_baho":{"hook":0,"kashfiyot":0,"aniqlik":0,"ziddiyat":0,"foyda":0,"kattalar":0},${rejim === "toliq" ? `"uslub":"yangi","uslub_goya":"1–2 jumla: shu variant uchun YANGI vizual va ovoz g'oyasi",` : `"uslub":"${uslub?.id || "aralash"}","uslublar":${JSON.stringify(uslub ? [uslub.id] : ["kinetik", "xarita", "infografika"])},`}"format":"shorts|uzun","uzunlik":45,"soz":110,"dvigatel":"${real ? "real" : "2d"}","vizual":"${vz}","ovoz","til","xavf","matn":"to'liq ssenariy"}] — aniq ${soni} ta.
${rejim === "toliq" ? `- TO'LIQ AVTONOM (egasi aralashmaydi): hook, video turi, mavzu, uzunlik va uslubni LOYIHA KONTEKSTIdagi «Saboqlar va natijalar» ([hook] [tur] [uslub] [mavzu] [uzunlik] [vaqt] teglari) va faol reja maqsadlari asosida tanla — ishlamagan narsa takrorlanmaydi, ishlagani kuchaytiriladi; har variantda bitta yangi gipoteza sina va "xavf"da yoz. Auditoriya portreti — profil va yillik rejada.\n` : ""}- "tavsiya": eng kuchli variant raqami (1 dan boshlab)${rejim === "toliq" ? " — TO'LIQ AVTONOM rejim: aynan shu variant egasi ko'rmasdan videoga ketadi, shuning uchun oxirigacha eng ko'p ushlab qoladigan, faktlari tekshirilgan, huquqiy xavfi yo'q variantni tanla" : ""}.
- "qisqa": 2 qator. "takliflar": [] (tanlov tugmalarini chat o'zi ko'rsatadi).${rejim === "toliq" ? `\n- TO'LIQ AVTONOM: natija yuborilgandan KEYIN zanjirni davom ettir (nazoratchi variantlarni tekshiradi, keyin namuna va video): ${agentApi("avtopilot", `{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)` : ""}
XOTIRA (natijadan oldin, shu loyiha uchun):
- ${agentApi("trend va xulosalar", `{"action":"xotiraYoz","brend_id":${b.id},"yozuvlar":[{"tur":"trend","matn":"<sana> — <trend, manba>"},{"tur":"saboq","matn":"<postlardan xulosa>"}]}`)}
- Profil bo'sh yoki 14 kundan eski bo'lsa: ${agentApi("profil", `{"action":"profilYoz","brend_id":${b.id},"profil":{"til":"","auditoriya":"","janr":"","format":"","uzunlik":"","ovoz":"","uslub":"","ishlagan":"","ishlamagan":""}}`)}
- Kerak bo'lsa yangilangan kontekst: {"action":"loyihaKontekst","brend_id":${b.id}}

--- LOYIHA KONTEKSTI (${new Date().toISOString().slice(0, 10)}) ---
${kontekst}`;
  const id = await navbat({ tur: "tahlil", bosqich: "ssenariy", buyruq, brend: b.id, rejim, suhbat: a.suhbat, kontent: kid, ota: a.oldingi_id ?? null, taxmin: 15, zanjir: { mavzu, izoh: a.izoh || null, format: fmt, tur: tur?.id ?? null, uslub: uslub?.id ?? "aralash", vizual: vz } });
  if (kid) await q(`update kontent_reja set holat = 'ssenariy', brend_id = coalesce(brend_id, $2), updated_at = now() where id = $1 and holat = 'goya'`, [kid, b.id]).catch(() => {});
  if (kid && tur) await q(`update kontent_reja set video_turi = $2 where id = $1 and video_turi is null`, [kid, tur.id]).catch(() => {});
  if (kid && uslub) await q(`update kontent_reja set uslub = $2 where id = $1 and uslub is null`, [kid, uslub.id]).catch(() => {});
  return { agent_id: id, brend_id: b.id, loyiha: b.nom, rejim, bosqich: "ssenariy", vizual: VIZUAL_NOM[vz], format: fmt ?? "variantlarda", tur: tur ? `${tur.emoji} ${tur.nom}` : "variantlarda", uslub: uslub ? `${uslub.emoji} ${uslub.nom}` : "aralash (sahnaga mos)", ...(mos.izoh ? { ogoh: mos.izoh } : {}), ...kutishMatni("matn") };
}

// ---------------- 2. TANLOV ----------------
export async function ssenariyTanla(a: { agent_id: number; raqam?: number | null; izoh?: string; suhbat?: string | null; format?: unknown }) {
  const v = (await q(`select id, brend_id, rejim, kontent_id, natija, zanjir, suhbat_id from agent_vazifalar where id = $1`, [Number(a.agent_id)]))[0];
  if (!v) return { xato: "Ssenariy vazifasi topilmadi" };
  const l: any[] = Array.isArray(v.natija?.ssenariylar) ? v.natija.ssenariylar : [];
  const i = Number(a.raqam) - 1;
  const s0 = l[i];
  if (!s0 && !a.izoh) return { xato: `Qaysi variant? 1–${l.length || 2} yoki fikringizni yozing.` };
  const fmt: Format = formatOl(a.format) ?? formatOl(s0?.format) ?? formatOl(v.zanjir?.format) ?? formatUzunlikdan(s0?.uzunlik) ?? "shorts";
  const tur = turOl(s0?.tur) ?? turOl(v.zanjir?.tur);
  const al = uslublarOl(s0?.uslublar).filter((u) => u.formatlar.includes(fmt));
  const aralash = (aralashmi(s0?.uslub) || al.length > 1) && al.length > 0;
  const uslub = aralash ? null : moslash(tur, uslubOl(s0?.uslub) ?? uslubOl(v.zanjir?.uslub), fmt, true).uslub;
  const vz: Vizual = vizualOl(v.zanjir?.vizual) ?? vizualOl(s0?.vizual) ?? (realmi(s0) ? "real" : "2d");
  const s = s0 ? (vz === "real" ? { ...s0, vizual: vz, format: fmt, tur: tur?.id ?? null, uslub: "real", uslublar: ["real"] } : { ...s0, vizual: vz, format: fmt, tur: tur?.id ?? null, uslub: aralash ? "aralash" : uslub?.id ?? null, uslublar: aralash ? al.map((u) => u.id) : uslub ? [uslub.id] : [] }) : null;
  const izoh = String(a.izoh || "").trim();
  const nomlar = l.map((x, k) => `${k + 1}) ${x.nom}`).join("; ");
  await X.yoz(v.brend_id, "tanlov", s ? `«${s.nom}» tanlandi, format: ${FORMAT[fmt].qisqa}${tur ? `, turi: ${tur.nom}` : ""}${aralash ? `, uslublar: ${al.map((u) => u.nom).join(" + ")}` : uslub ? `, uslubi: ${uslub.nom}` : ""} (variantlar: ${nomlar})${izoh ? `. Fikri: ${izoh}` : ""}` : `Variantlarning hech biri tanlanmadi. Fikri: ${izoh}`, "chat", v.id);
  if (!s) return ssenariyBuyurtma({ loyiha: v.brend_id, kontent_id: v.kontent_id, rejim: v.rejim, suhbat: a.suhbat ?? v.suhbat_id, izoh, oldingi_id: v.id, mavzu: v.zanjir?.mavzu, format: a.format ?? v.zanjir?.format, tur: v.zanjir?.tur, uslub: v.zanjir?.uslub, vizual: v.zanjir?.vizual });
  if (v.kontent_id) await q(`update kontent_reja set format = $2, video_turi = coalesce($3, video_turi), uslub = coalesce($4, uslub), updated_at = now() where id = $1`, [v.kontent_id, fmt, tur?.id ?? null, aralash ? "aralash" : uslub?.id ?? null]).catch(() => q(`update kontent_reja set format = $2, updated_at = now() where id = $1`, [v.kontent_id, fmt])).catch(() => {});
  const rejim: Rejim = rejimNorm(v.rejim);
  if (rejim === "nazorat") return kadrBuyurtma({ ota: v, s, izoh, suhbat: a.suhbat ?? v.suhbat_id });
  return videoNavbat({ brend: v.brend_id, ota: v.id, s, izoh, kontent: v.kontent_id, rejim, suhbat: a.suhbat ?? v.suhbat_id });
}

const ssenariyMatni = (s: any) => [`Nom: ${s.nom}`, s.tur && TUR_MAP[s.tur] ? `Turi: ${TUR_MAP[s.tur].emoji} ${TUR_MAP[s.tur].nom}` : "", Array.isArray(s.uslublar) && s.uslublar.length > 1 ? `Uslublar (aralash, sahnalar tartibida): ${s.uslublar.map((x: string) => (USLUB_MAP[x] ? `${USLUB_MAP[x].emoji} ${USLUB_MAP[x].nom}` : x)).join(" → ")}` : s.uslub && USLUB_MAP[s.uslub] ? `Uslubi: ${USLUB_MAP[s.uslub].emoji} ${USLUB_MAP[s.uslub].nom}` : "", s.format ? `Format: ${FORMAT[s.format as Format]?.qisqa || s.format}` : "", s.til ? `Til: ${s.til}` : "", s.uzunlik ? `Uzunlik: ~${s.uzunlik} s` : "", s.ovoz ? `Ovoz: ${s.ovoz}` : "", s.hook ? `Hook: ${s.hook}` : "", "", String(s.matn || "")].filter((x) => x !== null).join("\n");

// ---------------- 3a. KADR NAMUNASI (nazorat) ----------------
async function kadrBuyurtma(a: { ota: any; s: any; izoh: string; suhbat?: string | null }) {
  const b = await brendTop(a.ota.brend_id);
  const kf: Format = formatOl(a.s.format) ?? "shorts";
  const d = dvigatel(a.s, kf);
  const dv = d.dv === "stickman" || d.dv === "blender" ? d.dv : "2d";
  const buyruq = `Studiya OS chatidan KADR NAMUNA: ${a.s.nom}
Loyiha: ${b?.nom} (brend_id ${a.ota.brend_id}) · Rejim: nazorat · ${d.qator}${d.tur ? `\nVideo turi: ${d.tur.emoji} ${d.tur.nom} — ${d.tur.qisqa}` : ""}${d.uslub ? `\n${uslubQator(d.uslub)}` : ""}${d.uslublar ? `\nAralash: 2 ta kadr IKKI XIL uslubdan (hook sahnasi + boshqa uslubdagi sahna). ${d.uslublar.map(uslubQator).join(" | ")}` : ""}

VAZIFA (Opus): TO'LIQ VIDEO EMAS. Faqat 2 ta namunaviy kadr (${FORMAT[kf].olcham} — video aynan shu o'lchamda chiqadi): (1) hook — birinchi sahna; (2) asosiy sahnalardan biri (${d.dv === "real" ? "real kadr" : "qahramon, fon"}, ekrandagi yozuv/subtitr bilan). Videoda ishlatiladigan aynan shu dvigatel va uslubda chiz (${d.uslublar ? "har kadr o'z uslubining asbobida, motion-kit --kadr bilan ham bo'ladi" : d.uslub ? (d.dv === "real" ? "real media: bilim/media-kit/<loyiha>/kadr1.html namunasidek — haqiqiy surat yoki video kadri (media.py stok/sget, commons, arxiv) + brend belgilari, sarlavha, subtitr; HTML → node shot.mjs → PNG; chizilgan qahramon YO'Q" : `Dvigatel qatoridagi asbob, «${d.uslub.nom}» uslubi${dv === "blender" ? " — blender-sahna.py kadr(), --tez siz" : ""}`) : dv === "stickman" ? "Skill growkaz-stickman" : `Skill multijanr-short${d.tur && turSozlama(d.tur, kf).janr ? `, useGenre('${turSozlama(d.tur, kf).janr}')` : ""}`} — faqat kadr/still rejimi; ovoz, render, musiqa kerak emas). Egasi shu kadrlarga qarab «video shunday bo'ladimi» deb tasdiqlaydi — keyin video aynan shu ko'rinishda chiqishi kerak.
Kadrlarni o'zing ko'r va kamida 1 marta tuzat. Har birini Zernio media_get_media_presigned_url → curl PUT → publicUrl.
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"har kadr 1–2 qator (nima ko'rinadi, uslub, rang) + qolgan sahnalar qanday bo'lishi 2–3 qator","media_tur":"rasm","media_urls":["url1","url2"],"qisqa":"2 qator","takliflar":[]}

${v3Qator(b?.bilim, b?.nom) ? `${v3Qator(b?.bilim, b?.nom)}\nEgasi shu video uchun boshqacha (2D yoki aniq uslub) tanlagan bo'lsa — egasining tanlovi ustun; aks holda kadrlar shu uslubda.\n\n` : ""}TANLANGAN SSENARIY:
${ssenariyMatni(a.s)}
${a.izoh ? `\nEGASINING FIKRI (albatta hisobga ol):\n${a.izoh}` : ""}${await uslubKontekst(a.ota.brend_id, ["vizual", "matn", "montaj"]).then((x) => (x ? `\n\n${x}` : ""))}`;
  const id = await navbat({ tur: "tahlil", bosqich: "kadr", buyruq, brend: a.ota.brend_id, rejim: "nazorat", suhbat: a.suhbat, ota: a.ota.id, kontent: a.ota.kontent_id, taxmin: 20, zanjir: { ssenariy: a.s, izoh: a.izoh || null } });
  return { agent_id: id, brend_id: a.ota.brend_id, loyiha: b?.nom, rejim: "nazorat", bosqich: "kadr", ...kutishMatni("matn") };
}

// Kadrlar tasdiqlandi (yoki o'zgartirish so'raldi)
export async function kadrTasdiq(a: { agent_id: number; izoh?: string; qayta?: boolean; suhbat?: string | null }) {
  const v = (await q(`select id, brend_id, kontent_id, natija, zanjir, suhbat_id from agent_vazifalar where id = $1`, [Number(a.agent_id)]))[0];
  if (!v || !v.zanjir?.ssenariy) return { xato: "Kadr vazifasi topilmadi" };
  const izoh = String(a.izoh || "").trim();
  if (izoh) await X.yoz(v.brend_id, "fikr", `Kadrlar bo'yicha (${v.zanjir.ssenariy.nom}): ${izoh}`, "chat", v.id);
  if (a.qayta) return kadrBuyurtma({ ota: { ...v, id: v.id }, s: v.zanjir.ssenariy, izoh: [v.zanjir.izoh, izoh].filter(Boolean).join("\n"), suhbat: a.suhbat ?? v.suhbat_id });
  await X.yoz(v.brend_id, "tanlov", `Kadr uslubi tasdiqlandi: ${v.zanjir.ssenariy.nom}${izoh ? ` (${izoh})` : ""}`, "chat", v.id);
  return videoNavbat({ brend: v.brend_id, ota: v.id, s: v.zanjir.ssenariy, izoh: [v.zanjir.izoh, izoh].filter(Boolean).join("\n"), kontent: v.kontent_id, rejim: "nazorat", suhbat: a.suhbat ?? v.suhbat_id, kadrlar: { matn: v.natija?.matn, urls: v.natija?.media_urls } });
}

// Egasi o'zi yozgan ssenariy: nazorat rejimida avval kadr namunasi, avtonomda — darhol video
export async function ssenariydanDavom(a: { brend: number; s: any; izoh?: string; kontent?: string | null; rejim: Rejim; suhbat?: string | null }) {
  await X.yoz(a.brend, "tanlov", `Egasi o'z ssenariysini berdi: ${a.s.nom}`, "chat");
  if (a.rejim === "nazorat") return kadrBuyurtma({ ota: { id: null, brend_id: a.brend, kontent_id: a.kontent ?? null }, s: a.s, izoh: a.izoh || "", suhbat: a.suhbat });
  return videoNavbat({ brend: a.brend, s: a.s, izoh: a.izoh, kontent: a.kontent, rejim: a.rejim, suhbat: a.suhbat });
}

// ================= TO'LIQ AVTONOM: shablonsiz, bosqichli zanjir (egasi qarori, 2026-11-23) =================
//  ssenariy → [nazorat_ssenariy] → namuna (uslub kartasi + 2 kadr + to'liq ovoz) → [nazorat_namuna: kadr mezonlari + eshit.py]
//  → video (tasdiqlangan karta, kadr va ovoz bilan) + platformaga xos matnlar → [nazorat_video] → joylash.
// Kutubxona uslublari ARXIVDA — faqat ilhom; har video yangi, trendga tayangan uslubda.
const YANGI_USLUB = `SHABLONDAN CHIQISH (egasi talabi, 2026-11-23): eski video ko'rinishi «shablon» deb topildi. Uslublar kutubxonasi va media-kit/<loyiha>/kadr1.html, test-01 namunalari ARXIVDA — ulardan faqat TEXNIK quvur (TTS, miks, render, yuklash) olinadi; ko'rinishi (palitra, shrift, yorliqlar, joylashuv, ramkalar) NUSXALANMAYDI. Har video — YANGI uslub: shu nish va formatdagi hozirgi trendlarga tayangan matn animatsiyasi, kamera harakati, o'tishlar, effektlar, rang grading va ovoz ohangi. bilim/media-kit/montaj/ retseptlari — texnika g'ishtlari (speed ramp, crash zoom, parallax, glitch, kinetik matn…): ularni yangi kombinatsiyada ishlat, oxirgi 3 videoda ishlatilmagan kamida 1 ta texnika qo'sh.`;

async function oxirgiKartalar(brend: number, n = 6): Promise<string[]> {
  const r = await q(`select natija->'uslub_karta' k, to_char(created_at,'MM-DD') s from agent_vazifalar where brend_id = $1 and bosqich = 'namuna' and natija ? 'uslub_karta' order by id desc limit $2`, [brend, n]).catch(() => []);
  return r.map((x: any) => { const k = x.k || {}; const l = (v: unknown) => (Array.isArray(v) ? v.slice(0, 4).join(", ") : String(v || "")); return `${x.s} «${String(k.nom || "?").slice(0, 60)}» — ${String(k.goya || "").slice(0, 140)} | palitra: ${l(k.palitra)} | kamera: ${l(k.kamera)} | o'tishlar: ${l(k.otishlar)} | ovoz: ${typeof k.ovoz === "object" ? `${k.ovoz?.kim || ""} ${k.ovoz?.ohang || ""}` : String(k.ovoz || "")}`; });
}
// Pasport: v3 bo'lsa — eski brend shrift/ranglari va ovoz tavsifi o'rniga tasdiqlangan ovoz
function sozV3(soz: any, b: any) {
  const u = v3Ol(b?.bilim, b?.nom);
  return u ? { ...soz, brend: {}, ovoz: `${u.ovoz.tavsif} — ${u.ovoz.uslub}` } : soz;
}
// Uslubning o'zida 3D qahramon bo'lsa (Ingliz tili «Dialog 3D» — Kenney CC0), «qahramon YO'Q» deyilmaydi: aks holda
// agent yoki nazoratchi tasdiqlangan qahramonlarni qoidabuzarlik deb olib tashlaydi/qaytaradi (2026-11-28 audit).
const qahramonQoida = (vizual: string) => /qahramon/i.test(vizual)
  ? "AI yaratgan kadr YO'Q; qahramonlar — FAQAT uslubdagi 3D modellar (Kenney CC0), boshqa chizilgan/multfilm qahramon YO'Q"
  : "AI yaratgan kadr va chizilgan/multfilm qahramon YO'Q";
async function toliqUslubQ(brend: number, real: boolean): Promise<string> {
  const ok = await oxirgiKartalar(brend);
  const b = await brendTop(brend);
  const u = v3Ol(b?.bilim, b?.nom);
  if (u) return `${v3Qator(b?.bilim, b?.nom)}
Har variantda "uslub":"v3" va "uslub_goya" — shu TASDIQLANGAN uslub ichida bu video uchun kompozitsiya, kamera, o'tishlar va montaj texnikalari g'oyasi (oxirgi videolarni takrorlamaydi). Sahnalar shu uslubga mos yozilsin (${u.qisqa}).${ok.length ? `\nOXIRGI KARTALAR (kompozitsiya va texnikani takrorlama):\n${ok.map((x) => `- ${x}`).join("\n")}` : ""}`;
  return `${YANGI_USLUB}
Vizual: ${real ? "📷 REAL MEDIA (haqiqiy surat/video; chizilgan qahramon yo'q)" : "🎨 2D"} — bu loyiha tanlovi o'zgarmaydi, uslub esa har safar yangi.
Har variantda "uslub":"yangi" va "uslub_goya" — shu variant uchun yangi vizual + ovoz g'oyasi (trend manbasi bilan). Uslubni namuna bosqichida ishlab chiqaruvchi aniq kartaga aylantiradi, nazoratchi tekshiradi.${ok.length ? `\nOXIRGI USLUBLAR (takrorlama):\n${ok.map((x) => `- ${x}`).join("\n")}` : ""}`;
}

// Nazoratchi tanlagan variant → namuna bosqichi
export async function toliqTanla(a: { agent_id: number; raqam: number; tuzatish?: string; suhbat?: string | null }) {
  const v = (await q(`select id, brend_id, rejim, kontent_id, natija, zanjir, suhbat_id from agent_vazifalar where id = $1`, [Number(a.agent_id)]))[0];
  if (!v) return { xato: "Ssenariy vazifasi topilmadi" };
  const l: any[] = Array.isArray(v.natija?.ssenariylar) ? v.natija.ssenariylar : [];
  const s0 = l[Math.max(0, Math.min(l.length - 1, Number(a.raqam) - 1))];
  if (!s0) return { xato: "Variant yo'q" };
  const fmt: Format = formatOl(s0.format) ?? formatOl(v.zanjir?.format) ?? formatUzunlikdan(s0.uzunlik) ?? "shorts";
  const tur = turOl(s0.tur) ?? turOl(v.zanjir?.tur);
  const vz: Vizual = vizualOl(v.zanjir?.vizual) ?? vizualOl(s0.vizual) ?? (realmi(s0) ? "real" : "2d");
  const s = { ...s0, vizual: vz, format: fmt, tur: tur?.id ?? null, uslub: "yangi", uslublar: [] as string[] };
  await X.yoz(v.brend_id, "tanlov", `Nazoratchi «${s.nom}» variantini tanladi (format: ${FORMAT[fmt].qisqa}${tur ? `, turi: ${tur.nom}` : ""}; variantlar: ${l.map((x, k) => `${k + 1}) ${x.nom}`).join("; ")})${a.tuzatish ? `. Talab: ${String(a.tuzatish).slice(0, 300)}` : ""}`, "avtopilot", v.id);
  if (v.kontent_id) await q(`update kontent_reja set format = $2, video_turi = coalesce($3, video_turi), uslub = 'yangi', updated_at = now() where id = $1`, [v.kontent_id, fmt, tur?.id ?? null]).catch(() => {});
  return namunaBuyurtma({ ota: v, s, tuzatish: a.tuzatish || "", suhbat: a.suhbat ?? v.suhbat_id });
}

// NAMUNA: uslub kartasi + 2 kadr + to'liq ovoz (video EMAS) — nazoratchi egasi o'rnida tekshiradi
export type KadrT = { n: number; t: number; url: string };
async function kadrNamuna(x: { a: any; b: any; bid: number; fmt: Format; uz: boolean; ok: string[]; soz: any }) {
  const { a, b, bid, fmt, uz } = x;
  const o = a.oldingi || null;
  const tur = Number(a.kadr_tur || 0);
  const tuzat: Tuzat[] = Array.isArray(o?.tuzat) ? o.tuzat : [];
  const ovozQayta = Array.isArray(o?.qism) && o.qism.includes("ovoz");
  const papka = String(b?.bilim || "");
  const kit = papka === "qurilish-global" || papka === "qurilish-uz" ? "qurilish" : papka;
  const yuklash = "YUKLASH: Zernio media_get_media_presigned_url → curl PUT → publicUrl (har fayl uchun).";
  const kalit = `${"curl -s -H \"Authorization: Bearer agent:<STUDIYA_AGENT_KEY>\" \"${APP_URL}/api/bilim?f="}`;
  const asbob = `${kalit}media-kit/v4/kadrlar.py" -o kadrlar.py ; ${kalit}media-kit/v4/sahna.sh" -o sahna.sh ; ${kalit}media-kit/v4/ornat.sh" -o ornat.sh`;
  const umumiy = `${v3Qator(b?.bilim, b?.nom)}
${bilimQator(b?.bilim)}
${pasportQator(sozV3(x.soz, b), false)}`;
  let buyruq: string;
  if (tur > 0 && tuzat.length) {
    // KADR TUZATISH — faqat nazoratchi ko'rsatgan kadrlar
    const raqam = tuzat.map((t) => t.n).join(",");
    buyruq = `Studiya OS chatidan KADR TUZATISH: ${String(a.s.nom).slice(0, 110)} (${tur}-tur)
Loyiha: ${b?.nom} (brend_id ${bid}) · Rejim: toliq · Sen — ISHLAB CHIQARUVCHI. Nazoratchi 30 kadrdan FAQAT quyidagilarini qaytardi. Sahnani NOLDAN YASAMA, boshqa kadrlarga TEGMA, ssenariy va ovozni o'zgartirma${ovozQayta ? " (faqat ovoz ham qaytarilgan — pastga qara)" : ""}.
${formatTalabi(fmt)}

QAYTARILGAN KADRLAR:
${tuzat.map((t) => `#${t.n} (t=${t.t ?? t.n - 0.5}s): ${String(t.muammo || "").slice(0, 300)} → ${String(t.tuzatish || "").slice(0, 300)}`).join("\n")}

QADAMLAR:
1. ${asbob} ; export STUDIYA_AGENT_KEY=... ; ${o?.sahna_url ? `bash sahna.sh och "${o.sahna_url}" ${kit} "${o.ovoz_url || ""}"` : `bash ornat.sh ${kit} (oldingi sahna arxivi YO'Q — kit namunasini quyidagi tasdiqlangan kadrlarga AYNAN mos qilib qayta yig'ish RUXSAT etiladi; bu yangi dizayn emas)`} ; cd v4 ; (nohup python3 -m http.server 8766 >/dev/null 2>&1 &)${o?.sahna_url ? "" : `\nTASDIQLANGAN KADRLAR: ${(o?.kadrlar || []).slice(0, 60).map((k: any) => `#${k.n}@${k.t}s ${k.url}`).join(" , ").slice(0, 3000)}`}
2. Shu kadrlar vaqtiga tegishli KOD qismini tuzat (yorliq joyi, kamera kaliti, matn o'lchami…). O'zgarish faqat o'sha soniyalar atrofida bo'lsin; qo'shni kadrlar buzilmasin. npx esbuild … (README) bilan qayta yig'.
3. python3 ../kadrlar.py yasa render<x>.js ${o.davomiylik || 30} --faqat ${raqam} --chiq kadr30 → kadr30/tuzatilgan.jpg ni O'ZING ko'r: har talab bajarildimi? Qo'shni (±1) kadrlarni ham tekshir — buzilgan bo'lsa ularni ham --faqat ga qo'shib qayta render qil.
4. cd .. && bash sahna.sh joyla <shu vazifa id> ${bid} → yangi «sahna:N» (natijadagi sahna_url).${ovozQayta ? `
5. OVOZ ham qaytarilgan: faqat ko'rsatilgan gaplarni qayta yoz (ovoz-gapiring.py / Kokoro, o'sha ovoz va ohang), umumiy ovoz.wav ga almashtir; vaqtlar o'zgarsa sahnadagi S/VT ni moslab, butun 30 kadrni qayta render qil.` : ""}
${yuklash} Yuklanadi (Zernio): tuzatilgan kadrlar (kadr30/kNN.jpg), kadr30/varaq.jpg (yangilangan, hammasi), kadr30/tuzatilgan.jpg${ovozQayta ? ", ovoz.mp4" : ""}. sahna_url — 4-qadamdagi «sahna:N» (majburiy).
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Tuzatildi\\n- #N: nima qilindi …","media_tur":"rasm","media_urls":["<tuzatilgan.jpg>","<varaq.jpg>"],"kadrlar":[{"n":N,"t":T,"url":"<yangi kNN.jpg>"} — FAQAT qayta render qilinganlari],"varaq_url":"<varaq.jpg>","sahna_url":"<yangi sahna.tgz>","ovoz_url":"${ovozQayta ? "<yangi ovoz.mp4>" : o.ovoz_url || ""}","davomiylik":${o.davomiylik || 30},"tuzatildi":["#N — …"]}
Keyin: ${agentApi("avtopilot", `{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy; ishlamasa e'tibor berma — server zanjirni har soatda davom ettiradi)

${umumiy}

SSENARIY (o'zgarmaydi):
${ssenariyMatni({ ...a.s, format: fmt })}`;
  } else {
    buyruq = `Studiya OS chatidan KADRLAR: ${String(a.s.nom).slice(0, 110)}
Loyiha: ${b?.nom} (brend_id ${bid}) · Rejim: toliq · Sen — ISHLAB CHIQARUVCHI. Bu bosqichda VIDEO RENDER QILMA: sahnani to'liq yig', ovozni yoz va HAR SONIYADAN BITTA KADR (30 ta atrofida) chiqar. Nazoratchi har kadrni tekshiradi; o'tsa video AYNAN shu sahnadan render qilinadi (o'zgartirilmaydi). Qaytarsa — faqat ko'rsatilgan kadrlar tuzatiladi.
${formatTalabi(fmt)}

${umumiy}
${x.ok.length ? `OXIRGI VIDEOLAR (kompozitsiya va kamera yo'lini takrorlama):\n${x.ok.map((k) => `- ${k}`).join("\n")}\n` : ""}
QADAMLAR:
1. ${asbob} ; export STUDIYA_AGENT_KEY=... ; bash ornat.sh ${kit} ; cd v4 ; (nohup python3 -m http.server 8766 >/dev/null 2>&1 &)
2. OVOZ: ssenariydagi hikoyachi matni → ${v3Tts(b?.bilim, b?.nom, uz)}. Bitta fayl, 0-soniyadan, musiqasiz. Gap vaqtlarini ol (eshit.py yoki sukutlar) → sahnadagi S / VT massiviga.
3. SAHNA: kitning namuna filmini shu ssenariyga moslab tahrirla (README «Yangi videoda nima o'zgaradi»): hodisalar, kamera kalitlari, sarlavha/yorliqlar, raqamlar. Dunyo va modellar qayta yasalmaydi. MATN ZONASI (zona.js): sarlavha 288–620 px, obyekt 640–1430 px da butun, yorliq obyekt yonida, pastki 480 px bo'sh.
4. KADRLAR: python3 ../kadrlar.py yasa render<x>.js <davomiylik_s> --chiq kadr30 → kadr30/varaq.jpg (raqamli, qizil chiziqlar — matn zonasi chegarasi). O'ZING ko'r va kamida 1 marta tuzat: matn obyektni to'smaydimi, obyekt kesilmaganmi, yozuv o'qiladimi (≥ 44 px), raqam/fakt to'g'rimi, kamera 3 s dan ortiq qotmaydimi, hook kadri (#1–#2) skrollni to'xtatadimi.
5. OVOZNI ESHIT: python3 eshit.py --ovoz ovoz.wav --matn matn.txt --til ${uz ? "uz" : "en"} --json eshit.json — "xato" bo'lsa tuzat. ffmpeg bilan ovoz.mp4 (kadr30/k01.jpg + ovoz.wav).
6. cd .. && bash sahna.sh joyla <shu vazifa id> ${bid} → chiqqan «sahna:N» — NATIJADAGI sahna_url (Studiya OS bazasiga saqlanadi; Zernio'ga .tgz YUKLAMA). Bu bo'lmasa video sahnasiz qoladi.
${yuklash} Yuklanadi (Zernio): kadr30/varaq.jpg, har kadr kadr30/kNN.jpg, ovoz.mp4. sahna — 6-qadamdagi «sahna:N».
MAJBURIY maydonlar: kadrlar (har kadr {n,t,url}), sahna_url («sahna:N»), ovoz_url, davomiylik. Biri yo'q bo'lsa natija yuborma — tuzat.
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Sahna\\n…\\n### Kadrlar\\n…\\n### Ovoz (eshit.py)\\n…","media_tur":"rasm","media_urls":["<varaq.jpg>"],"varaq_url":"<varaq.jpg>","kadrlar":[{"n":1,"t":0.5,"url":"<k01.jpg>"},…],"sahna_url":"<sahna.tgz>","ovoz_url":"<ovoz.mp4>","vaqt":[{"s":1,"bosh":0.3,"oxir":2.9,"matn":"…"}],"davomiylik":<s>,"eshit":<eshit.json umumiy+mezonlar>,"uslub_karta":{"nom":"<qisqa nom>","goya":"1 jumla: kompozitsiya va kamera g'oyasi","kamera":["…"],"otishlar":["…"]}}
Keyin: ${agentApi("avtopilot", `{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy; ishlamasa e'tibor berma — server zanjirni har soatda davom ettiradi)
${a.tuzatish ? `\nNAZORATCHI TALABLARI (ssenariy bosqichidan — albatta bajar):\n${String(a.tuzatish).slice(0, 2000)}` : ""}

TANLANGAN SSENARIY:
${ssenariyMatni({ ...a.s, format: fmt })}${a.s.uslub_goya ? `\nG'oya (ssenariydan): ${a.s.uslub_goya}` : ""}`;
  }
  const id = await navbat({ tur: "video", bosqich: "namuna", buyruq, brend: bid, rejim: "toliq", suhbat: a.suhbat, ota: a.ota.id ?? null, kontent: a.ota.kontent_id ?? null, taxmin: tur > 0 ? 12 : 30,
    zanjir: { format: fmt, vizual: "2d", tur: a.s.tur ?? null, uslub: "v4", ssenariy: { ...a.s, format: fmt, matn: String(a.s.matn || "").slice(0, 8000) }, tuzatish: a.tuzatish || null, qayta_soni: a.qayta_soni ?? 0,
      kadr_rejim: true, kadr_tur: tur, ...(tur > 0 ? { oldingi_kadrlar: o?.kadrlar || [], oldingi_sahna: o?.sahna_url || null, oldingi_ovoz: o?.ovoz_url || null, oldingi_vaqt: o?.vaqt || null, davomiylik: o?.davomiylik || null, tuzat } : {}) } });
  if (a.ota.kontent_id) await q(`update kontent_reja set holat = 'ishlab_chiqarish', updated_at = now() where id = $1 and holat in ('goya','ssenariy')`, [a.ota.kontent_id]).catch(() => {});
  return { agent_id: id, brend_id: bid, loyiha: b?.nom, rejim: "toliq", bosqich: "namuna", format: FORMAT[fmt].qisqa, ...kutishMatni("matn") };
}
export type Tuzat = { n: number; t?: number; muammo?: string; tuzatish?: string };
export async function namunaBuyurtma(a: { ota: any; s: any; tuzatish?: string; suhbat?: string | null; oldingi?: { karta?: any; urls?: string[]; ovoz_url?: string; qism?: string[]; kadrlar?: KadrT[]; sahna_url?: string | null; vaqt?: any[] | null; tuzat?: Tuzat[]; davomiylik?: number | null } | null; qayta_soni?: number; kadr_tur?: number }) {
  const bid = Number(a.ota.brend_id);
  const b = await brendTop(bid);
  const soz = (await X.profilOl(bid)).sozlama || {};
  const pr = (await X.profilOl(bid)).profil || {};
  const fmt: Format = formatOl(a.s.format) ?? "shorts";
  const real = realmi(a.s);
  const til = String(a.s.til || pr.til || "").toLowerCase();
  const uz = /o'?zbek|uz/.test(til) && !/ingliz|engl/.test(til);
  const ok = await oxirgiKartalar(bid);
  const u3 = v3Ol(b?.bilim, b?.nom);
  // KADR DARVOZASI (egasi 2026-11-26): v4 loyihalarda namuna = 30 ta kadr (har soniya) + ovoz + saqlangan sahna kodi.
  // Nazoratchi har kadrni tekshiradi; qaytarsa — FAQAT o'sha kadrlar tuzatiladi (sahna noldan yasalmaydi). Video keyin
  // aynan shu sahnadan render qilinadi — qayta yasash va tokenga ketadigan aylanish kamayadi.
  if (u3?.v4) return kadrNamuna({ a, b, bid, fmt, uz, ok, soz });
  const qism = a.oldingi?.qism || [];
  const saqla = a.oldingi ? [!qism.includes("ovoz") && a.oldingi.ovoz_url ? `ovoz o'tdi — AYNAN shu faylni qayta yukla va ishlat: ${a.oldingi.ovoz_url}` : "", !qism.includes("kadr") && !qism.includes("uslub") && a.oldingi.urls?.length ? `kadrlar va uslub o'tdi — saqla: ${a.oldingi.urls.join(" , ")}` : ""].filter(Boolean).join("\n") : "";
  const buyruq = `Studiya OS chatidan NAMUNA: ${String(a.s.nom).slice(0, 120)}
Loyiha: ${b?.nom} (brend_id ${bid}) · Rejim: toliq · Sen — ISHLAB CHIQARUVCHI. Bu bosqichda TO'LIQ VIDEO YASAMA. Nazoratchi (egasi o'rnida) namunani tekshiradi; o'tsa, video aynan shu uslub, kadrlar va ovoz bilan yig'iladi.
${formatTalabi(fmt)}

${u3 ? v3Qator(b?.bilim, b?.nom) : YANGI_USLUB}
${ok.length ? `OXIRGI USLUB KARTALARI (${u3 ? "kompozitsiya va texnikani TAKRORLAMA — brend tili esa bir xil qoladi" : "bularni TAKRORLAMA — yangi karta ulardan aniq farq qilsin"}):\n${ok.map((x) => `- ${x}`).join("\n")}\n` : ""}Vizual: ${u3 ? `${u3.vizual} — tasdiqlangan «${u3.nom}» uslubi; ${qahramonQoida(u3.vizual)}` : real ? "📷 REAL MEDIA — haqiqiy surat/video (media.py, commons, arxiv, stok); AI chizgan yoki chizilgan qahramon YO'Q" : "🎨 2D — asbobni uslubga qarab tanla (motion-kit, uslub-kit, HTML/CSS + playwright, multijanr-short, growkaz-stickman)"}.
${bilimQator(b?.bilim)}
${pasportQator(sozV3(soz, b), real)}

QADAMLAR:
1. TREND (WebSearch 2–3 ta, oxirgi 2–4 hafta): shu nish va formatda hozir ishlayotgan vizual usullar — matn animatsiyasi, o'tishlar, kamera harakati, rang, ovoz ohangi. Manbani yoz.
2. USLUB KARTASI — ${u3 ? `loyihaning tasdiqlangan «${u3.nom}» uslubi asosida: palitra, shriftlar va grafik elementlar AYNAN o'sha (namuna kadrlarni yuklab ko'r); kartada shu videoning kompozitsiyasi, kamera harakati, o'tishlari, effektlari va real media tanlovi (trend 1-qadamdan — faqat texnika uchun)` : "yangi, trendga tayangan, loyiha nishasiga mos (qurilish — ishonch va aniqlik, multik/hikoya — sirli kinematografiya, til o'rganish — yorqin va o'qiladigan…; o'zing nishaga qarab hal qil)"}.
3. 2 TA KADR, aniq ${FORMAT[fmt].olcham} PNG: (1) hook kadri — videoning birinchi soniyasi; (2) asosiy sahnalardan biri, ekrandagi matn/subtitr bilan. Video aynan shu ko'rinishda chiqadi. Matn: Shorts'da yuqori 15% va pastki 25% ga matn qo'yma (platforma tugmalari), sarlavha ≥ 64 px, subtitr ≥ 48 px (1080 kenglikda), kontrast yuqori.
4. TO'LIQ OVOZ: ssenariydagi hikoyachi matni (ekrandagi yozuv va izohlarsiz) → TTS: ${u3 || uz ? v3Tts(b?.bilim, b?.nom, uz) : "inglizcha — Kokoro (bilim/media-kit/qurilish-global/test-01/en.py quvuri; ovozni kartadagi ohangga qarab tanla: am_michael, am_adam, bm_george, af_heart, bf_emma…)"}. Bitta fayl, videoning 0-soniyasidan boshlanadi, musiqasiz, −16 LUFS. Satr vaqtlari (s) yoz.
5. O'ZINGNI TEKSHIR: kadrlarni ko'r va kamida 1 marta tuzat. Ovozni eshit: ${"curl -s -H \"Authorization: Bearer agent:<STUDIYA_AGENT_KEY>\" \"${APP_URL}/api/bilim?f=media-kit/eshit.py\" -o eshit.py"} ; pip install faster-whisper ; python3 eshit.py --ovoz ovoz.wav --matn matn.txt --til ${uz ? "uz" : "en"} --json eshit.json — "xato" bo'lsa tuzat (temp, pauza, balandlik).
6. YUKLASH (Zernio media_get_media_presigned_url → curl PUT → publicUrl): 2 ta kadr PNG; ovoz — MP4 ko'rinishida (ffmpeg -loop 1 -i kadr1.png -i ovoz.wav -c:v libx264 -tune stillimage -pix_fmt yuv420p -c:a aac -b:a 160k -shortest ovoz.mp4).
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Uslub g'oyasi\\n...\\n### Kadrlar\\n...\\n### Ovoz (eshit.py)\\n...","media_tur":"rasm","media_urls":["kadr1","kadr2"],"ovoz_url":"<ovoz.mp4 publicUrl>","vaqt":[{"s":1,"bosh":0.3,"oxir":2.9,"matn":"..."}],"eshit":<eshit.json dan "umumiy" va "mezonlar">,"uslub_karta":{"nom":"","goya":"","trend_asos":["manba"],"palitra":["#hex"],"shrift":{"sarlavha":"","matn":"","olcham_px":0},"matn_animatsiya":"","kamera":[""],"otishlar":[""],"effektlar":[""],"ovoz":{"kim":"","tts":"","ohang":"","temp":""},"musiqa":"","ritm":"","nega_yangi":"","nishaga_mosligi":""},"qisqa":"2 qator","takliflar":[]}
Keyin: ${agentApi("avtopilot", `{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)
${saqla ? `\nOLDINGI NAMUNADAN:\n${saqla}` : ""}${a.oldingi?.karta ? `\nOLDINGI KARTA (nazoratchi qaytargan): ${JSON.stringify(a.oldingi.karta).slice(0, 1500)}` : ""}${a.tuzatish ? `\n\nNAZORATCHI TALABLARI (albatta bajar):\n${String(a.tuzatish).slice(0, 2500)}` : ""}

TANLANGAN SSENARIY:
${ssenariyMatni({ ...a.s, format: fmt })}${a.s.uslub_goya ? `\nUslub g'oyasi (ssenariydan): ${a.s.uslub_goya}` : ""}`;
  const id = await navbat({ tur: "video", bosqich: "namuna", buyruq, brend: bid, rejim: "toliq", suhbat: a.suhbat, ota: a.ota.id ?? null, kontent: a.ota.kontent_id ?? null, taxmin: 25,
    zanjir: { format: fmt, vizual: real ? "real" : "2d", tur: a.s.tur ?? null, uslub: "yangi", ssenariy: { ...a.s, format: fmt, matn: String(a.s.matn || "").slice(0, 8000) }, tuzatish: a.tuzatish || null, qayta_soni: a.qayta_soni ?? 0 } });
  if (a.ota.kontent_id) await q(`update kontent_reja set holat = 'ishlab_chiqarish', updated_at = now() where id = $1 and holat in ('goya','ssenariy')`, [a.ota.kontent_id]).catch(() => {});
  return { agent_id: id, brend_id: bid, loyiha: b?.nom, rejim: "toliq", bosqich: "namuna", format: FORMAT[fmt].qisqa, ...kutishMatni("matn") };
}

// Tasdiqlangan namuna → yakuniy video (to'liq avtonom)
export type Namuna = { karta?: any; urls?: string[]; ovoz_url?: string | null; vaqt?: any[] | null; matn?: string | null; kadrlar?: KadrT[] | null; sahna_url?: string | null; davomiylik?: number | null; qayta_sahna?: boolean;
  // Ssenariy nazoratida kiritilgan tuzatishlar (raqam/fakt) — ssenariy matnidan USTUN; video nazoratchisi shu bo'yicha tekshiradi
  ssenariy_tuzatish?: string | null };
// INSTAGRAM CAPTION (ssenariy-v3 §8, 2026-11-30 — Makon Quruvchi, Tomchi, Bir Foiz: caption = videoning to'liq mazmuni + savol + aniq kimga yuborish)
export const IG_CAPTION = "1-qator — hook (≤125 belgi, «ko'proq»dan oldin ko'rinadi, 0–1 emoji); bo'sh qator; videoning mazmuni matnda — 3–6 qisqa qator, raqamlar bilan, javob ham shu yerda (ovozsiz ko'rgan ham tushunsin); vaziyatga bog'liq savol + 👇; «📩 Buni <aniq kim — masalan boyleri tomayotgan> do'stingizga yuboring»; manba qatori (narx/qo'llanma, sana); «like bosing», «obuna bo'ling» yo'q";

async function toliqVideo(a: { brend: number; s: any; izoh?: string; kontent?: string | null; suhbat?: string | null; ota?: number | null; namuna: Namuna }) {
  const b = await brendTop(a.brend);
  const pr = (await X.profilOl(a.brend)).profil || {};
  const soz = (await X.profilOl(a.brend)).sozlama || {};
  const fmt: Format = formatOl(a.s.format) ?? formatUzunlikdan(a.s.uzunlik) ?? "shorts";
  const real = realmi(a.s);
  const til = String(a.s.til || pr.til || "loyiha postlari tilida");
  const plat = await zernio.akkauntlar(a.brend).then((l) => [...new Set(l.map((x: any) => String(x.platforma)).filter((p) => FORMAT[fmt].platformalar.includes(p) || p === "telegram"))]).catch(() => FORMAT[fmt].platformalar);
  const nm = a.namuna;
  const sh: Record<string, string> = {
    youtube: `"youtube":{"sarlavha":"≤70 belgi, asosiy kalit so'z boshida, qiziqish uyg'otadi, clickbait yolg'oni yo'q","tavsif":"2–4 qator: hook, nima bilib oladi, CTA (obuna/izoh savoli); oxirida 3 ta #hashtag","teglar":["5–8 ta qidiruv iborasi"]}`,
    instagram: `"instagram":{"caption":"${IG_CAPTION}","hashtaglar":["6–10 ta: 2 keng + 3–5 nish + 1 brend"]}`,
    tiktok: `"tiktok":{"caption":"≤150 belgi, savol yoki hook","hashtaglar":["3–5 ta"]}`,
    facebook: `"facebook":{"caption":"2–3 qator + CTA"}`,
    telegram: `"telegram":{"matn":"kanal posti: sarlavha qatori + 2–3 qator + savol"}`,
  };
  const papka = String(b?.bilim || "");
  const kit = papka === "qurilish-global" || papka === "qurilish-uz" ? "qurilish" : papka;
  // KADR DARVOZASIDAN O'TGAN: video sahna kodidan RENDER qilinadi — dizayn qayta o'ylanmaydi
  const renderQator = nm.sahna_url && nm.qayta_sahna ? `QAYTA RENDER REJIMI: oldingi video sahnasi saqlangan (${nm.sahna_url}) — kit namunasidan qayta YIG'MA.
1. ${"curl -s -H \"Authorization: Bearer agent:<STUDIYA_AGENT_KEY>\" \"${APP_URL}/api/bilim?f=media-kit/v4/sahna.sh\" -o sahna.sh"} (ornat.sh ham) ; bash sahna.sh och "${nm.sahna_url}" ${kit} "${nm.ovoz_url || ""}" ; cd v4 ; server 8766.
2. FAQAT pastdagi NAZORATCHI TALABLARI tegishli joylarini (soniyasi bo'yicha) shu sahna kodida tuzat; qolgan dizayn, matn, kompozitsiya va vaqtlar O'ZGARMAYDI. Tuzatilgan joylar kadrini kadrlar.py … --faqat bilan ko'r.
3. To'liq render (README 4-qadam, 30 fps) → ovoz-miks.py → video.mp4; kontakt varag'ida talablar bajarilganini tekshir.
4. cd .. && bash sahna.sh joyla <shu vazifa id> ${a.brend} → yangi «sahna:N» — NATIJADAGI sahna_url (keyingi qayta urinish shundan boshlaydi).`
    : nm.sahna_url ? `RENDER REJIMI (kadr darvozasi o'tdi): nazoratchi 30 ta kadrni tasdiqladi. Sahnani O'ZGARTIRMA — faqat render, miks va yuklash.
1. ${"curl -s -H \"Authorization: Bearer agent:<STUDIYA_AGENT_KEY>\" \"${APP_URL}/api/bilim?f=media-kit/v4/sahna.sh\" -o sahna.sh"} (ornat.sh ham) ; bash sahna.sh och "${nm.sahna_url}" ${kit} "${nm.ovoz_url || ""}" ; cd v4 ; server 8766.
2. To'liq render (README 4-qadam, 30 fps, 2 jarayon) → ovoz-miks.py (musiqa −23 dB, SFX ≤ 6, −14 LUFS) → video.mp4.
3. Tekshir: 3 ta tasdiqlangan kadr (masalan #1, #${Math.max(2, Math.round((nm.kadrlar?.length || 30) / 2))}, #${nm.kadrlar?.length || 30}) shu vaqtdagi video kadri bilan bir xilmi; harakat silliqmi (sakrash, qotish yo'q). Farq bo'lsa — renderni tuzat, sahna dizaynini emas.
TASDIQLANGAN KADRLAR: ${(nm.kadrlar || []).slice(0, 40).map((k) => `#${k.n}@${k.t}s ${k.url}`).join(" , ").slice(0, 3500)}`
    : (nm.kadrlar?.length || nm.urls?.length) ? `SAHNA ARXIVI YO'Q (oldingi bosqich saqlamagan): kit namunasidan sahnani nazoratchi tasdiqlagan kadrlarga AYNAN mos qilib qayta yig' — bu RUXSAT etilgan va yangi dizayn emas («noldan yasash taqiqi» bu holatga tegishli emas). Tasdiqlangan ovozni ishlat (pastdagi ovoz_url).
TASDIQLANGAN KADRLAR/VARAQ: ${[...(nm.kadrlar || []).slice(0, 60).map((k) => `#${k.n}@${k.t}s ${k.url}`), ...(nm.urls || [])].join(" , ").slice(0, 3500)}
Render'dan keyin: cd .. && bash sahna.sh joyla <shu vazifa id> ${a.brend} → «sahna:N» ni NATIJADAGI sahna_url ga yoz (nazoratchi qaytarsa, qayta urinish shu sahnadan boshlaydi).` : "";
  const buyruq = [
    `Studiya OS chatidan VIDEO: ${String(a.s.nom).slice(0, 120)}`,
    renderQator,
    `Loyiha: ${b?.nom} (brend_id ${a.brend}) · Rejim: toliq — TO'LIQ AVTONOM: nazoratchi ssenariy, uslub kartasi, kadrlar va ovozni tasdiqlagan. Endi shu namuna asosida yakuniy videoni yig'. Egasi ko'rmaydi; natijani yana nazoratchi tekshiradi, o'tsa o'zi joylanadi.`,
    `${formatTalabi(fmt)} Render AYNAN shu o'lchamda.`,
    v3Qator(b?.bilim, b?.nom) || YANGI_USLUB,
    `TASDIQLANGAN USLUB KARTASI — aynan shunga amal qil (palitra, shrift, matn animatsiyasi, kamera, o'tishlar, effektlar, ritm, musiqa): ${JSON.stringify(nm.karta || {}).slice(0, 3500)}`,
    nm.urls?.length ? `TASDIQLANGAN KADRLAR (ko'rinish, kompozitsiya, yozuv o'lchami aynan shunday): ${nm.urls.join(" , ")}` : "",
    nm.ovoz_url ? `TASDIQLANGAN OVOZ: ${nm.ovoz_url} (MP4 ichida) — yuklab, audio yo'lagini ol (ffmpeg -i ovoz.mp4 -vn -ac 1 -ar 48000 ovoz.wav) va AYNAN shuni ishlat: qayta yasama, tezligini o'zgartirma; u videoning 0-soniyasidan boshlanadi.${nm.vaqt?.length ? ` Satr vaqtlari: ${JSON.stringify(nm.vaqt).slice(0, 4000)}` : " Satr vaqtlari yo'q — eshit.py transkripti yoki sukutlardan ol."}` : "",
    `Vizual: ${v3Ol(b?.bilim, b?.nom) ? `${v3Ol(b?.bilim, b?.nom)!.vizual} — tasdiqlangan uslub; ${qahramonQoida(v3Ol(b?.bilim, b?.nom)!.vizual)}` : real ? "📷 REAL MEDIA — haqiqiy surat/video, chizilgan qahramon va AI kadr YO'Q" : "🎨 2D — kartaga mos asbob"}. Har 1.5–3 s da vizual o'zgarish (kesish, kamera harakati yoki matn animatsiyasi); kartadagi o'tishlar va effektlar haqiqatan ko'rinsin.`,
    bilimQator(b?.bilim), pasportQator(sozV3(soz, b), real),
    `Til: ${til}. Caption'ga murojaat havolalarini YOZMA. Boshqa loyiha mahsulotini aralashtirma.`,
    `MUSIQA va SFX: haqiqiy trek (Mixkit va h.k.; sintez emas), ovoz ostida −9…−12 dB, kartadagi kayfiyatda; o'tishlarda SFX.`,
    muqovaQadam(fmt, b?.bilim),
    `QA (qat'iy, kamida 1 marta tuzat): studiya-qa; kontakt varag'i (ffmpeg fps=1 tile) — o'zing ko'r; matn platforma tugmalari ostida qolmaydi; logotip va kiyim qoidalari; ovoz: python3 eshit.py --ovoz ovoz.wav --miks final.mp4 --matn matn.txt --til ${/ingliz|engl/i.test(til) ? "en" : "uz"} (bilim/media-kit/eshit.py) — "xato" yo'q. O'tmasa — natija YUBORMA, holat=xato + sabab. O'zing joylama.`,
    `NATIJAGA: "format":"${fmt}", "davomiylik":<s>, "muqova":"<URL>", "muqovalar":["<A>","<B>"], "sarlavha":"YouTube sarlavhasi", "caption":"Instagram caption — ${IG_CAPTION}; oxirida 6–10 heshteg", "xotira":"1 qator — video haqida (uslub nomi, ovoz, format, uzunlik)", "eshit":<eshit.json umumiy+mezonlar>, "matnlar":{${plat.map((p) => sh[p]).filter(Boolean).join(",")}} — har platforma o'z qoidasida, ${til} tilida, bir-birini so'zma-so'z takrorlamasin.`,
    `Natija yuborilgandan KEYIN: ${agentApi("avtopilot", `{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)`,
    a.izoh ? `NAZORATCHI TALABLARI (albatta bajar): ${String(a.izoh).slice(0, 2500)}` : "",
    "", "TASDIQLANGAN SSENARIY:", ssenariyMatni({ ...a.s, format: fmt }),
  ].filter((x) => x !== "").join("\n");
  const id = await navbat({ tur: "video", bosqich: "video", buyruq, brend: a.brend, rejim: "toliq", suhbat: a.suhbat, ota: a.ota ?? null, kontent: a.kontent ?? null, taxmin: 45,
    zanjir: { format: fmt, vizual: real ? "real" : "2d", tur: a.s.tur ?? null, uslub: "yangi", uslublar: [], namuna: nm, ssenariy: { nom: a.s.nom, til: a.s.til, uzunlik: a.s.uzunlik, hook: a.s.hook, matn: String(a.s.matn || "").slice(0, 8000), vizual: real ? "real" : "2d", format: fmt, tur: a.s.tur ?? null, uslub: "yangi", uslub_nom: nm.karta?.nom ?? null } } });
  if (a.kontent) await q(`update kontent_reja set holat = 'ishlab_chiqarish', updated_at = now() where id = $1 and holat in ('goya','ssenariy')`, [a.kontent]).catch(() => {});
  return { agent_id: id, brend_id: a.brend, loyiha: b?.nom, rejim: "toliq" as Rejim, bosqich: "video", format: FORMAT[fmt].qisqa, ...kutishMatni("video") };
}

// MUQOVA (egasi talabi, 2026-11-24): har video muqova bilan chiqadi — Instagram Reels muqovasi, YouTube (Shorts ham) thumbnail.
// Ikki variant: A — videoning o'z kadri (halol, real media qoidasiga mos), B — Cloudflare FLUX AI fon. Nazoratchi kuchlisini tanlaydi.
// MUQOVA v5 (egasi 2026-11-28: «Multik muqovasi yoqadi — qolganlarini qayta ishlash»): v4 kit loyihalarida Shorts muqovasi
// muqova5.js bilan (HTML + Chrome, muqova5.css — har loyihaning shrifti/rangi). Uzun video (16:9) — eski muqova.py.
const MUQOVA_V5 = new Set(["multik", "avtomobil", "qurilish-global", "qurilish-uz", "texnika", "ingliz-tili"]);
const SERIYA: Record<string, string> = { multik: "LAYFXAK 3D · NN", avtomobil: "AVTO IMTIHON · NN-KUN", "qurilish-global": "UY TEKSHIRUVI · NN", "qurilish-uz": "UY TEKSHIRUVI · NN", texnika: "<BUYUM> · TANLOV", "ingliz-tili": "INGLIZCHA · A2 · <VAZIYAT>" };
export function muqovaQadam(fmt: Format, papka?: string | null): string {
  if (fmt !== "uzun" && papka && MUQOVA_V5.has(papka)) return `MUQOVA v5 (har videoda shart — egasi 2026-11-28; andoza — Multik muqovasi): 2 variant yasa, o'zing ko'r va ikkalasini yukla.
- Asbob: v4 kit papkasida muqova5.js va muqova5.css (ornat.sh o'zi yuklaydi). Kit serveri (8766) ishlab turgan bo'lsa matnsiz kadrni o'zi oladi.
- A: cd v4 ; node muqova5.js --loyiha ${papka} --sahifa <kit sahifasi, masalan qg2.html> --t <hook obyekti eng yaxshi ko'ringan soniya> --yorliq "${SERIYA[papka]}" --sarlavha "<1-qator>|<*urg'u so'z*>|<3-qator ixtiyoriy>" --chip "<raqam/narx, ≤ 5 so'z, ixtiyoriy>" --chiqish muqova_a.jpg  (tayyor kadr bo'lsa: --fon kadr.jpg; buyum kichik bo'lsa: --zoom 1.4–1.9 --fokus x,y)
- Matn qoidasi: hookning savoli yoki va'dasi, o'zbekcha (‘ belgisi), jami ≤ 6 so'z, 2–3 qator, BITTA urg'u (*so'z*); yorliqda seriya nomi va raqami (obuna uchun). Ingliz tili: --sarlavha "*«inglizcha ibora»*|_«o'zbekcha ma'nosi»_".
- B: boshqa kadr/kompozitsiya (boshqa --t yoki --zoom) bilan muqova_b.jpg.
- O'zing ko'r (Read, 270 px kenglikda ham): sarlavha o'qiladimi, obyekt aniq va katta, matn obyektni to'smaydi. Ikkalasini Zernio presign → curl PUT bilan yukla. NATIJAGA: "muqova":"<eng yaxshisi URL>", "muqovalar":["<A URL>","<B URL>"].
- VIDEOGA BIRIKTIR: muqova A videoning birinchi 0.5 soniyasi USTIGA (vaqt chizig'i va ovoz siljimaydi): ffmpeg -y -i final.mp4 -i muqova_a.jpg -filter_complex "[1:v]scale=1080:1920,setsar=1[c];[0:v][c]overlay=0:0:enable='lt(t,0.5)'[v]" -map "[v]" -map 0:a -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a copy final_m.mp4 → yuklanadigan video shu.`;
  const ol = fmt === "uzun" ? "uzun" : "shorts";
  return `MUQOVA (har videoda shart — egasi talabi): 2 variant yasa, o'zing ko'r va ikkalasini yukla.
- Skript: curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=media-kit/muqova.py" -o muqova.py (Pillow; shriftlarni o'zi yuklaydi)
- A (real kadr): videodagi eng kuchli, matni kam kadr — ffmpeg -ss <soniya> -i final.mp4 -frames:v 1 -q:v 2 kadr.jpg (yoki shu sahnaning toza manba surati/videosi — yozuvsiz).
- B (AI fon, Cloudflare FLUX, kuniga 30 ta umumiy limit): curl -s -X POST ${APP_URL}/api/agent -H "Authorization: Bearer <NAVBAT API kaliti>" -H "Content-Type: application/json" -d '{"amal":"rasm","prompt":"<inglizcha: mavzuning asosiy predmeti/sahnasi, cinematic, dramatic light, vertical composition, empty space for headline, no text, no letters, no logos>","qadam":8}' | python3 -c "import sys,json,base64;d=json.load(sys.stdin);open('ai.jpg','wb').write(base64.b64decode(d['base64']))" — real odam yuzi yoki tarixiy voqeaning «surati» SO'RAMA (faqat predmet/atmosfera); xato bersa yoki limit tugasa — faqat A.
- Matn: python3 muqova.py --loyiha ${papka || "<papka>"} --fon <kadr.jpg|ai.jpg> --sarlavha "<2–5 so'z: hookning eng kuchli qismi>" --ikkinchi "<raqam yoki burilish, ixtiyoriy>" --yorliq "<brend tagi · NN>" --olcham ${ol} --chiqish muqova_a.jpg (B uchun muqova_b.jpg). Matn videoning birinchi soniyasidagi va'daga mos, aldamchi emas, YouTube sarlavhasini so'zma-so'z takrorlamaydi; o'zbekcha tutuq belgisi ‘.
- O'zing ko'r (Read, 270 px kenglikda ham): matn o'qiladimi, asosiy predmet matn ostida qolmaganmi. Ikkalasini Zernio presign → curl PUT bilan yukla. NATIJAGA: "muqova":"<eng yaxshisi URL>", "muqovalar":["<A URL>","<B URL>"].
- VIDEOGA BIRIKTIR (YouTube kanallar telefon bilan tasdiqlanmagan — YouTube muqovani videoning o'zidan oladi): muqova A ni videoning birinchi 0.5 soniyasi USTIGA qo'y — vaqt chizig'i va ovoz SILJIMAYDI, ovoz 0-soniyadan davom etadi, keyin hook kadriga o'tadi (A shu sahnaning o'z kadridan bo'lgani uchun o'tish silliq): ffmpeg -y -i final.mp4 -i muqova_a.jpg -filter_complex "[1:v]scale=${fmt === "uzun" ? "1920:1080" : "1080:1920"},setsar=1[c];[0:v][c]overlay=0:0:enable='lt(t,0.5)'[v]" -map "[v]" -map 0:a -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a copy final_m.mp4 → yuklanadigan video shu (final_m.mp4). Muqova matni hookning o'zi bo'lsin (tomoshabin feed'da 0.5 s shu kadrni ko'radi).`;
}

// ---------------- 3b/4. VIDEO ----------------
export async function videoNavbat(a: { brend: number; s: any; izoh?: string; kontent?: string | null; rejim: Rejim; suhbat?: string | null; ota?: number | null; kadrlar?: { matn?: string; urls?: string[] } | null; namuna?: Namuna | null }) {
  if (a.rejim === "toliq" && a.namuna) return toliqVideo({ ...a, namuna: a.namuna });
  const b = await brendTop(a.brend);
  const pr = (await X.profilOl(a.brend)).profil || {};
  const fmt: Format = formatOl(a.s.format) ?? formatUzunlikdan(a.s.uzunlik) ?? "shorts";
  const d = dvigatel(a.s, fmt);
  const om = motionmi(d) ? await oxirgiMavzular(a.brend) : [];
  const soz = (await X.profilOl(a.brend)).sozlama || {};
  const mr = soz.mavzular;
  const mv = motionmi(d) ? mavzuTanla(om, a.s.mavzu, d.tur?.id ?? a.s.tur, Array.isArray(mr) ? mr.map(String) : null) : null;
  const buyruq = [
    `Studiya OS chatidan VIDEO: ${String(a.s.nom).slice(0, 120)}`,
    d.qator, mv ? motionSifat(mv, om) : "", d.tur ? `Video turi: ${d.tur.emoji} ${d.tur.nom} — ${d.tur.formula}.${d.tur.ogoh ? ` Cheklov: ${d.tur.ogoh}.` : ""}` : "", d.uslub ? uslubQator(d.uslub) : "", d.uslublar ? `ARALASH VIDEO: har sahna ssenariydagi [uslub: id] bo'yicha; uslublar: ${d.uslublar.map(uslubQator).join(" | ")}. Yig'ish — bilim/motion-kit.mjs (bitta video.json, umumiy ovoz, kinetik subtitr, musiqa, o'tishlar — MAVZU qatoridagi qoida), boshqa dvigatel sahnalari «klip»/«rasm» bo'lib kiradi. QA: node motion-kit.mjs video.json --varaq — har uslub sahnasi ko'rinadi.` : "", a.s.uzunlik ? `Uzunlik: ~${a.s.uzunlik} s` : "",
    `${formatTalabi(fmt)} Render AYNAN shu o'lchamda${fmt === "uzun" ? " (Shorts emas; kadr namunalari vertikal bo'lsa ham uslubni saqlab 16:9 ga moslab chiz)" : ""}.`,
    `Ssenariy matni formatga to'g'ri kelmasa (${fmt === "uzun" ? "uzun video uchun ~750 so'zdan kam" : "Shorts uchun 60 s dan uzun"}) — mazmun, hook va uslubni saqlab ${fmt === "uzun" ? "kengaytir (kontekst, sabab, qo'shimcha faktlar)" : "qisqartir"} va natijada nima o'zgarganini 1 qatorda yoz. Aks holda matnni o'zgartirma.`,
    bilimQator(b?.bilim),
    v3Qator(b?.bilim, b?.nom) ? `${v3Qator(b?.bilim, b?.nom)}\nEgasi shu video uchun boshqacha (2D yoki aniq uslub) tanlagan bo'lsa — egasining tanlovi ustun; aks holda shu uslub. OVOZ (TTS): ${v3Tts(b?.bilim, b?.nom, !/ingliz|engl|^en/i.test(String(a.s.til || pr.til || "")))}` : "",
    pasportQator(v3Ol(b?.bilim, b?.nom) ? sozV3(soz, b) : soz, realmi(a.s)),
    await uslubKontekst(a.brend),
    `Loyiha: ${b?.nom}${b?.tavsif ? ` — ${String(b.tavsif).slice(0, 300)}` : ""}. Til: ${a.s.til || pr.til || "loyiha postlari tilida"}. Caption'ga murojaat havolalarini YOZMA — joylashda loyihaniki qo'shiladi. Boshqa loyiha mahsulotini aralashtirma.`,
    `Rejim: ${a.rejim}${a.rejim === "toliq" ? " — TO'LIQ AVTONOM: egasi videoni joylashdan oldin ko'rmaydi, natija yuborilgach Studiya OS uni o'zi loyiha akkauntlariga joylaydi. Sifat tekshiruvi (studiya-qa, kadrlar varag'i, ovoz sinxroni, matn platforma tugmalari ostida qolmasligi, logotip va kiyim qoidalari) qat'iy: kamida 1 marta tuzat; o'tmasa — natija YUBORMA, holat=xato + sabab. O'zing joylama. Natija yuborilgandan KEYIN joylashni boshlat: " + agentApi("avtopilot", `{"action":"avtopilot","majburiy":true}`) : a.rejim === "avtonom" ? " — sifatni o'zing tekshir (studiya-qa), kadrlar varag'ini ko'r, xatoni tuzat. Joylama: egasi bitta tugma bilan tasdiqlaydi." : " — egasi ssenariy va kadrlarni tasdiqlagan."}`,
    a.kadrlar?.urls?.length ? `TASDIQLANGAN KADR NAMUNALARI (uslub, qahramon, rang, kompozitsiya aynan shunday bo'lsin): ${a.kadrlar.urls.join(" , ")}\n${String(a.kadrlar.matn || "").slice(0, 1200)}` : "",
    a.izoh ? `EGASINING FIKRI (albatta hisobga ol): ${a.izoh}` : "",
    muqovaQadam(fmt, b?.bilim),
    `NATIJAGA qo'shimcha: "format":"${fmt}", "davomiylik":<soniya>, "muqova":"<URL>", "muqovalar":["<A>","<B>"], "sarlavha":"YouTube sarlavhasi (≤90 belgi, loyiha tilida)", "xotira":"1 qator — video haqida (til, ovoz, uslub, format, uzunlik)", "caption":"Instagram caption, loyiha tilida — ${IG_CAPTION}; oxirida 6–10 heshteg".`,
    "", "TASDIQLANGAN SSENARIY (faqat TTS uchun tinish; formatga mos bo'lmasa — yuqoridagi qoida):", ssenariyMatni({ ...a.s, format: fmt }),
  ].filter((x) => x !== "").join("\n");
  const id = await navbat({ tur: "video", bosqich: "video", buyruq, brend: a.brend, rejim: a.rejim, suhbat: a.suhbat, ota: a.ota ?? null, kontent: a.kontent ?? null, taxmin: 45, zanjir: { format: fmt, vizual: d.dv === "real" ? "real" : "2d", mavzu: mv?.id ?? null, tur: d.tur?.id ?? null, uslub: d.uslublar ? "aralash" : d.uslub?.id ?? null, uslublar: d.uslublar ? d.uslublar.map((u) => u.id) : d.uslub ? [d.uslub.id] : [], ssenariy: { nom: a.s.nom, til: a.s.til, uzunlik: a.s.uzunlik, mavzu: mv?.id ?? undefined, dvigatel: d.dv, vizual: d.dv === "real" ? "real" : "2d", format: fmt, tur: d.tur?.id ?? null, uslub: d.uslublar ? "aralash" : d.uslub?.id ?? null, uslublar: d.uslublar ? d.uslublar.map((u) => u.id) : undefined } } });
  if (a.kontent) await q(`update kontent_reja set holat = 'ishlab_chiqarish', updated_at = now() where id = $1 and holat in ('goya','ssenariy')`, [a.kontent]).catch(() => {});
  return { agent_id: id, brend_id: a.brend, loyiha: b?.nom, rejim: a.rejim, bosqich: "video", format: FORMAT[fmt].qisqa, ...kutishMatni("video") };
}

// ---------------- 4b. TAYYOR VIDEONI BOSHQA FORMATGA O'TKAZISH ----------------
// Ovoz/musiqa va ssenariy qayta ishlatiladi (token tejaladi), faqat kadrlar yangi o'lchamda chiziladi. Kadr tasdig'i so'ralmaydi.
export async function formatgaOtkaz(a: { agent_id: number; format: unknown; izoh?: string; suhbat?: string | null; kengaytir?: boolean }) {
  const v = (await q(`select id, tur, brend_id, rejim, kontent_id, natija, zanjir, suhbat_id, buyruq from agent_vazifalar where id = $1`, [Number(a.agent_id)]))[0];
  if (!v || v.tur !== "video" || !(v.natija?.toliq_url || v.natija?.media_url)) return { xato: "Tayyor video topilmadi" };
  const fmt: Format = formatOl(a.format) ?? "uzun";
  const n = v.natija || {};
  const ss = v.zanjir?.ssenariy || {};
  const b = await brendTop(v.brend_id);
  const nom = String(ss.nom || String(v.buyruq || "").split("\n")[0].replace(/^Studiya OS chatidan VIDEO:\s*/, "")).slice(0, 120);
  const izoh = String(a.izoh || "").trim();
  const buyruq = [
    `Studiya OS chatidan VIDEO: Qayta yasash: oldingi video #${v.id} — ${nom} (${FORMAT[fmt].nom})`,
    dvigatel({ ...ss, vizual: ss.vizual ?? v.zanjir?.vizual, tur: ss.tur ?? v.zanjir?.tur, uslub: ss.uslub ?? v.zanjir?.uslub, uslublar: ss.uslublar ?? v.zanjir?.uslublar }, fmt).qator,
    v.zanjir?.mavzu ? `MOTION-KIT v2 · MAVZU: "${v.zanjir.mavzu}" — #${v.id} dagidek (o'zgartirma), sifat qoidalari bilim/video-sifat.md.` : "",
    a.kengaytir ? `${formatTalabi(fmt)} Render AYNAN shu o'lchamda.` : `FORMAT: ${FORMAT[fmt].nom} — ${FORMAT[fmt].olcham}, uzunlik #${v.id} dagidek${n.davomiylik ? ` (~${n.davomiylik} s)` : ""}${fmt === "uzun" ? " — 5–8 daqiqa talabi va «3 daqiqalik video qilma» qoidasi bu vazifaga TEGISHLI EMAS (egasi shunday so'radi); ssenariyni kengaytirma" : ""}. Joylash: ${FORMAT[fmt].joy}. Render AYNAN shu o'lchamda.`,
    `Loyiha: ${b?.nom}${b?.tavsif ? ` — ${String(b.tavsif).slice(0, 200)}` : ""}. Til: ${ss.til || "#" + v.id + " dagidek"}. Caption'ga murojaat havolalarini YOZMA. Boshqa loyiha mahsulotini aralashtirma.`,
    `Rejim: ${v.rejim || "nazorat"} — egasi #${v.id} ni ko'rgan va formatni o'zgartirishni so'ragan. Kadr namunasi KERAK EMAS: uslub, ranglar, qahramon — #${v.id} dagidek${n.xotira ? ` (${String(n.xotira).slice(0, 300)})` : ""}.`,
    `TEJASH (sifatni buzmasdan):`,
    `- Ovoz va musiqani QAYTA YASAMA: #${v.id} faylini yukla (${n.toliq_url || n.media_url}${n.arxiv ? `; ishlamasa: ${n.arxiv}` : ""}) → ffmpeg -vn bilan audio trek (ovoz + musiqa, miks tayyor) → o'zgarishsiz ishlat. So'z vaqtlari — shu trekdan Whisper.`,
    a.kengaytir ? `- Ssenariyni format uzunligiga yetkazish uchun kengaytir — bu holda yangi qismlar uchun ovozni #${v.id} dagi ovoz sozlamalari bilan yoz va miksni qayta qil.` : `- Ssenariy, sahnalar tartibi va uzunlik (${n.davomiylik ? n.davomiylik + " s" : "#" + v.id + " dagidek"}) o'zgarmaydi — faqat kompozitsiya ${FORMAT[fmt].olcham} ga: ${fmt === "uzun" ? "kengroq planlar, subtitr pastki uchdan birida, yozuvlar 16:9 xavfsiz zonada" : "vertikal kompozitsiya, yuz va yozuvlar markazda, 60 s dan uzun bo'lsa — eng kuchli qismini 35–55 s ga qisqartir (ovozni shu bo'yicha kes)"}.`,
    `- Kadrlar varag'ini o'zing ko'r va kamida 1 marta tuzat → studiya-qa → yuklash.`,
    muqovaQadam(fmt, b?.bilim),
    izoh ? `EGASINING FIKRI: ${izoh}` : "",
    `NATIJA: "format":"${fmt}", "davomiylik":<s>, "sarlavha":"YouTube sarlavhasi (≤90 belgi, ${ss.til || "loyiha tilida"})", caption (${fmt === "uzun" ? "YouTube tavsifi uslubida: 2–4 qator + savol + 3–5 heshteg" : "Shorts/Reels uchun"}; #${v.id} caption asosida), tg_matn, qisqa, takliflar 1 ta.`,
    n.caption ? `#${v.id} CAPTION: ${String(n.caption).slice(0, 800)}` : "",
  ].filter(Boolean).join("\n");
  const id = await navbat({ tur: "video", bosqich: "video", buyruq, brend: v.brend_id, rejim: rejimNorm(v.rejim), suhbat: a.suhbat ?? v.suhbat_id, ota: v.id, kontent: v.kontent_id, taxmin: 35, zanjir: { format: fmt, mavzu: v.zanjir?.mavzu ?? null, tur: ss.tur ?? v.zanjir?.tur ?? null, uslub: ss.uslub ?? v.zanjir?.uslub ?? null, uslublar: ss.uslublar ?? v.zanjir?.uslublar ?? [], ssenariy: { ...ss, format: fmt }, otkazildi: v.id } });
  await q(`update agent_vazifalar set holat = 'rad', natija = coalesce(natija,'{}'::jsonb) || $2::jsonb, updated_at = now() where id = $1 and holat in ('tasdiq','bajarildi')`, [v.id, JSON.stringify({ almashtirildi: id })]).catch(() => {});
  if (v.kontent_id) await q(`update kontent_reja set format = $2, platformalar = $3, holat = 'ishlab_chiqarish', updated_at = now() where id = $1`, [v.kontent_id, fmt, FORMAT[fmt].platformalar]).catch(() => {});
  await X.yoz(v.brend_id, "fikr", `#${v.id} (${nom}) ${FORMAT[fmt].qisqa} formatga o'tkazildi → #${id}${izoh ? `: ${izoh}` : ""}`, "chat", v.id).catch(() => {});
  return { agent_id: id, brend_id: v.brend_id, loyiha: b?.nom, rejim: v.rejim, bosqich: "video", format: FORMAT[fmt].qisqa, ...kutishMatni("video") };
}

// ---------------- 5. AVTONOM: bitta tasdiq bilan joylash ----------------
async function toliqYukla(url: string) {
  const qism: Buffer[] = []; let bosh = 0, turi = "video/mp4";
  for (let i = 0; i < 20; i++) {
    const r = await fetch(url, { headers: { Range: `bytes=${bosh}-` }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error("Video ochilmadi " + r.status);
    turi = r.headers.get("content-type") || turi;
    qism.push(Buffer.from(await r.arrayBuffer()));
    const m = (r.headers.get("content-range") || "").match(/bytes (\d+)-(\d+)\/(\d+)/);
    if (r.status === 200 || !m) break;
    bosh = Number(m[2]) + 1; if (bosh >= Number(m[3])) break;
  }
  return { buf: Buffer.concat(qism), turi };
}
// Platformaga xos matn (natija.matnlar yoki nazoratchi tuzatgani): YouTube — tavsif, IG/TikTok — caption + hashtaglar, Telegram — post
export function platformaMatnlari(m: any): { matn: Record<string, string>; sarlavha: string | null } {
  const out: Record<string, string> = {};
  if (!m || typeof m !== "object") return { matn: out, sarlavha: null };
  const h = (l: unknown) => (Array.isArray(l) ? l.map((x) => String(x).trim()).filter(Boolean).map((x) => (x.startsWith("#") ? x : `#${x.replace(/\s+/g, "")}`)).slice(0, 12).join(" ") : "");
  for (const [p, v] of Object.entries(m as Record<string, any>)) {
    if (!v || typeof v !== "object") continue;
    // Caption'da allaqachon bor hashtaglar qayta qo'shilmaydi (aks holda IG'da hashtag qatori ikki marta chiqadi)
    const cap = String(v.caption || "");
    const bor = new Set((cap.match(/#[\p{L}\p{N}_]+/gu) || []).map((x) => x.toLowerCase()));
    const yangi = h(v.hashtaglar).split(" ").filter((x) => x && !bor.has(x.toLowerCase())).join(" ");
    const t = p === "youtube" ? String(v.tavsif || "") : p === "telegram" ? String(v.matn || "") : [cap, yangi].filter(Boolean).join("\n\n");
    if (t.trim()) out[p] = t.trim().slice(0, p === "youtube" ? 4900 : 2200);
  }
  const yt = m.youtube?.sarlavha ? String(m.youtube.sarlavha).trim().slice(0, 100) : null;
  return { matn: out, sarlavha: yt };
}

// Joylash materiali: tirik video havolasi (eskirgan bo'lsa arxivdan loyiha Zernio'siga qayta yuklanadi),
// umumiy matn, platformaga xos matnlar va YouTube sarlavhasi. tezJoyla va qoshimchaJoyla umumiy ishlatadi.
async function joylashMateriali(v: any, b: any, matnlar?: any) {
  const n = v.natija || {};
  let url = n.toliq_url || n.media_url;
  const tirik = url ? await fetch(url, { headers: { Range: "bytes=0-0" }, signal: AbortSignal.timeout(8000) }).then((r) => r.ok).catch(() => false) : false;
  if (!tirik) {
    if (!n.arxiv) throw new Error("Video havolasi eskirgan, arxiv yo'q");
    const f = await toliqYukla(n.arxiv);
    const p = await zernio.presign(b.id, `agent_${v.id}.mp4`, f.turi, f.buf.length);
    const u = await fetch(p.uploadUrl, { method: "PUT", headers: { "Content-Type": f.turi }, body: f.buf });
    if (!u.ok) throw new Error("Zernio'ga yuklash xatosi " + u.status);
    url = p.publicUrl;
  }
  const hav = (b as any).havolalar?.ig;
  const matn = [String(n.caption || n.matn || "").trim(), hav || ""].filter(Boolean).join("\n\n").slice(0, 2200);
  const pm = platformaMatnlari(matnlar ?? n.matnlar);
  // Gapiring ovozi (CC BY 4.0) — muallif har platforma matnida ko'rsatiladi
  const muallif = v3Ol((b as any).bilim, b.nom)?.ovoz.dvigatel === "gapiring" ? GAPIRING_MUALLIF : "";
  const qosh = (t: string, max: number) => (!muallif || t.includes("Gapiring") ? t : `${t.slice(0, max - muallif.length - 2).trimEnd()}\n\n${muallif}`);
  for (const p of Object.keys(pm.matn)) pm.matn[p] = qosh(pm.matn[p], p === "youtube" ? 4900 : 2200);
  return { url: url as string, matn: qosh(matn, 2200), pm, sarlavha: pm.sarlavha || n.sarlavha || v.zanjir?.ssenariy?.nom || null };
}
const videoFormati = (v: any): Format => formatOl(v.zanjir?.format) ?? formatOl(v.zanjir?.ssenariy?.format) ?? formatOl(v.natija?.format) ?? "shorts";

// Takror to'sig'i (2026-12-01): shu loyihada 3 kun ichida shu band / shu ssenariy / shu fayl allaqachon chiqqan yoki rejalangan bo'lsa
// (Studiya bazasidan), yoki Zernio'da xuddi shu fayl yoki o'xshash sarlavhali post bo'lsa (chatdan / qo'lda joylanganlari ham) — joylanmaydi.
// Egasi bilib turib takrorlasa — majburiy: true. Xato `takror: true` belgisi bilan (UI qayta tasdiq so'raydi, avtopilot «takror» deb to'xtaydi).
export class TakrorXato extends Error { takror = true; constructor(m: string) { super(m); } }
async function takrorTekshir(v: any, b: any, m: { url: string; matn: string; pm: { matn: Record<string, string> }; sarlavha: string | null }, platformalar: string[]) {
  const n = v.natija || {};
  const nom = String(v.zanjir?.ssenariy?.nom || "").trim().toLowerCase();
  const urls = [m.url, n.toliq_url, n.media_url].filter(Boolean).map(String);
  const db = (await q(`select id, coalesce(natija->>'sarlavha', zanjir->'ssenariy'->>'nom') nom,
                              coalesce(((natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (natija->'joylash'->>'sana')::timestamptz) qachon
                       from agent_vazifalar
                       where brend_id = $1 and id <> $2 and tur = 'video' and holat = 'joylandi' and natija->'joylash'->>'post_id' is not null
                         and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false
                         and coalesce(((natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (natija->'joylash'->>'sana')::timestamptz) > now() - interval '3 days'
                         and (($3::text is not null and kontent_id::text = $3) or ($4 <> '' and lower(trim(zanjir->'ssenariy'->>'nom')) = $4)
                              or natija->>'media_url' = any($5::text[]) or natija->>'toliq_url' = any($5::text[]))
                       order by id desc limit 1`, [b.id, v.id, v.kontent_id ? String(v.kontent_id) : null, nom, urls]).catch(() => []))[0];
  if (db) {
    const t = new Date(new Date(db.qachon).getTime() + 5 * 3600e3).toISOString().slice(5, 16).replace("T", " ").replace(/^(\d\d)-(\d\d)/, "$2.$1");
    return `shu mavzu (#${db.id} «${String(db.nom || "").slice(0, 60)}») ${t} da ${new Date(db.qachon).getTime() > Date.now() ? "rejalangan" : "chiqqan"}`;
  }
  const matnlar = platformalar.map((p) => ({ platforma: p, matn: p === "youtube" ? m.sarlavha || m.pm.matn.youtube || m.matn : m.pm.matn[p] || m.matn }));
  return zernio.takrorPost(b.id, { urls, matnlar }).catch(() => null);
}

export async function tezJoyla(a: { agent_id: number; vaqt?: string | null; matnlar?: any; muqova?: string | null; majburiy?: boolean }) {
  const v = (await q(`select id, brend_id, kontent_id, holat, natija, zanjir from agent_vazifalar where id = $1`, [Number(a.agent_id)]))[0];
  if (!v) throw new Error("Vazifa topilmadi");
  const n = v.natija || {};
  const qoralama = n.joylash?.holat === "qoralama" ? n.joylash.post_id : null;
  if (v.holat === "joylandi" && !qoralama) return { ok: true, allaqachon: true };
  const b = await brendTop(v.brend_id);
  if (!b || !b.ulangan) throw new Error("Loyihaning Zernio akkaunti ulanmagan");
  const fmt = videoFormati(v);
  const akk = (await zernio.akkauntlar(b.id)).filter((x: any) => FORMAT[fmt].platformalar.includes(x.platforma));
  if (!akk.length) throw new Error(fmt === "uzun" ? "Loyihada YouTube akkaunti yo'q (uzun video faqat YouTube'ga)" : "Loyihada akkaunt yo'q");
  const m = await joylashMateriali(v, b, a.matnlar);
  if (!a.majburiy) {
    const t = await takrorTekshir(v, b, m, akk.map((x: any) => x.platforma));
    if (t) throw new TakrorXato(`Takror: ${t}. Bir mavzu ikki marta chiqmasin — baribir joylash kerak bo'lsa, qayta tasdiqlang.`);
  }
  const muqova = a.muqova || n.muqova || (Array.isArray(n.muqovalar) ? n.muqovalar[0] : null) || null;
  const r = await zernio.postYarat(b.id, { matn: m.matn, media: [{ url: m.url, tur: "video", muqova }], akkauntlar: akk.map((x) => ({ id: x.id, platforma: x.platforma })), vaqt: a.vaqt || null, sarlavha: m.sarlavha, platformaMatn: m.pm.matn });
  if (qoralama) await zernio.qoralamaOchir(b.id, String(qoralama)).catch(() => {});
  // matnlar va muqova saqlanadi — keyin ulangan akkauntga qo'shimcha post aynan shular bilan chiqadi
  await q(`update agent_vazifalar set holat = 'joylandi', natija = coalesce(natija,'{}'::jsonb) || $2::jsonb, updated_at = now() where id = $1`, [v.id, JSON.stringify({ joylash: { brend_id: b.id, holat: "joylandi", post_id: r.id, sana: new Date().toISOString(), vaqt: a.vaqt || null, ...(a.matnlar ? { matnlar: a.matnlar } : {}), ...(muqova ? { muqova } : {}) } })]);
  if (v.kontent_id) await q(`update kontent_reja set holat = 'chiqdi', zernio_post_id = $2, brend_id = coalesce(brend_id, $3), updated_at = now() where id = $1`, [v.kontent_id, r.id, b.id]).catch(() => {});
  await X.yoz(b.id, "post", `Joylandi: ${v.zanjir?.ssenariy?.nom || `#${v.id}`} → ${akk.map((x) => x.platforma).join(", ")} (${new Date().toISOString().slice(0, 10)})`, "chat", v.id);
  return { ok: true, post_id: r.id, akkauntlar: akk.map((x) => `${x.platforma} @${x.nom}`), vaqt: a.vaqt || null };
}

// ---------------- Keyin ulangan akkauntlar (2026-11-25) ----------------
// Video joylangandan (yoki oldindan rejalangandan) keyin loyihaga yangi akkaunt ulansa — masalan Ingliz tili: YouTube 22.11,
// Instagram 24.11 ulandi, 25.11 ga oldindan rejalangan post faqat YouTube'ga chiqdi. Formatga mos, lekin hech bir postida
// yo'q akkauntlar topiladi va ularga alohida post yaratiladi (natija.joylash.qoshimcha).
export async function yetishmaganAkkauntlar(v: any, b: any, akkKesh?: Array<{ id: string; platforma: string; nom: string }>) {
  const j = v.natija?.joylash || {};
  if (!j.post_id) return [];
  const akk = (akkKesh ?? (await zernio.akkauntlar(b.id))).filter((x: any) => FORMAT[videoFormati(v)].platformalar.includes(x.platforma));
  const bor = new Set<string>();
  for (const pid of [j.post_id, ...(Array.isArray(j.qoshimcha) ? j.qoshimcha.map((x: any) => x.post_id) : [])].filter(Boolean)) {
    const h = await zernio.postHolati(b.id, String(pid));
    for (const p of h.platformalar) { if (p.accountId) bor.add(String(p.accountId)); else bor.add(`p:${p.platforma}`); }
  }
  return akk.filter((x: any) => !bor.has(String(x.id)) && !bor.has(`p:${x.platforma}`));
}

export async function qoshimchaJoyla(a: { agent_id: number; vaqt?: string | null; manba: "avto" | "egasi"; akkKesh?: Array<{ id: string; platforma: string; nom: string }> }) {
  const v = (await q(`select id, brend_id, holat, natija, zanjir from agent_vazifalar where id = $1`, [Number(a.agent_id)]))[0];
  if (!v) return { xato: "Vazifa topilmadi" };
  const j = v.natija?.joylash || {};
  if (v.holat !== "joylandi" || !j.post_id) return { xato: "Video hali joylanmagan" };
  if (j.ochirildi || v.natija?.ochirildi) return { xato: "Video o'chirilgan" };
  const b = await brendTop(v.brend_id);
  if (!b || !b.ulangan) return { xato: "Loyihaning Zernio akkaunti ulanmagan" };
  const akk = await yetishmaganAkkauntlar(v, b, a.akkKesh);
  if (!akk.length) return { ok: true, kerakmas: true, izoh: "Video loyihaning hamma mos akkauntlarida bor" };
  const m = await joylashMateriali(v, b, j.matnlar);
  const n = v.natija || {};
  const muqova = j.muqova || n.muqova || (Array.isArray(n.muqovalar) ? n.muqovalar[0] : null) || null;
  const r = await zernio.postYarat(b.id, { matn: m.matn, media: [{ url: m.url, tur: "video", muqova }], akkauntlar: akk.map((x) => ({ id: x.id, platforma: x.platforma })), vaqt: a.vaqt || null, sarlavha: m.sarlavha, platformaMatn: m.pm.matn });
  const yozuv = { post_id: r.id, platformalar: akk.map((x) => x.platforma), vaqt: a.vaqt || null, sana: new Date().toISOString(), manba: a.manba };
  await q(`update agent_vazifalar set natija = jsonb_set(natija, '{joylash,qoshimcha}', coalesce(natija->'joylash'->'qoshimcha', '[]'::jsonb) || $2::jsonb), updated_at = now() where id = $1`, [v.id, JSON.stringify([yozuv])]);
  await X.yoz(b.id, "post", `Qo'shimcha joylandi: ${v.zanjir?.ssenariy?.nom || `#${v.id}`} → ${akk.map((x) => x.platforma).join(", ")} (keyin ulangan akkaunt)`, "chat", v.id);
  return { ok: true, post_id: r.id, akkauntlar: akk.map((x) => `${x.platforma} @${x.nom}`), vaqt: a.vaqt || null };
}

// Video sahifasi uchun: qaysi mos akkauntlarda yo'q (tugma «Instagram'ga ham joylash»)
export async function yetishmagan(id: number) {
  const v = (await q(`select id, brend_id, holat, natija, zanjir from agent_vazifalar where id = $1`, [Number(id)]))[0];
  if (!v || v.holat !== "joylandi" || !v.natija?.joylash?.post_id || v.natija?.joylash?.ochirildi) return { items: [] };
  const b = await brendTop(v.brend_id);
  if (!b || !b.ulangan) return { items: [] };
  const l = await yetishmaganAkkauntlar(v, b).catch(() => []);
  return { items: l.map((x: any) => ({ platforma: x.platforma, nom: x.nom })) };
}

// ---------------- Loyihani chuqur tahlil (Opus): profil + saboqlar ----------------
export async function loyihaTahlili(brendId: number, suhbat?: string | null) {
  const b = await brendTop(brendId);
  if (!b) return { xato: "Loyiha topilmadi" };
  const kontekst = await X.kontekst(b.id);
  const buyruq = `Studiya OS chatidan TAHLIL: «${b.nom}» loyihasi holati
VAZIFA (Opus): loyihani to'liq tahlil qil — postlar natijasi (qaysilari ishladi/ishlamadi va NEGA: mavzu, hook, uzunlik, til, format), akkauntlar o'sishi, auditoriya, oldingi videolar va egasining tanlovlari. WebSearch bilan shu nishaning hozirgi trendlarini tekshir.
So'ng XOTIRAGA yoz (albatta):
- ${agentApi("profil", `{"action":"profilYoz","brend_id":${b.id},"profil":{"til":"","auditoriya":"","janr":"","format":"","uzunlik":"","ovoz":"","uslub":"","dvigatel":"","ishlagan":"","ishlamagan":"","maqsad":"","chastota":""}}`)}
- ${agentApi("saboq va trendlar", `{"action":"xotiraYoz","brend_id":${b.id},"yozuvlar":[{"tur":"saboq","matn":"..."},{"tur":"trend","matn":"<sana> — ..."},{"tur":"natija","matn":"..."}]}`)}
NATIJA: "matn": markdown — holat (raqamlar bilan), nima ishlayapti, nima yo'q, keyingi 3 qadam; "qisqa": 3 qator; "takliflar": 1–2 ta.

--- LOYIHA KONTEKSTI (${new Date().toISOString().slice(0, 10)}) ---
${kontekst}`;
  const id = await navbat({ tur: "tahlil", bosqich: "tahlil", buyruq, brend: b.id, rejim: "nazorat", suhbat, taxmin: 15 });
  return { agent_id: id, brend_id: b.id, loyiha: b.nom, bosqich: "tahlil", ...kutishMatni("matn") };
}
