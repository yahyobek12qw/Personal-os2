// O'CHIRISH — FAQAT EGASINING RUXSATI BILAN (egasi qarori, 2026-11-25).
// Agentlar (ishlab chiqaruvchi «avtonom agent», nazoratchi, operator) kalendar bandlarini, Studiya OS'dagi videolarni
// va kanaldagi postlarni o'chira oladi — lekin hech qachon o'zi emas: so'rov yuboradi → egasiga Telegram xabari va
// «Avtonom agent» → «Sizdan kerak»da karta → egasi «Ha, o'chir» bosgandagina o'chadi. «Yo'q» yoki 72 soat javobsiz —
// hech narsa o'chmaydi. Agent so'rovdan keyin kutmaydi, ishini davom ettiradi; natijani ochirishHolat bilan ko'radi.
import { q } from "./db";
import * as zernio from "./zernio";
import { tg, esc, ILOVA_URL } from "./telegram";
import { hozirToshkent } from "./v2";

export type Tur = "kalendar" | "video" | "post" | "xotira" | "reja" | "sozlama";
export const TURLAR: Tur[] = ["kalendar", "video", "post", "xotira", "reja", "sozlama"];
const KIM: Record<string, string> = { nazoratchi: "Nazoratchi", avtonom: "Avtonom agent", operator: "Operator" };
const MAKS = 30;
const ESKIRISH_SOAT = 72;

const egasi = () => String(process.env.ALLOWED_CHAT_ID || "");
const ilova = (ekran: string) => `${ILOVA_URL.replace(/#.*$/, "")}#${ekran}`;
const uuidmi = (s: unknown) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s ?? ""));
const sanami = (s: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(s ?? ""));
const qisqaSana = (s: unknown) => (sanami(s) ? `${String(s).slice(8, 10)}.${String(s).slice(5, 7)}` : "");

let tayyor: Promise<void> | null = null;
export function jadval() {
  return (tayyor ||= (async () => {
    await q(`create table if not exists ochirish_sorov (id serial primary key, brend_id int not null, tur text not null, idlar text[] not null,
             obyektlar jsonb not null default '[]'::jsonb, sabab text, kim text not null default 'avtonom', agent_id int,
             holat text not null default 'kutilmoqda', natija jsonb, izoh text, created_at timestamptz default now(), hal_at timestamptz)`);
    await q(`create index if not exists ochirish_sorov_holat on ochirish_sorov (holat, brend_id, id desc)`);
  })().catch((e) => { tayyor = null; throw e; }));
}

async function jurnal(brend: number, matn: string, agentId: number | null = null) {
  await q(`insert into menejer_jurnal (brend_id, sana, amal, matn, agent_id) values ($1, $2, 'ochirish', $3, $4)`, [brend, hozirToshkent().sana, matn.slice(0, 1000), agentId]).catch(() => {});
}

// ---------------- Obyektlar: egasiga nima o'chishini aniq ko'rsatish uchun ----------------
type Obyekt = { id: string; nom: string; sana?: string | null; holat?: string | null; havola?: string | null; platformalar?: string[]; muqova?: string | null; izoh?: string | null };

const BAND_HOLAT: Record<string, string> = { goya: "g'oya", ssenariy: "ssenariy", ishlab_chiqarish: "ishlab chiqarilmoqda", tayyor: "video tayyor", rejalashtirildi: "rejalangan", chiqdi: "chiqqan", bekor: "bekor qilingan" };
async function kalendarObyektlar(bid: number, b: any): Promise<{ items: Obyekt[]; xato?: string }> {
  let idlar = (Array.isArray(b.idlar) ? b.idlar : b.id ? [b.id] : []).map(String);
  if (!idlar.length && sanami(b.bosh) && sanami(b.oxir)) {
    // Davr bo'yicha tozalash: shu loyihaning davrdagi barcha bandlari (chiqqanlari tarix sifatida qoladi, agar aniq so'ralmasa)
    const chiqqan = b.chiqqan === true;
    idlar = (await q(`select id::text id from kontent_reja where brend_id = $1 and sana between $2 and $3 ${chiqqan ? "" : "and holat <> 'chiqdi'"} order by sana, vaqt nulls last limit ${MAKS + 1}`, [bid, b.bosh, b.oxir])).map((r: any) => r.id);
    if (!idlar.length) return { items: [], xato: `${b.bosh} … ${b.oxir} da bu loyihaning o'chiriladigan bandi yo'q` };
  }
  if (!idlar.length) return { items: [], xato: "idlar (kalendar band id) yoki bosh + oxir (YYYY-MM-DD) kerak" };
  if (idlar.length > MAKS) return { items: [], xato: `Bitta so'rovda ${MAKS} tagacha band — davrni qisqartir` };
  if (idlar.some((x: string) => !uuidmi(x))) return { items: [], xato: "Kalendar band id noto'g'ri (uuid bo'lishi kerak — kalendarRoyxat dan ol)" };
  const r = await q(`select id::text id, nom, holat, brend_id, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt, format, zernio_post_id from kontent_reja where id = any($1::uuid[])`, [idlar]);
  const begona = r.filter((x: any) => Number(x.brend_id) !== bid);
  if (begona.length) return { items: [], xato: "Band boshqa loyihaniki (brend_id ni tekshiring)" };
  if (r.length < idlar.length) return { items: [], xato: `${idlar.length - r.length} ta band topilmadi (allaqachon o'chgan bo'lishi mumkin)` };
  return { items: r.map((x: any) => ({ id: x.id, nom: String(x.nom || "").slice(0, 140), sana: x.sana, holat: BAND_HOLAT[x.holat] || x.holat, izoh: [x.vaqt, x.format === "uzun" ? "16:9" : x.format ? "9:16" : null, x.zernio_post_id ? "rejali post bor" : null].filter(Boolean).join(" · ") || null })) };
}

async function videoObyektlar(bid: number, b: any): Promise<{ items: Obyekt[]; xato?: string }> {
  const idlar = (Array.isArray(b.idlar) ? b.idlar : b.id ? [b.id] : []).map((x: unknown) => Number(x)).filter((x: number) => Number.isInteger(x) && x > 0);
  if (!idlar.length) return { items: [], xato: "idlar: video vazifa id lari kerak (agentPanel / loyihaVideolar dan)" };
  if (idlar.length > MAKS) return { items: [], xato: `Bitta so'rovda ${MAKS} tagacha video` };
  const r = await q(`select id, tur, bosqich, holat, brend_id, updated_at, buyruq, natija->>'sarlavha' sarlavha, zanjir->'ssenariy'->>'nom' snom, zanjir->>'avto' avto,
                       natija->'joylash' joylash, natija->>'muqova' muqova, natija->>'toliq_url' url1, natija->>'media_url' url2
                     from agent_vazifalar where id = any($1::int[])`, [idlar]);
  if (r.some((x: any) => Number(x.brend_id) !== bid)) return { items: [], xato: "Video boshqa loyihaniki (brend_id ni tekshiring)" };
  if (r.length < idlar.length) return { items: [], xato: `${idlar.length - r.length} ta video topilmadi` };
  const ish = r.filter((x: any) => ["navbatda", "olindi", "ishlanmoqda"].includes(x.holat));
  if (ish.length) return { items: [], xato: `#${ish.map((x: any) => x.id).join(", #")} hali ishlanmoqda — o'chirish emas, vazifaBekor qil` };
  if (r.some((x: any) => x.avto === "ochirildi")) return { items: [], xato: "Bu video allaqachon o'chirilgan" };
  return {
    items: r.map((x: any) => {
      const j = x.joylash || {};
      const hv = Array.isArray(j.havolalar) ? j.havolalar.filter((h: any) => h?.havola) : [];
      return {
        id: String(x.id), nom: String(x.sarlavha || x.snom || String(x.buyruq || "").split("\n")[0].replace(/^Studiya OS chatidan( [A-Z' ]+?)?:\s*/, "") || `#${x.id}`).slice(0, 140),
        sana: String(j.sana || x.updated_at || "").slice(0, 10) || null, holat: x.holat === "joylandi" ? (j.post_id ? "joylangan" : "joylandi") : x.holat,
        havola: hv[0]?.havola || null, platformalar: hv.map((h: any) => String(h.platforma)), muqova: x.muqova || null,
        izoh: j.post_id ? "kanaldagi posti ham o'chadi (Instagram API o'chirmaydi)" : null,
      };
    }),
  };
}

async function postObyektlar(bid: number, b: any): Promise<{ items: Obyekt[]; xato?: string }> {
  const idlar = (Array.isArray(b.idlar) ? b.idlar : b.post_id ? [b.post_id] : b.id ? [b.id] : []).map((x: unknown) => String(x).trim()).filter((x: string) => /^[\w-]{6,64}$/.test(x));
  if (!idlar.length) return { items: [], xato: "idlar: Zernio post_id lari kerak (loyihaPostlar dan)" };
  if (idlar.length > 10) return { items: [], xato: "Bitta so'rovda 10 tagacha post" };
  const items: Obyekt[] = [];
  for (const pid of idlar) {
    const h: any = await zernio.postHolati(bid, pid).catch((e) => ({ xato: (e as Error).message }));
    if (h?.xato) return { items: [], xato: `Post ${pid} Zernio'da topilmadi: ${String(h.xato).slice(0, 160)}` };
    const v = (await q(`select natija->>'sarlavha' s, zanjir->'ssenariy'->>'nom' n from agent_vazifalar where brend_id = $1 and natija->'joylash'->>'post_id' = $2 limit 1`, [bid, pid]).catch(() => []))[0];
    const hv = h.platformalar.filter((p: any) => p.havola);
    items.push({
      id: pid, nom: String(v?.s || v?.n || "Post").slice(0, 140), sana: String(h.vaqt || "").slice(0, 10) || null, holat: h.holat,
      havola: hv[0]?.havola || null, platformalar: h.platformalar.map((p: any) => String(p.platforma)),
      izoh: h.platformalar.some((p: any) => p.platforma === "instagram" && p.holat === "published") ? "Instagram'dagisini API o'chirmaydi — qo'lda arxivlash kerak bo'ladi" : null,
    });
  }
  return { items };
}

// Loyiha xotirasi (qoida, niyat, saboq, trend…): eskirgan yo'nalishdagi yozuvlarni tozalash (egasi qarori, 2026-11-25)
const MAKS_X = 120;
async function xotiraObyektlar(bid: number, b: any): Promise<{ items: Obyekt[]; xato?: string }> {
  const idlar = (Array.isArray(b.idlar) ? b.idlar : b.id ? [b.id] : []).map((x: unknown) => Number(x)).filter((x: number) => Number.isInteger(x) && x > 0);
  if (!idlar.length) return { items: [], xato: "idlar: loyiha xotirasi yozuv id lari kerak (action xotira dan)" };
  if (idlar.length > MAKS_X) return { items: [], xato: `Bitta so'rovda ${MAKS_X} tagacha yozuv` };
  const r = await q(`select id, brend_id, tur, matn, to_char(created_at at time zone 'Asia/Tashkent','YYYY-MM-DD') sana from loyiha_xotira where id = any($1::int[]) order by id`, [idlar]);
  if (r.some((x: any) => Number(x.brend_id) !== bid)) return { items: [], xato: "Yozuv boshqa loyihaniki (brend_id ni tekshiring)" };
  if (r.length < idlar.length) return { items: [], xato: `${idlar.length - r.length} ta yozuv topilmadi (allaqachon o'chgan bo'lishi mumkin)` };
  return { items: r.map((x: any) => ({ id: String(x.id), nom: `[${x.tur}] ${String(x.matn || "").replace(/\s+/g, " ").slice(0, 130)}`, sana: x.sana, holat: x.tur })) };
}

// Reja (yil/oy/hafta): eskirgan yo'nalishdagi rejani bekor qilish — boshlanmagan bandlari ham bekor bo'ladi
async function rejaObyektlar(bid: number, b: any): Promise<{ items: Obyekt[]; xato?: string }> {
  const idlar = (Array.isArray(b.idlar) ? b.idlar : b.id ? [b.id] : []).map((x: unknown) => Number(x)).filter((x: number) => Number.isInteger(x) && x > 0);
  if (!idlar.length) return { items: [], xato: "idlar: reja id lari kerak (action rejalar dan)" };
  if (idlar.length > MAKS) return { items: [], xato: `Bitta so'rovda ${MAKS} tagacha reja` };
  const r = await q(`select id, brend_id, davr, nom, holat, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir from loyiha_reja where id = any($1::int[]) order by id`, [idlar]);
  if (r.some((x: any) => Number(x.brend_id) !== bid)) return { items: [], xato: "Reja boshqa loyihaniki (brend_id ni tekshiring)" };
  if (r.length < idlar.length) return { items: [], xato: `${idlar.length - r.length} ta reja topilmadi` };
  return { items: r.map((x: any) => ({ id: String(x.id), nom: `${x.davr === "yil" ? "Yillik" : x.davr === "oy" ? "Oylik" : "Haftalik"} reja: ${String(x.nom || "").slice(0, 120)}`, sana: x.bosh, holat: x.holat, izoh: `${x.bosh} … ${x.oxir}` })) };
}

// Loyiha sozlamasini o'zgartirish (tavsif, video turlari, pivot yo'nalishini olib tashlash) — egasi «Ha» bosgandagina
const SOZ_TURLAR = ["prava", "faktlar", "top", "mif", "qanday", "maslahat", "tushuntirish", "tarix", "texno_tarix", "sir", "vahima", "hikoya", "masal", "bolalar", "integratsiya", "sahna", "qonun", "skit", "ijtimoiy", "seriya"];
async function sozlamaObyektlar(bid: number, b: any): Promise<{ items: Obyekt[]; xato?: string }> {
  const oz = b.ozgarish && typeof b.ozgarish === "object" ? b.ozgarish : {};
  const br = (await q(`select tavsif, sozlama from brendlar where id = $1`, [bid]))[0] || {};
  const items: Obyekt[] = [];
  if (typeof oz.tavsif === "string" && oz.tavsif.trim().length >= 10) items.push({ id: "tavsif", nom: `Tavsif → «${oz.tavsif.trim().slice(0, 600)}»`, izoh: `hozir: «${String(br.tavsif || "—").slice(0, 120)}»` });
  if (Array.isArray(oz.turlar) && oz.turlar.length) {
    const t = oz.turlar.map(String).filter((x: string) => SOZ_TURLAR.includes(x));
    if (!t.length) return { items: [], xato: "turlar: ma'lum video turi id lari kerak" };
    items.push({ id: "turlar", nom: `Video turlari → ${t.join(", ")}`, izoh: `hozir: ${(br.sozlama?.turlar || []).join(", ") || "—"}` });
  }
  if (oz.pivot_ochir === true && br.sozlama?.pivot) items.push({ id: "pivot", nom: `Eski yo'nalish (pivot) olib tashlanadi: «${String(br.sozlama.pivot.yonalish || "").slice(0, 120)}»` });
  if (!items.length) return { items: [], xato: "ozgarish: {tavsif?, turlar?, pivot_ochir?} dan kamida bittasi kerak" };
  return { items };
}

const OBYEKT: Record<Tur, (bid: number, b: any) => Promise<{ items: Obyekt[]; xato?: string }>> = { kalendar: kalendarObyektlar, video: videoObyektlar, post: postObyektlar, xotira: xotiraObyektlar, reja: rejaObyektlar, sozlama: sozlamaObyektlar };
const TUR_NOM: Record<Tur, (n: number) => string> = {
  kalendar: (n) => `${n} ta kalendar bandi`,
  video: (n) => (n === 1 ? "video" : `${n} ta video`),
  post: (n) => (n === 1 ? "kanaldagi post" : `${n} ta kanaldagi post`),
  xotira: (n) => `${n} ta xotira yozuvi`,
  reja: (n) => (n === 1 ? "reja" : `${n} ta reja`),
  sozlama: (n) => (n === 1 ? "sozlama o'zgarishi" : `${n} ta sozlama o'zgarishi`),
};
const FEL = (tur: string) => (tur === "sozlama" ? "o'zgartirishga" : "o'chirishga");

// ---------------- So'rov (agent) ----------------
export async function sorov(b: any) {
  await jadval();
  const bid = Number(b.brend_id);
  const tur = String(b.tur || "") as Tur;
  if (!Number.isFinite(bid) || bid <= 0) return { xato: "brend_id kerak" };
  if (!TURLAR.includes(tur)) return { xato: `tur: ${TURLAR.join(" | ")}` };
  const br = (await q(`select id, nom from brendlar where id = $1`, [bid]))[0];
  if (!br) return { xato: "Loyiha topilmadi" };
  const sabab = String(b.sabab || "").trim().slice(0, 800);
  if (sabab.length < 8) return { xato: "sabab: nega o'chirish kerakligini egasi tushunadigan oddiy tilda yoz" };
  const o = await OBYEKT[tur](bid, b);
  if (o.xato) return { xato: o.xato };
  const idlar = o.items.map((x) => x.id);
  if (tur === "sozlama") (o.items as any[]).forEach((x) => { x.qiymat = x.id === "tavsif" ? String(b.ozgarish.tavsif).trim().slice(0, 600) : x.id === "turlar" ? b.ozgarish.turlar.map(String).filter((t: string) => SOZ_TURLAR.includes(t)) : true; });
  // Takror so'rov bo'lmasin: kutilayotgan so'rovda shu narsa bor — o'sha so'rov qaytadi
  const bor = (await q(`select id from ochirish_sorov where brend_id = $1 and tur = $2 and holat = 'kutilmoqda' and idlar && $3::text[] order by id limit 1`, [bid, tur, idlar]))[0];
  if (bor) return { ok: true, sorov_id: bor.id, holat: "kutilmoqda", takror: true, izoh: "Bu narsa uchun so'rov allaqachon egasida — kutma, ishingni davom ettir" };
  // Egasi yaqinda rad etgan narsani qayta so'rama
  const rad = (await q(`select id, izoh, to_char(hal_at at time zone 'Asia/Tashkent','DD.MM') sana from ochirish_sorov where brend_id = $1 and tur = $2 and holat = 'rad' and idlar && $3::text[] and hal_at > now() - interval '14 days' order by id desc limit 1`, [bid, tur, idlar]))[0];
  if (rad) return { xato: `Egasi buni ${rad.sana} da rad etgan (so'rov #${rad.id}${rad.izoh ? `: ${rad.izoh}` : ""}) — qayta so'rama, o'chirmasdan ishla` };
  const agentId = Number(b.agent_id) || null;
  let kim = String(b.kim || "").toLowerCase();
  if (!KIM[kim]) {
    const v = agentId ? (await q(`select bosqich from agent_vazifalar where id = $1`, [agentId]).catch(() => []))[0] : null;
    kim = String(v?.bosqich || "").startsWith("nazorat") ? "nazoratchi" : "avtonom";
  }
  const r = (await q(`insert into ochirish_sorov (brend_id, tur, idlar, obyektlar, sabab, kim, agent_id) values ($1, $2, $3::text[], $4::jsonb, $5, $6, $7) returning id`,
    [bid, tur, idlar, JSON.stringify(o.items), sabab, kim, agentId]))[0];
  await jurnal(bid, `${KIM[kim]} ${FEL(tur)} ruxsat so'radi (#${r.id}): ${TUR_NOM[tur](idlar.length)} — ${sabab.slice(0, 300)}`, agentId);
  await xabar(r.id, br.nom, tur, o.items, sabab, kim);
  return { ok: true, sorov_id: r.id, holat: "kutilmoqda", izoh: "Egasi «Ha, o'chir» bosgandagina o'chadi. Kutma — ishingni davom ettir; natijani ochirishHolat bilan ko'r." };
}

async function xabar(id: number, loyiha: string, tur: Tur, items: Obyekt[], sabab: string, kim: string) {
  if (!egasi()) return;
  const qator = items.slice(0, 8).map((x) => `• ${x.sana ? qisqaSana(x.sana) + " " : ""}«${esc(x.nom.slice(0, 70))}»${x.havola ? ` — ${esc(x.havola)}` : x.platformalar?.length ? ` (${esc(x.platformalar.join(", "))})` : ""}`).join("\n");
  const matn = `${tur === "sozlama" ? "⚙️" : "🗑"} <b>${esc(loyiha)}</b> · ${esc(KIM[kim] || kim)} ${FEL(tur)} ruxsat so'rayapti\n<b>${esc(TUR_NOM[tur](items.length))}</b>:\n${qator}${items.length > 8 ? `\n… yana ${items.length - 8} ta` : ""}\n\nSabab: ${esc(sabab.slice(0, 500))}\n\nSiz «Ha» demaguningizcha hech narsa ${tur === "sozlama" ? "o'zgarmaydi" : "o'chmaydi"}. ${ESKIRISH_SOAT} soat javob bo'lmasa — so'rov bekor bo'ladi.`;
  await tg("sendMessage", { chat_id: egasi(), text: matn.slice(0, 3900), parse_mode: "HTML", disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [[{ text: "🗑 Ko'rib chiqish (Ha / Yo'q)", web_app: { url: ilova(`/agent?ochir=${id}`) } }]] } }).catch((e) => console.error("ochirish tg", e));
}

// ---------------- Ro'yxat (panel va agent) ----------------
export async function royxat(a: { brend_id?: number | null; kun?: number } = {}) {
  await jadval();
  const kun = Math.min(30, Math.max(1, Number(a.kun) || 3));
  const r = await q(`select s.id, s.brend_id, b.nom loyiha, b.rang, s.tur, s.obyektlar, s.sabab, s.kim, s.agent_id, s.holat, s.natija, s.izoh, s.created_at, s.hal_at
                     from ochirish_sorov s left join brendlar b on b.id = s.brend_id
                     where ($1::int is null or s.brend_id = $1) and (s.holat = 'kutilmoqda' or s.hal_at > now() - make_interval(days => $2::int))
                     order by s.holat = 'kutilmoqda' desc, s.id desc limit 40`, [a.brend_id ?? null, kun]);
  const items = r.map((x: any) => ({ ...x, kim_nom: KIM[x.kim] || x.kim, tur_nom: TUR_NOM[x.tur as Tur]?.((x.obyektlar || []).length) || x.tur, eskiradi: x.holat === "kutilmoqda" ? new Date(new Date(x.created_at).getTime() + ESKIRISH_SOAT * 3600e3).toISOString() : null }));
  return { kutilmoqda: items.filter((x: any) => x.holat === "kutilmoqda"), oxirgi: items.filter((x: any) => x.holat !== "kutilmoqda") };
}

export async function kutilmoqdaSoni(): Promise<number> {
  await jadval();
  return Number((await q(`select count(*)::int n from ochirish_sorov where holat = 'kutilmoqda'`))[0]?.n ?? 0);
}

// Agent uchun: o'z so'rovlari holati (14 kun)
export async function holat(b: any) {
  await jadval();
  const bid = Number(b.brend_id);
  if (!Number.isFinite(bid)) return { xato: "brend_id kerak" };
  const r = await q(`select id, tur, holat, sabab, izoh, natija->>'xulosa' xulosa, idlar, to_char(created_at at time zone 'Asia/Tashkent','DD.MM HH24:MI') sorandi, to_char(hal_at at time zone 'Asia/Tashkent','DD.MM HH24:MI') hal
                     from ochirish_sorov where brend_id = $1 and created_at > now() - interval '14 days' order by id desc limit 20`, [bid]);
  return { items: r, eslatma: "kutilmoqda — egasi hali javob bermadi (kutma); bajarildi/qisman — o'chdi (xulosaga qara); rad — egasi rozi emas, qayta so'rama; eskirdi — javobsiz qoldi, hech narsa o'chmadi" };
}

// ---------------- Javobsiz so'rovlar (avtopilot tick) ----------------
export async function eskirt(): Promise<string[]> {
  await jadval();
  const r = await q(`update ochirish_sorov set holat = 'eskirdi', hal_at = now() where holat = 'kutilmoqda' and created_at < now() - make_interval(hours => $1::int) returning id, brend_id, tur, idlar`, [ESKIRISH_SOAT]);
  for (const x of r) await jurnal(x.brend_id, `O'chirish so'rovi #${x.id} (${TUR_NOM[x.tur as Tur]?.(x.idlar.length) || x.tur}) ${ESKIRISH_SOAT} soat javobsiz qoldi — hech narsa o'chirilmadi`);
  return r.map((x: any) => `o'chirish so'rovi #${x.id} eskirdi`);
}

// ---------------- Egasining qarori ----------------
export async function qaror(idX: unknown, qarorX: unknown, izohX?: unknown) {
  await jadval();
  const id = Number(idX);
  const qr = String(qarorX || "");
  if (!["ha", "yoq"].includes(qr)) return { xato: "qaror: ha | yoq" };
  const izoh = String(izohX || "").trim().slice(0, 500) || null;
  // Atomar: bir so'rov bir marta hal qilinadi (ikki qurilmadan bosilsa ham)
  const s = (await q(`update ochirish_sorov set holat = $2, izoh = $3, hal_at = now() where id = $1 and holat = 'kutilmoqda' returning *`, [id, qr === "ha" ? "bajarilmoqda" : "rad", izoh]))[0];
  if (!s) {
    const h = (await q(`select holat from ochirish_sorov where id = $1`, [id]))[0];
    return { xato: h ? `So'rov allaqachon hal qilingan (${h.holat})` : "So'rov topilmadi" };
  }
  const nom = TUR_NOM[s.tur as Tur]?.(s.idlar.length) || s.tur;
  if (qr === "yoq") {
    await jurnal(s.brend_id, `Egasi o'chirishni RAD etdi (#${s.id}, ${nom})${izoh ? `: ${izoh}` : ""} — o'chirilmaydi, qayta so'ralmaydi`, s.agent_id);
    return { ok: true, holat: "rad" };
  }
  const sabab = `egasi tasdiqladi (#${s.id}): ${String(s.sabab || "").slice(0, 300)}`;
  const natija: Array<{ id: string; ok: boolean; matn: string; qoldi?: Array<{ platforma: string; havola: string | null; sabab: string }> }> = [];
  for (const oid of s.idlar as string[]) {
    try {
      if (s.tur === "kalendar") natija.push(await bandOchir(s.brend_id, oid, sabab));
      else if (s.tur === "video") natija.push(await videoOchir(s.brend_id, Number(oid), sabab));
      else if (s.tur === "xotira") natija.push(await xotiraOchir(s.brend_id, Number(oid)));
      else if (s.tur === "reja") natija.push(await rejaBekor(s.brend_id, Number(oid)));
      else if (s.tur === "sozlama") natija.push(await sozlamaQollash(s.brend_id, oid, (s.obyektlar || []).find((x: any) => x.id === oid)?.qiymat));
      else natija.push(await postOchirish(s.brend_id, oid));
    } catch (e) { natija.push({ id: oid, ok: false, matn: `xato: ${(e as Error).message.slice(0, 200)}` }); }
  }
  // Instagram'dagi postni API o'chirmaydi — egasiga aniq vazifa (havolasi bilan) «Sizdan kerak»da turadi
  const qoldi = natija.flatMap((x) => x.qoldi || []);
  if (qoldi.length) {
    await q(`insert into egasi_vazifa (brend_id, matn, sabab, muddat) values ($1, $2, $3, now() + interval '2 days')`,
      [s.brend_id, `Qo'lda o'chiring yoki arxivlang: ${qoldi.map((p) => `${p.platforma}${p.havola ? ` ${p.havola}` : ""}`).join(", ")}`.slice(0, 600), `O'chirish so'rovi #${s.id}: ${qoldi[0].sabab}`.slice(0, 400)]).catch(() => {});
  }
  const ok = natija.filter((x) => x.ok).length;
  const yakun = ok === natija.length && !qoldi.length ? "bajarildi" : ok ? "qisman" : "xato";
  const xulosa = `${ok}/${natija.length} o'chirildi${qoldi.length ? `; qo'lda: ${qoldi.map((p) => p.platforma).join(", ")}` : ""}`;
  await q(`update ochirish_sorov set holat = $2, natija = $3::jsonb where id = $1`, [s.id, yakun, JSON.stringify({ xulosa, items: natija })]);
  await jurnal(s.brend_id, `Egasi tasdiqladi — o'chirildi (#${s.id}, ${nom}): ${natija.map((x) => x.matn).join("; ").slice(0, 700)}`, s.agent_id);
  return { ok: yakun !== "xato", holat: yakun, xulosa, items: natija };
}

// ---------------- Bajaruvchilar (faqat qaror() chaqiradi — egasi tasdiqlagandan keyin) ----------------
// Kalendar bandi: rejali (hali chiqmagan) posti bekor qilinadi, bog'liq ishlar to'xtaydi, band o'chiriladi.
// Kanalga chiqqan post qoladi — uni o'chirish alohida («post» so'rovi).
async function bandOchir(bid: number, id: string, sabab: string) {
  const k = (await q(`select id::text id, nom, holat, brend_id, to_char(sana,'YYYY-MM-DD') sana, zernio_post_id from kontent_reja where id = $1::uuid`, [id]))[0];
  if (!k) return { id, ok: true, matn: "band allaqachon yo'q" };
  if (Number(k.brend_id) !== bid) return { id, ok: false, matn: "band boshqa loyihaniki" };
  let post = "";
  if (k.zernio_post_id) {
    const r: any = await zernio.rejaliOchir(bid, String(k.zernio_post_id)).catch((e) => ({ ok: false, holat: (e as Error).message }));
    post = r.ok ? ", rejali post bekor qilindi" : ["published", "partial"].includes(String(r.holat)) ? ", kanaldagi post qoldi" : "";
  }
  await q(`update agent_vazifalar set holat = case when holat = 'navbatda' then 'bekor' else holat end,
             zanjir = coalesce(zanjir, '{}'::jsonb) || '{"avto":"bekor"}'::jsonb, updated_at = now()
           where kontent_id::text = $1 and coalesce(zanjir->>'avto', '') not in ('joylandi', 'ochirildi') and holat not in ('joylandi', 'bekor')`, [k.id]).catch(() => {});
  let usul = "o'chirildi";
  try { await q(`delete from kontent_reja where id = $1::uuid`, [k.id]); }
  catch {
    // Boshqa jadval bandga bog'langan bo'lsa — kalendardan yashiriladi
    await q(`update kontent_reja set holat = 'bekor', izoh = coalesce(izoh, '') || E'\n[o''chirildi] ' || $2, updated_at = now() where id = $1::uuid`, [k.id, sabab.slice(0, 300)]);
    usul = "kalendardan olib tashlandi";
  }
  return { id, ok: true, matn: `${qisqaSana(k.sana)} «${String(k.nom).slice(0, 60)}» ${usul}${post}` };
}

// Video: Studiya OS'dan o'chiriladi (ro'yxatlardan yo'qoladi, zanjir to'xtaydi); joylangan yoki rejalangan bo'lsa — kanaldan ham.
export async function videoOchir(bid: number, id: number, sabab: string) {
  const v = (await q(`select id, brend_id, holat, natija, zanjir from agent_vazifalar where id = $1`, [id]))[0];
  if (!v) return { id: String(id), ok: true, matn: `#${id} allaqachon yo'q` };
  if (Number(v.brend_id) !== bid) return { id: String(id), ok: false, matn: `#${id} boshqa loyihaniki` };
  const n = v.natija || {}, j = n.joylash || {};
  const nom = String(n.sarlavha || v.zanjir?.ssenariy?.nom || `#${id}`).slice(0, 60);
  let kanal = "", qoldi: Array<{ platforma: string; havola: string | null; sabab: string }> = [];
  if (j.post_id && !j.ochirildi) {
    const r = await zernio.postOchir(bid, String(j.post_id)).catch((e) => ({ xato: (e as Error).message }) as any);
    if (r?.xato) kanal = /404|not found/i.test(String(r.xato)) ? ", kanalda post yo'q edi" : `, kanaldagi postni o'chirib bo'lmadi: ${String(r.xato).slice(0, 120)}`;
    else { kanal = r.olindi.length ? `, kanaldan ham olindi (${r.olindi.map((p: any) => p.platforma).join(", ")})` : ""; qoldi = r.qoldi; }
  }
  // Keyin ulangan akkauntlarga qo'shimcha postlar (Z.qoshimchaJoyla) ham o'chadi
  for (const x of Array.isArray(j.qoshimcha) ? j.qoshimcha : []) {
    const r2: any = await zernio.postOchir(bid, String(x.post_id)).catch(() => null);
    if (r2?.olindi?.length) kanal += `, ${r2.olindi.map((p: any) => p.platforma).join(", ")} ham`;
    if (r2?.qoldi?.length) qoldi = [...qoldi, ...r2.qoldi];
  }
  const kanaldaQoldi = /o'chirib bo'lmadi/.test(kanal);
  await q(`update agent_vazifalar set holat = 'bekor', updated_at = now(),
             zanjir = coalesce(zanjir, '{}'::jsonb) || '{"avto":"ochirildi"}'::jsonb,
             natija = coalesce(natija, '{}'::jsonb) || jsonb_build_object('ochirildi', jsonb_build_object('sana', now(), 'sabab', $2::text))
               || case when natija ? 'joylash' then jsonb_build_object('joylash', (natija->'joylash') || jsonb_build_object('ochirildi', $3::boolean, 'hisobot', true)) else '{}'::jsonb end
           where id = $1`, [id, sabab, !kanaldaQoldi]);
  // Shu videodan tug'ilgan, hali navbatda turgan ishlar (nazorat, tahlil) ham to'xtaydi
  await q(`update agent_vazifalar set holat = 'bekor', updated_at = now() where ota_id = $1 and holat = 'navbatda'`, [id]).catch(() => {});
  return { id: String(id), ok: !kanaldaQoldi, matn: `#${id} «${nom}» Studiya OS'dan o'chirildi${kanal}`, qoldi };
}

async function xotiraOchir(bid: number, id: number) {
  const r = await q(`delete from loyiha_xotira where id = $1 and brend_id = $2 returning id`, [id, bid]);
  return { id: String(id), ok: true, matn: r.length ? `xotira #${id} o'chirildi` : `xotira #${id} allaqachon yo'q` };
}

async function rejaBekor(bid: number, id: number) {
  const r = (await q(`select id, nom, holat, brend_id from loyiha_reja where id = $1`, [id]))[0];
  if (!r) return { id: String(id), ok: true, matn: `reja #${id} allaqachon yo'q` };
  if (Number(r.brend_id) !== bid) return { id: String(id), ok: false, matn: `reja #${id} boshqa loyihaniki` };
  await q(`update loyiha_reja set holat = 'bekor', updated_at = now() where id = $1`, [id]);
  await q(`update kontent_reja set holat = 'bekor', updated_at = now() where reja_id = $1 and holat = 'goya'`, [id]).catch(() => {});
  return { id: String(id), ok: true, matn: `reja #${id} «${String(r.nom).slice(0, 60)}» bekor qilindi` };
}

async function sozlamaQollash(bid: number, kalit: string, qiymat: any) {
  if (kalit === "tavsif" && typeof qiymat === "string" && qiymat.trim()) { await q(`update brendlar set tavsif = $2 where id = $1`, [bid, qiymat.trim().slice(0, 600)]); return { id: kalit, ok: true, matn: "tavsif yangilandi" }; }
  if (kalit === "turlar" && Array.isArray(qiymat) && qiymat.length) { await q(`update brendlar set sozlama = coalesce(sozlama, '{}'::jsonb) || jsonb_build_object('turlar', $2::jsonb) where id = $1`, [bid, JSON.stringify(qiymat)]); return { id: kalit, ok: true, matn: `video turlari: ${qiymat.join(", ")}` }; }
  if (kalit === "pivot") { await q(`update brendlar set sozlama = sozlama - 'pivot' where id = $1`, [bid]); return { id: kalit, ok: true, matn: "eski yo'nalish (pivot) olib tashlandi" }; }
  return { id: kalit, ok: false, matn: `noma'lum o'zgarish: ${kalit}` };
}

// Kanaldagi post: chiqmagan — butunlay; chiqqan — har platformadan (Instagram API ruxsat bermaydi → egasiga vazifa)
async function postOchirish(bid: number, pid: string) {
  const r = await zernio.postOchir(bid, pid);
  await q(`update agent_vazifalar set natija = jsonb_set(natija, '{joylash}', coalesce(natija->'joylash', '{}'::jsonb) || '{"ochirildi":true,"hisobot":true}'::jsonb)
           where brend_id = $1 and natija->'joylash'->>'post_id' = $2`, [bid, pid]).catch(() => {});
  await q(`update kontent_reja set zernio_post_id = null, updated_at = now() where brend_id = $1 and zernio_post_id = $2 and holat <> 'chiqdi'`, [bid, pid]).catch(() => {});
  return { id: pid, ok: r.olindi.length > 0 || !r.qoldi.length, matn: `post ${pid}: ${r.olindi.map((p) => p.platforma).join(", ") || "—"} o'chirildi${r.qoldi.length ? `; qoldi: ${r.qoldi.map((p) => p.platforma).join(", ")}` : ""}`, qoldi: r.qoldi };
}

// ---------------- Operator: muddati o'tgan, videosi chiqmagan bandlar ----------------
// Avval operator ularni o'zi yopardi — endi egasidan bitta jamlangan so'rov (loyiha boshiga 12 soatda bir marta).
// Egasi rad etgan yoki kutilayotgan so'rovdagi bandlar qayta so'ralmaydi.
export async function otganBandlarSorov(qulf: (k: string, soat: number) => Promise<boolean>): Promise<string[]> {
  await jadval();
  const out: string[] = [];
  const bugun = hozirToshkent().sana;
  const l = await q(`select k.id::text id, k.brend_id from kontent_reja k join brendlar b on b.id = k.brend_id
                     where b.sozlama->>'rejim' = 'toliq' and k.sana < ($1::date - 1) and k.holat in ('goya', 'ssenariy', 'ishlab_chiqarish')
                       and coalesce(k.turi, 'video') = 'video'
                       and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text
                         and (v.holat in ('navbatda', 'ishlanmoqda') or v.zanjir->>'avto' like 'tekshiruvda:%' or v.zanjir->>'avto' in ('jarayon', 'qayta')))
                       and not exists (select 1 from ochirish_sorov s where s.tur = 'kalendar' and k.id::text = any(s.idlar)
                         and (s.holat = 'kutilmoqda' or (s.holat in ('rad', 'eskirdi') and s.hal_at > now() - interval '14 days')))
                     order by k.sana limit 60`, [bugun]).catch(() => [] as any[]);
  const guruh = new Map<number, string[]>();
  for (const k of l) guruh.set(k.brend_id, [...(guruh.get(k.brend_id) || []), k.id]);
  for (const [bid, idlar] of guruh) {
    if (!(await qulf(`ochir_otgan_${bid}`, 12))) continue;
    const r: any = await sorov({ brend_id: bid, tur: "kalendar", idlar: idlar.slice(0, MAKS), kim: "operator", sabab: "Muddati o'tib ketgan, videosi chiqmagan bandlar — kalendarda osilib turmasin" });
    if (r?.sorov_id && !r.takror) out.push(`muddati o'tgan ${idlar.length} band — egasidan o'chirish so'raldi (#${r.sorov_id})`);
  }
  return out;
}

// ---------------- Agent ko'rsatmalari (prompt bloklari) ----------------
const API = `${(process.env.APP_URL || "https://personal-02.vercel.app").replace(/\/+$/, "")}/api/os`;
const agentApi = (misol: string) => `curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" -d '${misol}'`;

export const OCHIRISH_HUQUQ = (bid: number, kim: "nazoratchi" | "avtonom") => `O'CHIRISH — FAQAT EGASI RUXSATI BILAN (egasi qarori, 2026-11-25). Kalendar bandlari, Studiya OS'dagi videolar va kanaldagi postlarni o'chirish huquqing bor, lekin o'zing o'chirmaysan: so'rov yuborasan → egasi Telegram'da va «Avtonom agent» panelida «Ha, o'chir» bosgandagina o'chadi. So'rovdan keyin KUTMA — ishingni davom ettir.
- Kalendar bandlari (takror, eskirgan, yo'nalishga mos kelmaydigan): ${agentApi(`{"action":"ochirishSorov","kim":"${kim}","agent_id":<shu vazifa id>,"brend_id":${bid},"tur":"kalendar","idlar":["<band id>"],"sabab":"nega — oddiy tilda"}`)} ; davrni tozalash: "idlar" o'rniga "bosh":"YYYY-MM-DD","oxir":"YYYY-MM-DD" (chiqqan bandlar tarix sifatida qoladi)
- Video (Studiya OS'dan; joylangan yoki rejalangan bo'lsa kanaldan ham): "tur":"video","idlar":[<video vazifa id>] — ishlanayotgan videoni emas (u uchun vazifaBekor)
- Faqat kanaldagi post: "tur":"post","idlar":["<Zernio post_id>"] — YouTube va Telegram'dan o'chadi; Instagram API o'chirmaydi (egasiga vazifa bo'lib o'zi tushadi)
- Loyiha xotirasi (eskirgan qoida, niyat, saboq): "tur":"xotira","idlar":[<xotira id>] (120 tagacha) · reja (yil/oy/hafta): "tur":"reja","idlar":[<reja id>] — bekor bo'ladi
- Sozlama (o'chirish emas — o'zgartirish): "tur":"sozlama","ozgarish":{"tavsif":"…","turlar":["qanday","maslahat"],"pivot_ochir":true}
- Holat: ${agentApi(`{"action":"ochirishHolat","brend_id":${bid}}`)} — kutilmoqda | bajarildi | qisman | rad (egasi rozi emas — qayta so'rama) | eskirdi (72 soat javobsiz — hech narsa o'chmadi)
Qoidalar: bitta maqsadga bitta so'rov — bir nechta narsani jamla (30 tagacha); joylanganiga 48 soat bo'lmagan yoki kanal o'rtachasidan yaxshi ishlayotgan postni so'rama; faqat past ko'rish o'chirish sababi emas; Zernio yoki boshqa vosita bilan to'g'ridan-to'g'ri O'CHIRMA. NATIJA matnida «O'chirishga so'radim» deb yoz.`;
