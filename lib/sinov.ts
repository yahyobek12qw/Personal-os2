// Sinov rejimi (egasi qarori 2026-11-29/30, `claude/tashxis-va-reja-2026-11-29.md` §4.3, §11.4):
//  tayyor (hali joylanmagan) video → 2–3 ta hook varianti (tana bir xil, faqat birinchi 2–3 s farq qiladi — bitta o'zgaruvchi)
//  → Instagram'ga sinov sifatida: ≥ 200 obunachi bo'lsa Trial Reels (faqat obunachi bo'lmaganlarga, yaxshi ishlagani o'zi ochiladi),
//    aks holda oddiy Reels, lekin asosiy to'rda emas (shareToFeed: false)
//  → 72 soatdan keyin real tomoshabin natijasi bo'yicha solishtiriladi (ushlab qolish, skip, yuborish) → g'olib + saboq xotiraga.
// Joylash tasdig'i: egasi sinovni boshlaganda butun sinov uchun bitta tasdiq beradi (har variant uchun alohida so'ralmaydi).
// AI tomoshabin (persona) bu yerda ishlatilmaydi — qaror faqat haqiqiy odamlar natijasidan.

import { q } from "./db";
import * as zernio from "./zernio";
import * as X from "./xotira";
import { navbat, brendTop, platformaMatnlari } from "./zanjir";
import { v3Ol, v3Tts, GAPIRING_MUALLIF } from "./uslubV3";
import { tg, esc, ILOVA_URL } from "./telegram";
import { hozirToshkent } from "./v2";

export const SINOV_SOAT = 72;          // natija shuncha soatdan keyin solishtiriladi
export const MIN_QAMROV = 300;         // har variantda kamida shuncha qamrov bo'lmasa — g'olib «taxminiy»
export const TRIAL_CHEGARA = 200;      // Instagram Trial Reels sharti (professional akkaunt)
export const FARQ = 0.1;               // ushlab qolishdagi 10 % dan kam farq — yuborish hal qiladi

export type Natija = { korish: number; qamrov: number | null; layk?: number; izoh?: number; ulashish: number; saqlash?: number; obuna?: number | null;
  tomosha_ms: number | null; skip: number | null; davomiylik: number | null; havola?: string | null };
export type Variant = { n: number; hook: string; url?: string | null; davomiylik?: number | null; muqova?: string | null;
  post_id?: string | null; vaqt?: string | null; tur?: zernio.SinovTur | null; xato?: string | null; natija?: Natija | null };
export type Qator = { n: number; tomosha_foiz: number | null; skip: number | null; ushlash: number | null; yuborish: number | null; qamrov: number | null; korish: number };

export async function jadval() {
  await q(`create table if not exists sinovlar (
    id serial primary key,
    brend_id int not null,
    ota_id int not null,
    agent_id int,
    mavzu text not null,
    hooklar jsonb not null default '[]'::jsonb,
    variantlar jsonb not null default '[]'::jsonb,
    holat text not null default 'yasalmoqda',
    natija jsonb,
    izoh text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now())`);
  await q(`create index if not exists sinovlar_holat on sinovlar (holat)`).catch(() => {});
}

// ---------------- Baholash (sof funksiya — test/t_sinov.ts) ----------------
// Ushlab qolish = o'rtacha tomosha / davomiylik × (1 − skip). Asosiy o'lchov — shu (Instagram reytingida tomosha vaqti 1-signal).
// Ikki eng yaxshisi orasidagi farq FARQ dan kichik bo'lsa — DM orqali yuborish / qamrov hal qiladi (2-signal); keyin ko'rish.
export function qator(n: number, x: Natija | null | undefined): Qator {
  if (!x) return { n, tomosha_foiz: null, skip: null, ushlash: null, yuborish: null, qamrov: null, korish: 0 };
  const tf = x.tomosha_ms != null && x.davomiylik ? Math.min(1, x.tomosha_ms / 1000 / x.davomiylik) : null;
  const sk = x.skip == null ? null : Math.max(0, Math.min(100, x.skip)) / 100;
  const ush = tf == null ? null : tf * (sk == null ? 1 : 1 - sk);
  const qam = x.qamrov ?? (x.korish || null);
  return { n, tomosha_foiz: tf, skip: x.skip, ushlash: ush, yuborish: qam ? (x.ulashish || 0) / qam : null, qamrov: x.qamrov, korish: x.korish || 0 };
}

export function bahola(vs: Array<{ n: number; natija?: Natija | null }>): { golib: number | null; aniq: boolean; sabab: string; jadval: Qator[] } {
  const jadval = vs.map((v) => qator(v.n, v.natija));
  const bor = jadval.filter((r) => r.ushlash != null);
  if (bor.length < 2) return { golib: null, aniq: false, sabab: "Kamida 2 ta variantning natijasi kerak", jadval };
  const tartib = [...bor].sort((a, b) => (b.ushlash! - a.ushlash!) || ((b.yuborish ?? 0) - (a.yuborish ?? 0)) || (b.korish - a.korish));
  const [a, b] = tartib;
  const nisbiy = a.ushlash! > 0 ? (a.ushlash! - b.ushlash!) / a.ushlash! : 0;
  let golib = a, sabab = `ushlab qolish ${foiz(a.ushlash)} vs ${foiz(b.ushlash)}`;
  if (nisbiy < FARQ && (b.yuborish ?? 0) > (a.yuborish ?? 0)) { golib = b; sabab = `ushlab qolish deyarli teng (${foiz(a.ushlash)} / ${foiz(b.ushlash)}), yuborish ko'proq: ${foiz(b.yuborish, 2)} vs ${foiz(a.yuborish, 2)}`; }
  else if (nisbiy < FARQ) sabab = `ushlab qolish deyarli teng (${foiz(a.ushlash)} / ${foiz(b.ushlash)}) — farq kichik`;
  const aniq = nisbiy >= FARQ && bor.every((r) => (r.qamrov ?? r.korish) >= MIN_QAMROV);
  return { golib: golib.n, aniq, sabab, jadval };
}
const foiz = (x: number | null | undefined, k = 0) => (x == null ? "—" : `${(x * 100).toFixed(k)} %`);

// ---------------- Boshlash (faqat egasi: joylash tasdig'i shu) ----------------
const tozaHook = (l: unknown) => (Array.isArray(l) ? l : []).map((x) => String(x || "").replace(/\s+/g, " ").trim().slice(0, 120)).filter(Boolean).slice(0, 3);

export async function boshla(b: { brend_id: unknown; ota_id: unknown; hooklar?: unknown; soni?: unknown; izoh?: unknown }) {
  await jadval();
  const bid = Number(b.brend_id), oid = Number(b.ota_id);
  if (!Number.isFinite(bid) || !Number.isFinite(oid)) return { xato: "brend_id va ota_id kerak" };
  const v = (await q(`select id, brend_id, kontent_id, holat, natija, zanjir from agent_vazifalar where id = $1`, [oid]))[0];
  if (!v || Number(v.brend_id) !== bid) return { xato: "Video topilmadi (yoki boshqa loyihaniki)" };
  const n = v.natija || {};
  if (!(n.toliq_url || n.media_url || n.arxiv)) return { xato: "Videoning fayli yo'q — avval video tayyor bo'lsin" };
  if (v.holat === "joylandi" || n.joylash?.post_id) return { xato: "Video allaqachon joylangan/rejalangan. Sinov joylanmagan video bilan qilinadi (aks holda kanalda takror chiqadi)." };
  const br = await brendTop(bid);
  if (!br?.ulangan) return { xato: "Loyihaning Zernio akkaunti ulanmagan" };
  const ig = await zernio.igObunachi(bid).catch(() => null);
  if (!ig) return { xato: "Loyihada Instagram akkaunti yo'q — sinov Instagram'da o'tkaziladi" };
  const faol = await q(`select id from sinovlar where ota_id = $1 and holat in ('yasalmoqda','joylandi') limit 1`, [oid]);
  if (faol.length) return { xato: `Bu video uchun sinov allaqachon bor (#${faol[0].id})` };
  const hooklar = tozaHook(b.hooklar);
  const soni = hooklar.length >= 2 ? hooklar.length : Math.max(2, Math.min(3, Number(b.soni) || 3));
  const mavzu = String(n.sarlavha || v.zanjir?.ssenariy?.nom || `#${oid}`).slice(0, 200);
  const r = (await q(`insert into sinovlar (brend_id, ota_id, mavzu, hooklar, izoh) values ($1, $2, $3, $4::jsonb, $5) returning id`,
    [bid, oid, mavzu, JSON.stringify(hooklar), b.izoh ? String(b.izoh).slice(0, 1000) : null]))[0];
  const tur: zernio.SinovTur = (ig.obunachi ?? 0) >= TRIAL_CHEGARA ? "trial" : "reels";
  const buyruq = sinovBuyruq({ sinov_id: r.id, b: br, v, mavzu, hooklar, soni, izoh: b.izoh ? String(b.izoh) : "", tur });
  const agentId = await navbat({ tur: "video", bosqich: "sinov", buyruq, brend: bid, rejim: "avtonom", ota: oid, kontent: v.kontent_id ?? null, taxmin: 20, zanjir: { sinov_id: r.id, avto: "sinov" } });
  await q(`update sinovlar set agent_id = $2, updated_at = now() where id = $1`, [r.id, agentId]);
  await X.yoz(bid, "niyat", `Sinov #${r.id}: «${mavzu}» — ${soni} ta hook varianti (${tur === "trial" ? "Trial Reels" : "Reels, to'rda emas"}), natija ${SINOV_SOAT} soatdan keyin`, "chat", agentId).catch(() => {});
  return { ok: true, sinov_id: r.id, agent_id: agentId, soni, tur, obunachi: ig.obunachi };
}

function sinovBuyruq(x: { sinov_id: number; b: any; v: any; mavzu: string; hooklar: string[]; soni: number; izoh: string; tur: zernio.SinovTur }) {
  const n = x.v.natija || {}, z = x.v.zanjir || {};
  const uz = !/ingliz|engl|^en/i.test(String(z.ssenariy?.til || x.b.til || "uz"));
  const tts = v3Tts(x.b.bilim, x.b.nom, uz);
  const manba = [n.toliq_url && `toliq_url: ${n.toliq_url}`, n.media_url && `media_url: ${n.media_url}`, n.arxiv && `arxiv: ${n.arxiv}`, z.namuna?.sahna_url && `sahna: ${z.namuna.sahna_url}`].filter(Boolean).join("\n");
  const ss = z.ssenariy ? JSON.stringify(z.ssenariy).slice(0, 2500) : "";
  return [
    `Studiya OS SINOV VARIANTLARI (#${x.sinov_id}): «${x.mavzu}» — ${x.b.nom}`,
    `MAQSAD: bitta tayyor videodan ${x.soni} ta variant. Farq FAQAT hook'da (birinchi 2–3 s: ekrandagi sarlavha + ovozdagi birinchi jumla). Qolgan qism — ota videoning o'zi, kadr ham, ovoz ham o'zgarmaydi. Bu — real tomoshabinda hook sinovi; bitta o'zgaruvchi qoidasi buzilmasin.`,
    `OTA VIDEO (#${x.v.id}):\n${manba}`,
    ss ? `OTA SSENARIY: ${ss}` : "",
    x.hooklar.length >= 2
      ? `HOOKLAR (egasi berdi — aynan shular, tartib bilan):\n${x.hooklar.map((h, i) => `${i + 1}. ${h}`).join("\n")}`
      : `HOOKLARNI O'ZING YOZ (${x.soni} ta, har biri boshqa turda; ssenariy-v3 §3 — «sizning narsangiz + aniq raqam + xavf/foyda/paradoks»): 1) savol/dilemma («… nima qilasiz?») yoki «ichida» («… ichida nima bo'ladi?»), 2) aniq raqam (jarima so'mda, narx, litr, sm, %), 3) xato yoki teskari («… qilmang» / «ko'pchilik shunday qiladi — noto'g'ri»). Har biri ≤ 9 so'z, video mazmuniga 100 % to'g'ri (aldamchi va'da yo'q), loyiha tilida. Ota videoning hook'i ham variantlardan biri bo'lishi mumkin (nazorat varianti).`,
    `QANDAY (arzon — to'liq qayta render YO'Q):
1. Ota videoni yukla. Hook qancha davom etishini top (ssenariy vaqtlari yoki birinchi pauza, ffmpeg silencedetect).
2. Har variant uchun hook segmenti: ota videoning birinchi 2–3 s kadrlari, sarlavha joyi (288–620 px) yangi hook matni bilan yopiladi (loyiha shrifti va rangi, o'zbek harflari to'g'ri); yangi hook jumlasi TTS bilan — OVOZ: ${tts || "ota videodagi ovoz va dvigatel"}; fon musiqasi ota videodagidek davom etadi.
3. Hook segmenti + ota videoning hook'dan keyingi qismi → bitta mp4 (format va o'lcham ota videodek, ovoz −14 LUFS atrofida, uzilish va sakrash yo'q).
4. QA: har variantdan 1 ta kadrlar varag'i (faqat birinchi 3 s) — matn o'qiladi, vizualni to'smaydi, pastki 480 px bo'sh.
5. Har variantni odatdagidek yukla (bilim/17-kod-video-tizimi.md, «Yuklash» — Zernio presigned → publicUrl) va muqova (1080×1920 jpg, hook matni bilan) ham yukla.`,
    `TAQIQ: yangi 3D sahna yig'ma, ssenariy tanasini o'zgartirma, videoni o'zing JOYLAMA (server ${x.tur === "trial" ? "Trial Reels" : "Reels (to'rda emas)"} sifatida o'zi joylaydi), natijaga media_url / toliq_url YOZMA (aks holda oddiy video deb joylanib ketadi).`,
    x.izoh ? `EGASINING FIKRI: ${x.izoh.slice(0, 800)}` : "",
    `NATIJA (aynan shu tuzilma): {"variantlar":[{"n":1,"hook":"<ekrandagi va ovozdagi hook>","url":"<publicUrl mp4>","davomiylik":<s>,"muqova":"<publicUrl jpg>"}, …], "izoh":"1 qator — nima qilindi"} → holat = bajarildi. Biror variant chiqmasa — qolganlari bilan yubor (kamida 2 ta); 2 tadan kam bo'lsa — holat = xato + sabab.`,
  ].filter(Boolean).join("\n\n");
}

// ---------------- Tick: joylash va baholash (api/menejer avtopilot tick'ida, idempotent) ----------------
// Joylash vaqti: Trial Reels — hammasi birga (Instagram o'zi teng sharoitda sinaydi);
// oddiy Reels — har variant alohida kunda, loyihaning odatdagi soatida (bir kunda ikki deyarli bir xil video chiqmasin).
const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// Bugungi slot 15 daqiqadan kam qolgan bo'lsa — ertadan boshlanadi.
export function joylashVaqtlari(tur: zernio.SinovTur, soni: number, slot: string, hozir: { sana: string; vaqt: string } = hozirToshkent()): Array<string | null> {
  if (tur === "trial") return Array.from({ length: soni }, () => null); // darhol
  const [h, m] = slot.split(":").map(Number), [hh, mm] = hozir.vaqt.split(":").map(Number);
  const birinchi = h * 60 + m - (hh * 60 + mm) > 15 ? hozir.sana : kunQosh(hozir.sana, 1);
  return Array.from({ length: soni }, (_, i) => `${kunQosh(birinchi, i)}T${slot}:00`);
}

async function egasigaXabar(matn: string, brend: number) {
  const chat = String(process.env.ALLOWED_CHAT_ID || "");
  if (!chat) return;
  const url = `${ILOVA_URL.replace(/#.*$/, "")}#/l/${brend}/videolar`;
  await tg("sendMessage", { chat_id: chat, text: matn.slice(0, 3900), parse_mode: "HTML", disable_web_page_preview: true, reply_markup: { inline_keyboard: [[{ text: "📁 Loyiha", web_app: { url } }]] } }).catch((e) => console.error("sinov tg", e));
}

async function caption(b: any, ota: any, hook: string) {
  const n = ota.natija || {};
  const pm = platformaMatnlari(n.joylash?.matnlar ?? n.matnlar);
  const asl = String(pm.matn.instagram || n.caption || n.matn || "").trim();
  const tana = asl.split("\n").slice(1).join("\n").trim();
  const hav = b.havolalar?.ig && !asl.includes(b.havolalar.ig) ? b.havolalar.ig : "";
  let t = [hook, tana, hav].filter(Boolean).join("\n\n");
  if (v3Ol(b.bilim, b.nom)?.ovoz.dvigatel === "gapiring" && !t.includes("Gapiring")) t = `${t.slice(0, 2200 - GAPIRING_MUALLIF.length - 2).trimEnd()}\n\n${GAPIRING_MUALLIF}`;
  return t.slice(0, 2200);
}

async function joyla(s: any) {
  const a = (await q(`select id, holat, natija from agent_vazifalar where id = $1`, [s.agent_id]))[0];
  if (!a) return null;
  if (a.holat === "xato" || a.holat === "bekor") {
    if ((await q(`update sinovlar set holat = 'xato', izoh = $2, updated_at = now() where id = $1 and holat = 'yasalmoqda' returning id`, [s.id, `Variantlar yasalmadi: ${String(a.natija?.izoh || a.holat).slice(0, 300)}`])).length)
      await egasigaXabar(`⚠️ <b>Sinov #${s.id}</b> · «${esc(s.mavzu)}»\nVariantlar yasalmadi: ${esc(String(a.natija?.izoh || a.holat).slice(0, 300))}`, s.brend_id);
    return `#${s.id} xato`;
  }
  const vl: Variant[] = (Array.isArray(a.natija?.variantlar) ? a.natija.variantlar : []).filter((x: any) => x?.url && x?.hook).slice(0, 3)
    .map((x: any, i: number) => ({ n: Number(x.n) || i + 1, hook: String(x.hook).slice(0, 200), url: String(x.url), davomiylik: Number(x.davomiylik) || null, muqova: x.muqova ? String(x.muqova) : null }));
  if (!["bajarildi", "tasdiq", "tasdiqlandi"].includes(a.holat)) return null;
  if (vl.length < 2) {
    if ((await q(`update sinovlar set holat = 'xato', izoh = $2, updated_at = now() where id = $1 and holat = 'yasalmoqda' returning id`, [s.id, "Agent 2 tadan kam variant qaytardi"])).length)
      await egasigaXabar(`⚠️ <b>Sinov #${s.id}</b> · «${esc(s.mavzu)}»
Agent 2 tadan kam variant qaytardi — sinov o'tkazilmadi. Video oddiy holatda qoldi (joylash mumkin).`, s.brend_id);
    return `#${s.id} xato (variant kam)`;
  }
  // Bir marta: holatni «joylanmoqda» ga o'tkazib olamiz (parallel tick ikki marta joylamasin)
  if (!(await q(`update sinovlar set holat = 'joylanmoqda', updated_at = now() where id = $1 and holat = 'yasalmoqda' returning id`, [s.id])).length) return null;
  const b = await brendTop(s.brend_id);
  const ota = (await q(`select id, kontent_id, natija, zanjir from agent_vazifalar where id = $1`, [s.ota_id]))[0];
  const ig = await zernio.igObunachi(s.brend_id).catch(() => null);
  if (!b || !ota || !ig) {
    await q(`update sinovlar set holat = 'xato', izoh = 'Instagram akkaunti yoki ota video topilmadi', updated_at = now() where id = $1`, [s.id]);
    return `#${s.id} xato (akkaunt)`;
  }
  const tur: zernio.SinovTur = (ig.obunachi ?? 0) >= TRIAL_CHEGARA ? "trial" : "reels";
  const sv = (await q(`select sozlama->>'vaqt' vaqt from brendlar where id = $1`, [s.brend_id]).catch(() => []))[0]?.vaqt;
  const slot = /^\d\d:\d\d$/.test(String(sv || "")) ? String(sv) : "20:00";
  const vaqtlar = joylashVaqtlari(tur, vl.length, slot);
  for (let i = 0; i < vl.length; i++) {
    const x = vl[i];
    try {
      const r = await zernio.postYarat(s.brend_id, { matn: await caption(b, ota, x.hook), media: [{ url: x.url!, tur: "video", muqova: x.muqova }], akkauntlar: [{ id: ig.accountId, platforma: "instagram" }], vaqt: vaqtlar[i], sinov: tur });
      Object.assign(x, { post_id: r.id, vaqt: vaqtlar[i] ?? new Date().toISOString(), tur });
    } catch (e) { x.xato = (e as Error).message.slice(0, 300); }
  }
  const ok = vl.filter((x) => x.post_id);
  await q(`update sinovlar set variantlar = $2::jsonb, holat = $3, izoh = $4, updated_at = now() where id = $1`,
    [s.id, JSON.stringify(vl), ok.length >= 2 ? "joylandi" : "xato", ok.length >= 2 ? null : `Joylanmadi: ${vl.map((x) => x.xato).filter(Boolean).join("; ").slice(0, 500)}`]);
  if (ok.length >= 2) {
    // Ota video endi sinov orqali chiqdi — oddiy joylashda qayta chiqmasin
    await q(`update agent_vazifalar set holat = 'joylandi', natija = coalesce(natija,'{}'::jsonb) || $2::jsonb, updated_at = now() where id = $1`,
      [ota.id, JSON.stringify({ joylash: { brend_id: s.brend_id, holat: "joylandi", post_id: ok[0].post_id, sinov_id: s.id, sana: new Date().toISOString(), vaqt: tur === "reels" ? ok[0].vaqt : null } })]).catch(() => {});
    if (ota.kontent_id) await q(`update kontent_reja set holat = 'chiqdi', zernio_post_id = $2, updated_at = now() where id = $1`, [ota.kontent_id, ok[0].post_id]).catch(() => {});
  }
  const qachon = tur === "trial" ? "hozir (Trial Reels — faqat obunachi bo'lmaganlarga)" : `har biri alohida kunda, ${slot} da (Reels bo'limida, asosiy to'rda emas)`;
  await egasigaXabar(ok.length >= 2
    ? `🧪 <b>Sinov #${s.id}</b> · «${esc(s.mavzu)}»\n${ok.length} ta hook varianti joylandi — ${qachon}.\n${ok.map((x) => `${x.n}. ${esc(x.hook)}`).join("\n")}\nNatija ${SINOV_SOAT} soatdan keyin keladi.`
    : `⚠️ <b>Sinov #${s.id}</b> · «${esc(s.mavzu)}»\nVariantlar joylanmadi: ${esc(vl.map((x) => x.xato).filter(Boolean).join("; ").slice(0, 400))}`, s.brend_id);
  return `#${s.id} joylandi (${ok.length})`;
}

async function baholaSinov(s: any) {
  const vl: Variant[] = Array.isArray(s.variantlar) ? s.variantlar : [];
  const ok = vl.filter((x) => x.post_id);
  const oxirgi = Math.max(...ok.map((x) => Date.parse(String(x.vaqt || "").length === 19 ? `${x.vaqt}+05:00` : String(x.vaqt)) || 0));
  if (!oxirgi || Date.now() < oxirgi + SINOV_SOAT * 3600e3) return null;
  if (!(await q(`update sinovlar set holat = 'baholanmoqda', updated_at = now() where id = $1 and holat = 'joylandi' returning id`, [s.id])).length) return null;
  for (const x of ok) x.natija = await zernio.postAnalitika(s.brend_id, String(x.post_id)).catch(() => null);
  const h = bahola(ok.map((x) => ({ n: x.n, natija: x.natija })));
  if (h.golib == null) {
    // Ma'lumot hali kelmagan — keyingi tick'da qayta (6 soatdan keyin)
    await q(`update sinovlar set holat = 'joylandi', variantlar = $2::jsonb, updated_at = now() where id = $1`, [s.id, JSON.stringify(vl)]);
    return `#${s.id} natija hali yo'q`;
  }
  const g = ok.find((x) => x.n === h.golib)!;
  await q(`update sinovlar set holat = 'baholandi', variantlar = $2::jsonb, natija = $3::jsonb, updated_at = now() where id = $1`, [s.id, JSON.stringify(vl), JSON.stringify(h)]);
  const satr = h.jadval.map((r) => `${r.n === h.golib ? "🏆" : "▫️"} ${r.n}. ${esc(ok.find((x) => x.n === r.n)?.hook || "")} — ko'rish ${r.korish}, tomosha ${foiz(r.tomosha_foiz)}, skip ${r.skip == null ? "—" : Math.round(r.skip) + " %"}, yuborish ${foiz(r.yuborish, 2)}`).join("\n");
  await X.yoz(s.brend_id, "saboq", `Sinov #${s.id} «${s.mavzu}»: hook «${g.hook}» yutdi${h.aniq ? "" : " (taxminiy)"} — ${h.sabab}. Variantlar: ${ok.map((x) => `«${x.hook}»`).join(" / ")}`, "chat", s.agent_id).catch(() => {});
  await egasigaXabar(`🏁 <b>Sinov #${s.id}</b> · «${esc(s.mavzu)}»\n${satr}\n\nG'olib: <b>${h.golib}</b>${h.aniq ? "" : " (taxminiy — farq kichik yoki qamrov < " + MIN_QAMROV + ")"}. ${esc(h.sabab)}.\nSaboq loyiha xotirasiga yozildi.`, s.brend_id);
  return `#${s.id} baholandi → ${h.golib}`;
}

export async function tekshir() {
  await jadval();
  const ishlar: string[] = [];
  const yangi = await q(`select * from sinovlar where holat = 'yasalmoqda' and agent_id is not null and created_at > now() - interval '7 days' order by id limit 5`);
  for (const s of yangi) { try { const r = await joyla(s); if (r) ishlar.push(r); } catch (e) { console.error("sinov joyla", s.id, e); } }
  // Baholashni qayta urinish — 6 soatda bir marta
  const eski = await q(`select * from sinovlar where holat = 'joylandi' and updated_at < now() - interval '6 hours' order by id limit 5`);
  for (const s of eski) { try { const r = await baholaSinov(s); if (r) ishlar.push(r); } catch (e) { console.error("sinov bahola", s.id, e); } }
  // Yarim yo'lda qolgan holatlar (funksiya vaqti tugagan) — 30 daqiqadan keyin qaytariladi
  await q(`update sinovlar set holat = case holat when 'joylanmoqda' then 'xato' else 'joylandi' end,
             izoh = case holat when 'joylanmoqda' then 'Joylash yarim yo''lda to''xtadi — Zernio kalendarini tekshiring' else izoh end, updated_at = now()
           where holat in ('joylanmoqda','baholanmoqda') and updated_at < now() - interval '30 minutes'`).catch(() => {});
  return { ishlar };
}

export async function royxat(b: { brend_id?: unknown; ota_id?: unknown }) {
  await jadval();
  const l = await q(`select id, brend_id, ota_id, agent_id, mavzu, hooklar, variantlar, holat, natija, izoh, created_at, updated_at from sinovlar
                     where ($1::int is null or brend_id = $1) and ($2::int is null or ota_id = $2) order by id desc limit 30`,
    [b.brend_id ? Number(b.brend_id) : null, b.ota_id ? Number(b.ota_id) : null]);
  return { items: l };
}

export async function bekor(b: { id: unknown }) {
  await jadval();
  const r = await q(`update sinovlar set holat = 'bekor', updated_at = now() where id = $1 and holat = 'yasalmoqda' returning id, agent_id`, [Number(b.id)]);
  if (!r.length) return { xato: "Faqat hali joylanmagan sinov bekor qilinadi (joylanganlari Zernio'da qoladi)" };
  if (r[0].agent_id) await q(`update agent_vazifalar set holat = 'bekor', updated_at = now() where id = $1 and holat in ('navbatda','jarayonda')`, [r[0].agent_id]).catch(() => {});
  return { ok: true };
}
