// Loyiha bo'limi (har loyiha uchun alohida): videolar (jarayonda / sizni kutmoqda / tayyor / joylangan / xato),
// bitta video tafsiloti va loyiha natijalari (har video raqamlari, real vs 2D, turlar bo'yicha).
import { q } from "./db";
import * as zernio from "./zernio";
import { realmi } from "./realmedia";
import { TUR_MAP } from "./turlar";
import { USLUB_MAP } from "./uslublar";
import * as V from "./versiya";

const MEDIA = `(natija ? 'media_url' or natija ? 'toliq_url')`;
let tayyor: Promise<unknown> | null = null;
const jadval = () => (tayyor ??= q(`create table if not exists tahlil_kesh (kalit text primary key, data jsonb not null, vaqt timestamptz not null default now())`).catch((e) => { tayyor = null; throw e; }));

const nomTozala = (s: string) => String(s || "").split("\n")[0].replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, "").replace(/^Qayta yasash: oldingi video #\d+ — /, "").slice(0, 140);

// Zernio'da hali kanalga chiqmagan holatlar
const KUTMOQDA_Z = new Set(["scheduled", "pending", "publishing", "processing", "draft", "pending_approval"]);
// joylash.vaqt — Toshkent vaqti, ko'pincha zonasiz («2026-11-24T23:00»)
const toshVaqt = (s: unknown) => { const t = String(s || ""); if (!t) return NaN; return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : `${t}+05:00`); };

type Guruh = "jarayonda" | "kutmoqda" | "tayyor" | "rejada" | "joylangan" | "xato";
function guruh(v: any, zh?: zernio.ZHolat | null): Guruh {
  if (["navbatda", "olindi", "ishlanmoqda"].includes(v.holat)) return "jarayonda";
  // To'liq avtonom: egasining tanlovi kutilmaydi — avtopilot/nazoratchi hal qiladi
  const avto = String(v.zanjir?.avto || "");
  if (v.rejim === "toliq" && v.holat !== "joylandi" && !["xato", "rad", "bekor"].includes(v.holat)) {
    if (/^(rad|pauza_bekor)/.test(avto)) return "xato";
    return v.tur === "video" && /^(joylandi|ok)/.test(avto) ? "tayyor" : "jarayonda";
  }
  if (["xato", "rad", "bekor"].includes(v.holat)) return "xato";
  if (v.holat === "joylandi") {
    // «joylandi» = Zernio'ga topshirildi. Kanalga chiqqanmi — Zernio holati aytadi.
    if (zh?.holat === "failed") return "xato";
    if (zh && KUTMOQDA_Z.has(zh.holat)) return "rejada";
    if (!zh && toshVaqt(v.natija?.joylash?.vaqt) > Date.now()) return "rejada"; // Zernio javob bermasa — vaqt bo'yicha
    return "joylangan";
  }
  if (v.tur === "video") return "tayyor";
  return "kutmoqda"; // ssenariy variantlari yoki kadr namunasi tayyor — egasining tanlovi kutilmoqda
}

function vizual(z: any) {
  const s = z?.ssenariy && typeof z.ssenariy === "object" ? { ...z.ssenariy, vizual: z.ssenariy.vizual ?? z.vizual, uslub: z.ssenariy.uslub ?? z.uslub, uslublar: z.ssenariy.uslublar ?? z.uslublar } : z;
  return realmi(s || {}) ? "real" : "2d";
}

// Zernio postlari (90 kun) — 30 daqiqa kesh, loyiha bo'yicha
async function postlar(brend: number, yangila = false): Promise<{ items: any[]; xato: string | null; vaqt: string }> {
  await jadval();
  const kalit = `loyiha_post_${brend}`;
  if (!yangila) {
    const k = (await q(`select data, vaqt from tahlil_kesh where kalit = $1 and vaqt > now() - interval '30 minutes'`, [kalit]))[0];
    if (k) return { ...k.data, vaqt: k.vaqt };
  }
  const b = (await zernio.brendlar()).find((x) => x.id === brend);
  if (!b?.ulangan) return { items: [], xato: "Zernio ulanmagan", vaqt: new Date().toISOString() };
  let items: any[] = [], xato: string | null = null;
  try { items = await zernio.davrAnalitika(brend, new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10)); } catch (e) { xato = String((e as Error).message).slice(0, 160); }
  const data = { items, xato };
  if (!xato) await q(`insert into tahlil_kesh (kalit, data, vaqt) values ($1, $2::jsonb, now()) on conflict (kalit) do update set data = excluded.data, vaqt = now()`, [kalit, JSON.stringify(data)]).catch(() => {});
  return { ...data, vaqt: new Date().toISOString() };
}

// Zernio'dagi post holatlari (rejalashtirilgan, chiqarilmoqda, xato) — 3 daqiqa kesh, loyiha bo'yicha
async function zHolatlar(brend: number): Promise<Record<string, zernio.ZHolat>> {
  await jadval();
  const kalit = `loyiha_zholat_${brend}`;
  const k = (await q(`select data from tahlil_kesh where kalit = $1 and vaqt > now() - interval '3 minutes'`, [kalit]))[0];
  if (k) return k.data;
  const b = (await zernio.brendlar()).find((x) => x.id === brend);
  if (!b?.ulangan) return {};
  const m = await zernio.postHolatlari(brend);
  await q(`insert into tahlil_kesh (kalit, data, vaqt) values ($1, $2::jsonb, now()) on conflict (kalit) do update set data = excluded.data, vaqt = now()`, [kalit, JSON.stringify(m)]).catch(() => {});
  return m;
}

const postTop = (pl: any[], pid: unknown) => (pid ? pl.filter((p) => p.post_id === pid || p.id === pid) : []);
const yigindi = (l: any[]) => l.reduce((a, p) => ({ korish: a.korish + (p.korish || 0), layk: a.layk + (p.layk || 0), izoh: a.izoh + (p.izoh || 0), ulashish: a.ulashish + (p.ulashish || 0), saqlash: a.saqlash + (p.saqlash || 0) }), { korish: 0, layk: 0, izoh: 0, ulashish: 0, saqlash: 0 });

function karta(v: any, pl: any[], zm: Record<string, zernio.ZHolat> = {}) {
  const n = v.natija || {}, z = v.zanjir || {};
  const ps = postTop(pl, n.joylash?.post_id);
  const zh = v.holat === "joylandi" && n.joylash?.post_id ? zm[String(n.joylash.post_id)] ?? null : null;
  const vz = vizual(z);
  const tur = z.tur ?? z.ssenariy?.tur ?? null, us = vz === "real" ? null : z.uslub ?? z.ssenariy?.uslub ?? null;
  return {
    id: v.id, tur: v.tur, bosqich: v.bosqich, holat: v.holat, guruh: guruh(v, zh), rejim: v.rejim,
    zernio: zh ? { holat: zh.holat, vaqt: zh.vaqt, chiqdi: zh.chiqdi } : v.holat === "joylandi" && n.joylash?.vaqt ? { holat: null, vaqt: n.joylash.vaqt, chiqdi: null } : null,
    nom: n.sarlavha || z.ssenariy?.nom || nomTozala(v.buyruq), sana: v.updated_at, yaratildi: v.created_at,
    media: n.toliq_url || n.media_url || null, kichik: n.media_url || null, muqova: n.muqova || ps[0]?.muqova || null,
    rasmlar: Array.isArray(n.media_urls) ? n.media_urls.slice(0, 4) : [], ssenariylar: Array.isArray(n.ssenariylar) ? n.ssenariylar.length : 0,
    format: n.format || z.format || null, davomiylik: v.tur === "video" ? n.davomiylik ?? null : null, vizual: vz,
    turi: tur && TUR_MAP[tur] ? `${TUR_MAP[tur].emoji} ${TUR_MAP[tur].nom}` : null, uslub: us === "aralash" ? "aralash" : us && USLUB_MAP[us] ? `${USLUB_MAP[us].emoji} ${USLUB_MAP[us].nom}` : null,
    suhbat: v.suhbat_id || null, kontent: v.kontent_id || null, reja: v.reja ?? null, joriy: v.joriy ?? null,
    joylash: n.joylash || null, havola: ps[0]?.havola || n.joylash?.havola || null, stat: ps.length ? yigindi(ps) : null, platformalar: ps.map((p) => p.platforma),
  };
}

export async function videolar(brend: number) {
  const [rows, pl] = await Promise.all([
    q(`select v.id, v.tur, v.bosqich, v.holat, v.rejim, v.buyruq, v.zanjir, v.suhbat_id, v.kontent_id, v.created_at, v.updated_at,
         (to_jsonb(v) -> 'reja') reja, (to_jsonb(v) -> 'joriy') joriy,
         jsonb_strip_nulls(jsonb_build_object('media_url', v.natija->'media_url', 'toliq_url', v.natija->'toliq_url', 'muqova', v.natija->'muqova', 'sarlavha', v.natija->'sarlavha',
           'format', v.natija->'format', 'davomiylik', v.natija->'davomiylik', 'joylash', v.natija->'joylash', 'media_urls', v.natija->'media_urls', 'almashtirildi', v.natija->'almashtirildi',
           'ssenariylar', case when jsonb_typeof(v.natija->'ssenariylar') = 'array' then v.natija->'ssenariylar' end)) natija
       from agent_vazifalar v
       where v.brend_id = $1 and (v.tur = 'video' or v.bosqich in ('ssenariy','kadr'))
         and coalesce(v.zanjir->>'avto', '') <> 'ochirildi'
         and coalesce(v.bosqich, '') <> 'sinov' -- sinov variantlari ota video sahifasida («🧪 Sinovlar»)
         and not (v.tur <> 'video' and v.holat in ('bajarildi','tasdiq') and exists (select 1 from agent_vazifalar c where c.ota_id = v.id))
         and not (v.tur <> 'video' and v.holat in ('bajarildi','tasdiq') and v.updated_at < now() - interval '14 days')
       order by v.id desc limit 300`, [brend]),
    postlar(brend).catch(() => ({ items: [] as any[], xato: null, vaqt: "" })),
  ]);
  const zm = rows.some((v: any) => v.holat === "joylandi") ? await zHolatlar(brend).catch(() => ({})) : {};
  // Bitta video = bitta karta: namuna va nazoratchi qaytargan versiyalar asosiy video ichida (lib/versiya.ts)
  const ild = await V.ildizlar(rows.map((v: any) => v.id)).catch(() => new Map<number, number>());
  const items = V.guruhla(rows, ild).map(({ asosiy, versiyalar }) => {
    const nom = V.raqamla([asosiy, ...versiyalar]);
    return {
      ...karta(asosiy, pl.items, zm), versiya_nom: versiyalar.length ? nom.get(Number(asosiy.id)) : null,
      versiyalar: versiyalar.map((x: any) => ({ id: x.id, bosqich: x.bosqich, nom: nom.get(Number(x.id)), holat: V.holatNom(x) })),
    };
  });
  const son = Object.fromEntries(["jarayonda", "kutmoqda", "tayyor", "rejada", "joylangan", "xato"].map((g) => [g, items.filter((x: any) => x.guruh === g).length]));
  return { items, son, post_xato: pl.xato };
}

export async function video(id: number) {
  const v = (await q(`select v.*, (select row_to_json(o) from (select id, bosqich, natija->'media_urls' rasmlar, natija->>'matn' matn from agent_vazifalar where id = v.ota_id) o) ota from agent_vazifalar v where v.id = $1`, [id]))[0];
  if (!v) return { xato: "Video topilmadi" };
  const pl = v.brend_id ? await postlar(v.brend_id).catch(() => ({ items: [] as any[] })) : { items: [] as any[] };
  const n = v.natija || {};
  // Bitta video sahifasi — Zernio holati jonli (kesh yo'q): egasi «chiqdimi?» deb ochadi
  let zm: Record<string, zernio.ZHolat> = {};
  if (v.holat === "joylandi" && v.brend_id && n.joylash?.post_id) {
    const pid = String(n.joylash.post_id);
    const h = await zernio.postHolati(v.brend_id, pid).catch(() => null);
    if (h) zm = { [pid]: { holat: h.holat, vaqt: h.vaqt, chiqdi: ["published", "partial"].includes(h.holat) ? h.vaqt : null, xato: h.platformalar.map((x) => x.xato).filter(Boolean).join("; ") || null } };
  }
  const k = karta(v, pl.items, zm);
  const zh = n.joylash?.post_id ? zm[String(n.joylash.post_id)] : null;
  const buyruq = String(v.buyruq || "");
  const i = buyruq.search(/(TASDIQLANGAN SSENARIY|SSENARIY \(egasi tasdiqlagan\)|TANLANGAN SSENARIY)/);
  return {
    ...k, brend_id: v.brend_id, ota_id: v.ota_id,
    matn: n.matn || null, qisqa: n.qisqa || null, caption: n.caption || null, tg_matn: n.tg_matn || null, xotira: n.xotira || null, izoh: n.izoh || null,
    xato_sabab: v.holat === "xato" ? n.izoh || n.matn || null : zh?.holat === "failed" ? `Zernio post chiqmadi: ${zh.xato || "sabab noma'lum"}` : null,
    ssenariy: i >= 0 ? buyruq.slice(i).split("\n").slice(1).join("\n").trim().slice(0, 12000) : null,
    kadrlar: v.ota?.bosqich === "kadr" && Array.isArray(v.ota.rasmlar) ? v.ota.rasmlar : [],
    postlar: postTop(pl.items, n.joylash?.post_id),
    versiyalar: await V.zanjir(v.id).catch(() => []),
  };
}

// Loyiha tahlili: davr bo'yicha joylangan postlar, har video, real vs 2D, turlar bo'yicha
export async function natija(brend: number, kunX: number, yangila = false) {
  const kun = Math.min(90, Math.max(7, Number(kunX) || 30));
  const bosh = new Date(Date.now() - kun * 864e5).toISOString().slice(0, 10);
  const [pl, vz, st] = await Promise.all([
    postlar(brend, yangila),
    q(`select id, zanjir, natija->'joylash'->>'post_id' post_id, coalesce(natija->>'sarlavha', left(buyruq, 120)) nom, natija->>'muqova' muqova from agent_vazifalar where brend_id = $1 and tur = 'video' and natija->'joylash'->>'post_id' is not null`, [brend]),
    zernio.loyihaStat(brend, kun).catch(() => null),
  ]);
  const davrda = pl.items.filter((p) => p.sana >= bosh);
  const postV = (p: any) => vz.find((v: any) => v.post_id && (v.post_id === p.post_id || v.post_id === p.id));
  const items = davrda.map((p) => { const v: any = postV(p); const z = v?.zanjir || null; const tur = z?.tur ?? z?.ssenariy?.tur ?? null; return { ...p, vazifa: v?.id ?? null, nom: v ? nomTozala(v.nom) : null, vizual: z ? vizual(z) : null, tur: tur && TUR_MAP[tur] ? `${TUR_MAP[tur].emoji} ${TUR_MAP[tur].nom}` : null }; });
  const guruhla = (k: (x: any) => string | null) => {
    const m = new Map<string, any[]>();
    for (const x of items) { const g = k(x); if (!g) continue; m.set(g, [...(m.get(g) || []), x]); }
    return [...m.entries()].map(([nom, l]) => { const s = yigindi(l); return { nom, soni: l.length, ...s, ortacha: Math.round(s.korish / l.length) }; }).sort((a, c) => c.ortacha - a.ortacha);
  };
  const jami = yigindi(items);
  const f: any = st?.obunachi;
  return {
    davr: { bosh, kun }, xato: pl.xato, kesh_vaqt: pl.vaqt,
    jami: { ...jami, postlar: items.length, ortacha: items.length ? Math.round(jami.korish / items.length) : 0, faollik: jami.korish ? Math.round(((jami.layk + jami.izoh + jami.ulashish + jami.saqlash) / jami.korish) * 1000) / 10 : null, obunachi: f ? { jami: f.current ?? null, osdi: f.gained ?? null } : null },
    vizual: guruhla((x) => (x.vizual === "real" ? "📷 Real media" : x.vizual === "2d" ? "🎨 2D" : null)),
    turlar: guruhla((x) => x.tur),
    platformalar: guruhla((x) => x.platforma),
    items: items.sort((a, c) => c.korish - a.korish),
  };
}
