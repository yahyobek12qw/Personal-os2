// Stok media qidiruvi (agentlar uchun): Pixabay (foto + video), Unsplash (foto), Openverse (foto + audio, kalitsiz).
// Kalitlar faqat Vercel muhitida: pixabay1..pixabay9, unsplash1..unsplash9 (eski yozilishi «unpslash1» ham o'qiladi).
// Bir nechta kalit — navbat bilan: 401/403 (yaroqsiz) yoki 429 (limit) bo'lsa keyingisiga o'tadi. Kalit javobga chiqmaydi.

import { q } from "./db";

export type Manba = "pixabay" | "unsplash" | "openverse";
export type Tur = "foto" | "video" | "audio";
export type Natija = {
  manba: Manba; id: string; tur: Tur; w?: number; h?: number; davomiylik?: number;
  korinish: string; yuklash: string; sahifa: string; muallif: string; muallif_url?: string;
  litsenziya: string; izoh?: string; unsplash_dl?: string;
};

const kalitlar = (nom: string, qoshimcha: string[] = []) => {
  const L: string[] = [];
  for (let i = 1; i <= 9; i++) for (const n of [`${nom}${i}`, `${nom.toUpperCase()}${i}`]) { const v = process.env[n]; if (v && !L.includes(v.trim())) L.push(v.trim()); }
  for (const n of qoshimcha) { const v = process.env[n]; if (v && !L.includes(v.trim())) L.push(v.trim()); }
  return L;
};
export const pixabayKalitlar = () => kalitlar("pixabay", ["PIXABAY_API_KEY"]);
export const unsplashKalitlar = () => kalitlar("unsplash", ["unpslash1", "unpslash2", "UNSPLASH_ACCESS_KEY"]);

// ---- Jurnal (Tahlil → Resurslar): har tashqi so'rov, limit qoldig'i, ishlatilgan media ----
let tayyor: Promise<unknown> | null = null;
export const jadval = () => (tayyor ??= q(`create table if not exists stok_log (
  id bigserial primary key, vaqt timestamptz not null default now(), manba text not null, amal text not null,
  kalit int, holat int, qolgan int, limit_ int, tur text, soz text, soni int, brend_id int,
  media_id text, sahifa text, muallif text, litsenziya text, korinish text)`)
  .then(() => q(`create index if not exists stok_log_vaqt on stok_log (vaqt desc)`))
  .then(() => q(`create table if not exists stok_kesh (kalit text primary key, data jsonb not null, vaqt timestamptz not null default now())`))
  .catch((e) => { tayyor = null; throw e; }));

export type Log = { manba: string; amal: string; kalit?: number | null; holat?: number | null; qolgan?: number | null; limit_?: number | null; tur?: string | null; soz?: string | null; soni?: number | null; brend_id?: number | null; media_id?: string | null; sahifa?: string | null; muallif?: string | null; litsenziya?: string | null; korinish?: string | null };
export async function log(x: Log) {
  try {
    await jadval();
    await q(`insert into stok_log (manba, amal, kalit, holat, qolgan, limit_, tur, soz, soni, brend_id, media_id, sahifa, muallif, litsenziya, korinish)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [x.manba, x.amal, x.kalit ?? null, x.holat ?? null, x.qolgan ?? null, x.limit_ ?? null, x.tur ?? null, x.soz ? String(x.soz).slice(0, 120) : null, x.soni ?? null, x.brend_id ?? null,
        x.media_id ?? null, x.sahifa ? String(x.sahifa).slice(0, 300) : null, x.muallif ? String(x.muallif).slice(0, 120) : null, x.litsenziya ? String(x.litsenziya).slice(0, 120) : null, x.korinish ? String(x.korinish).slice(0, 400) : null]);
  } catch { /* jurnal ixtiyoriy */ }
}
const sonH = (r: Response, h: string) => { const v = r.headers.get(h); return v == null || v === "" ? null : Number(v); };

let navbat = 0;
async function aylan(manba: string, L: string[], f: (k: string) => Promise<Response>, ctx: Partial<Log> = {}): Promise<Response> {
  if (!L.length) throw new Error("kalit sozlanmagan");
  let oxirgi: Response | null = null;
  for (let i = 0; i < L.length; i++) {
    const n = (navbat + i) % L.length;
    const r = await f(L[n]);
    await log({ manba, amal: ctx.amal || "qidiruv", kalit: n + 1, holat: r.status, qolgan: sonH(r, "x-ratelimit-remaining"), limit_: sonH(r, "x-ratelimit-limit"), tur: ctx.tur, soz: ctx.soz, brend_id: ctx.brend_id });
    if (r.ok) { navbat = n; return r; }
    oxirgi = r;
    if (![401, 403, 429].includes(r.status)) break;
  }
  throw new Error(`manba xatosi ${oxirgi?.status ?? "?"}`);
}

const yo = (o?: string) => (o === "vertikal" ? "vertical" : o === "gorizontal" ? "horizontal" : "all");

export async function pixabay(q: string, tur: Tur, n: number, orient?: string, brend_id?: number | null): Promise<Natija[]> {
  const video = tur === "video";
  const r = await aylan("pixabay", pixabayKalitlar(), (k) => fetch(`https://pixabay.com/api/${video ? "videos/" : ""}?` + new URLSearchParams({
    key: k, q: q.slice(0, 100), per_page: String(Math.min(Math.max(n, 3), 50)), safesearch: "true",
    ...(video ? {} : { image_type: "photo", orientation: yo(orient) }) })), { tur, soz: q, brend_id });
  const d: any = await r.json();
  return (d.hits || []).map((h: any): Natija => {
    if (video) {
      const v = h.videos?.large?.url ? h.videos.large : h.videos?.medium || h.videos?.small || {};
      return { manba: "pixabay", id: String(h.id), tur: "video", w: v.width, h: v.height, davomiylik: h.duration,
        korinish: v.thumbnail || h.videos?.tiny?.thumbnail || "", yuklash: v.url, sahifa: h.pageURL, muallif: h.user,
        muallif_url: `https://pixabay.com/users/${h.user}-${h.user_id}/`, litsenziya: "Pixabay Content License", izoh: h.tags };
    }
    return { manba: "pixabay", id: String(h.id), tur: "foto", w: h.imageWidth, h: h.imageHeight, korinish: h.webformatURL,
      yuklash: h.largeImageURL, sahifa: h.pageURL, muallif: h.user, muallif_url: `https://pixabay.com/users/${h.user}-${h.user_id}/`,
      litsenziya: "Pixabay Content License", izoh: h.tags };
  });
}

export async function unsplash(q: string, n: number, orient?: string, brend_id?: number | null): Promise<Natija[]> {
  const o = orient === "vertikal" ? "portrait" : orient === "gorizontal" ? "landscape" : orient === "kvadrat" ? "squarish" : "";
  const r = await aylan("unsplash", unsplashKalitlar(), (k) => fetch("https://api.unsplash.com/search/photos?" + new URLSearchParams({
    query: q.slice(0, 100), per_page: String(Math.min(Math.max(n, 3), 30)), content_filter: "high", ...(o ? { orientation: o } : {}) }),
    { headers: { Authorization: `Client-ID ${k}`, "Accept-Version": "v1" } }), { tur: "foto", soz: q, brend_id });
  const d: any = await r.json();
  return (d.results || []).map((p: any): Natija => ({
    manba: "unsplash", id: p.id, tur: "foto", w: p.width, h: p.height, korinish: p.urls?.small,
    yuklash: `${p.urls?.raw}&w=2400&q=85&fm=jpg`, sahifa: p.links?.html, muallif: p.user?.name, muallif_url: p.user?.links?.html,
    litsenziya: "Unsplash License", izoh: p.alt_description || p.description || "", unsplash_dl: p.links?.download_location }));
}

// Unsplash qoidasi: surat haqiqatan ishlatilganda download_location chaqiriladi
export async function unsplashYukla(dl: string, brend_id?: number | null): Promise<string> {
  if (!/^https:\/\/api\.unsplash\.com\/photos\/[\w-]+\/download/.test(dl)) throw new Error("noto'g'ri download_location");
  const r = await aylan("unsplash", unsplashKalitlar(), (k) => fetch(dl, { headers: { Authorization: `Client-ID ${k}`, "Accept-Version": "v1" } }), { amal: "yuklash", tur: "foto", brend_id });
  return ((await r.json()) as any).url;
}

export async function openverse(q: string, tur: Tur, n: number, brend_id?: number | null): Promise<Natija[]> {
  const audio = tur === "audio";
  const r = await fetch(`https://api.openverse.org/v1/${audio ? "audio" : "images"}/?` + new URLSearchParams({
    q: q.slice(0, 100), page_size: String(Math.min(Math.max(n, 3), 20)), license_type: "commercial,modification", mature: "false" }),
    { headers: { "User-Agent": "StudiyaOS/1.0 (content studio)" } });
  await log({ manba: "openverse", amal: "qidiruv", holat: r.status, qolgan: sonH(r, "x-ratelimit-available-anon_burst") ?? sonH(r, "x-ratelimit-remaining"), limit_: sonH(r, "x-ratelimit-limit-anon_burst") ?? sonH(r, "x-ratelimit-limit"), tur, soz: q, brend_id });
  if (!r.ok) throw new Error(`openverse ${r.status}`);
  const d: any = await r.json();
  return (d.results || []).map((x: any): Natija => ({
    manba: "openverse", id: x.id, tur: audio ? "audio" : "foto", w: x.width, h: x.height, davomiylik: x.duration ? x.duration / 1000 : undefined,
    korinish: x.thumbnail || "", yuklash: x.url, sahifa: x.foreign_landing_url, muallif: x.creator || "", muallif_url: x.creator_url,
    litsenziya: `CC ${String(x.license || "").toUpperCase()} ${x.license_version || ""} (${x.source})`.trim(), izoh: x.title }));
}

// 24 soatlik kesh (Pixabay qoidasi: javoblar 24 soat keshlanadi) — limit ham tejaladi
export async function qidir(manba: Manba, soz: string, tur: Tur, n = 20, orient?: string, brend_id?: number | null): Promise<{ natija: Natija[]; kesh: boolean }> {
  const kalit = [manba, tur, orient || "", n, soz.toLowerCase().trim()].join("|");
  try {
    await jadval();
    const k = (await q(`select data from stok_kesh where kalit = $1 and vaqt > now() - interval '24 hours'`, [kalit]))[0];
    if (k) { await log({ manba, amal: "kesh", tur, soz, soni: k.data.length, brend_id }); return { natija: k.data, kesh: true }; }
  } catch { /* kesh ixtiyoriy */ }
  const natija = manba === "pixabay" ? await pixabay(soz, tur, n, orient, brend_id) : manba === "unsplash" ? await unsplash(soz, n, orient, brend_id) : await openverse(soz, tur, n, brend_id);
  try {
    await q(`insert into stok_kesh (kalit, data, vaqt) values ($1, $2::jsonb, now()) on conflict (kalit) do update set data = excluded.data, vaqt = now()`, [kalit, JSON.stringify(natija)]);
    if (Math.random() < 0.05) await q(`delete from stok_kesh where vaqt < now() - interval '2 days'`);
  } catch { /* */ }
  return { natija, kesh: false };
}

// Holat: qaysi kalit ishlayapti (faqat status kodi, kalitning o'zi emas); 10 daqiqa keshlanadi
let holatKesh: { t: number; v: unknown } | null = null;
export async function holat() {
  if (holatKesh && Date.now() - holatKesh.t < 600000) return holatKesh.v;
  const px = await Promise.all(pixabayKalitlar().map((k) => fetch(`https://pixabay.com/api/?key=${encodeURIComponent(k)}&q=house&per_page=3`).then((r) => r.status).catch(() => 0)));
  const un = await Promise.all(unsplashKalitlar().map((k) => fetch("https://api.unsplash.com/photos?per_page=1", { headers: { Authorization: `Client-ID ${k}`, "Accept-Version": "v1" } })
    .then((r) => `${r.status}${r.headers.get("x-ratelimit-limit") ? ` (limit ${r.headers.get("x-ratelimit-limit")}/soat)` : ""}`).catch(() => "0")));
  const v = { pixabay: px, unsplash: un, izoh: "200 — ishlaydi; 400/401/403 — kalit noto'g'ri; 429 — limit" };
  holatKesh = { t: Date.now(), v };
  return v;
}
