// Boshqaruv → Sarf (egasi qarori 2026-11-26): qaysi loyiha / qaysi video AI'ga qancha «kuch» sarflayapti.
// Claude obunasi token sonini bermaydi — shuning uchun:
//  1) O'lchanadigan narsa: har agent seansining haqiqiy ish vaqti (agent_vazifalar.boshlangan → oxirgi qadam vaqti) va modeli.
//     KUCH BIRLIGI = daqiqa × model og'irligi (Opus 1, Sonnet 0,5, Haiku 0,2 — sozlanadi).
//  2) Kalibrlash: egasi claude.ai → Sozlamalar → «Usage» dagi haftalik limit foizini vaqti-vaqti bilan kiritadi.
//     Ikki o'lchov orasidagi Δ% / shu oraliqdagi birliklar = 1 birlik necha % limit. Shundan har loyiha va har video % da.
//  3) Pro tarif bashorati: hozirgi tarif Pro'dan necha baravar katta (Max 5x → 5) — sozlanadi.
// Natija taxminiy (egasining o'z chatlari ham limitdan yeydi), lekin loyihalarni o'zaro solishtirish uchun yetarli.
import { q } from "./db";
import { kunQosh, hozirTosh, chastotaNorm } from "./ritm";

let tayyor = false;
async function jadval() {
  if (tayyor) return;
  await q(`create table if not exists limit_olchov (id serial primary key, vaqt timestamptz not null default now(), foiz numeric not null, tur text not null default 'hafta', izoh text)`);
  tayyor = true;
}
const STANDART = { vazn: { opus: 1, sonnet: 0.5, haiku: 0.2, boshqa: 0.5 }, koef: 5, maks_daq: 180 };
export async function sozlama() {
  const r = (await q(`select qiymat from sozlamalar where kalit = 'sarf_sozlama'`).catch(() => []))[0]?.qiymat || {};
  return { vazn: { ...STANDART.vazn, ...(r.vazn || {}) }, koef: Number(r.koef) > 0 ? Number(r.koef) : STANDART.koef, maks_daq: STANDART.maks_daq };
}
export async function sozlamaYoz(b: { vazn?: any; koef?: unknown }) {
  const eski = await sozlama(); const v = { ...eski.vazn };
  for (const k of Object.keys(STANDART.vazn)) if (b.vazn && Number(b.vazn[k]) >= 0) (v as any)[k] = Number(b.vazn[k]);
  const yangi = { vazn: v, koef: Number(b.koef) > 0 ? Number(b.koef) : eski.koef };
  await q(`insert into sozlamalar (kalit, qiymat) values ('sarf_sozlama', $1::jsonb) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify(yangi)]);
  return { ok: true, ...yangi };
}
export async function limitYoz(b: { foiz?: unknown; izoh?: unknown; vaqt?: unknown }) {
  await jadval(); const f = Number(String(b.foiz ?? "").replace(",", "."));
  if (!(f >= 0 && f <= 100)) return { xato: "foiz 0…100" };
  const v = b.vaqt && !isNaN(Date.parse(String(b.vaqt))) ? new Date(String(b.vaqt)).toISOString() : new Date().toISOString();
  const r = await q(`insert into limit_olchov (vaqt, foiz, izoh) values ($1, $2, $3) returning id`, [v, f, b.izoh ? String(b.izoh).slice(0, 200) : null]);
  return { ok: true, id: r[0]?.id };
}
export async function limitOchir(b: { id?: unknown }) { await jadval(); await q(`delete from limit_olchov where id = $1`, [Number(b.id)]); return { ok: true }; }

const modelK = (m: string | null) => { const s = String(m || "").toLowerCase(); return /opus/.test(s) ? "opus" : /sonnet/.test(s) ? "sonnet" : /haiku/.test(s) ? "haiku" : "boshqa"; };
const BOSQICH: Record<string, string> = { ssenariy: "Ssenariy", namuna: "Namuna", video: "Video", reja: "Reja", video_tahlil: "Video tahlili", nazorat_holat: "Nazorat · raqobatchi", nazorat_tekshiruv: "Nazorat · tekshiruv", nazorat_video: "Nazorat · video", nazorat: "Nazorat", kadr: "Kadr", tahlil: "Tahlil" };

// Agent seanslari (ish vaqti) — oxirgi N kun
async function seanslar(kun: number) {
  return q(`select v.id, v.brend_id, b.nom, coalesce(v.bosqich, v.tur) bosqich, v.tur, v.model, v.holat, v.urinish, v.boshlangan, v.created_at,
              (select max((x->>'vaqt')::timestamptz) from jsonb_array_elements(coalesce(v.qadamlar,'[]'::jsonb)) x) tugadi, v.updated_at,
              coalesce(v.zanjir->>'avto','') avto, to_char(coalesce(v.boshlangan, v.created_at) at time zone 'Asia/Tashkent','YYYY-MM-DD') kun
            from agent_vazifalar v left join brendlar b on b.id = v.brend_id
            where v.boshlangan is not null and v.boshlangan > now() - ($1::int * interval '1 day') order by v.boshlangan`, [kun]).catch(() => []) as Promise<any[]>;
}
function daqiqa(r: any, maks: number) {
  const b = Date.parse(r.boshlangan); if (isNaN(b)) return 0;
  const ishda = r.holat === "ishlanmoqda";
  const o = r.tugadi ? Date.parse(r.tugadi) : ishda ? Date.now() : Date.parse(r.updated_at);
  return Math.max(0, Math.min(maks, (o - b) / 60000));
}

// 2026-12-17 (egasi: «Limit o'lchovini tuzat»): foiz o'lchovi faqat egasi qo'lda kiritganda yozilardi — 2-dekabrdan beri yangilanmagan.
// Endi tizim har kuni o'zi yozadi: kechagi va oldingi kunlar sarfi (kuch birligi, model bo'yicha, AI so'rovlari, 429)
// va oxirgi kalibrlash koeffitsiyenti bilan TAXMINIY % (egasi yangi «Usage» foizini kiritsa — aniqroq bo'ladi).
let kTayyor = false;
async function kunlikJadval() {
  if (kTayyor) return;
  await q(`create table if not exists sarf_kunlik (sana date primary key, birlik numeric not null default 0, daqiqa numeric not null default 0, seans int not null default 0,
    opus numeric not null default 0, sonnet numeric not null default 0, haiku numeric not null default 0, boshqa numeric not null default 0,
    video int not null default 0, isrof numeric not null default 0, ai_sorov int not null default 0, ai_429 int not null default 0,
    k numeric, taxmin_foiz numeric, yozildi timestamptz not null default now())`);
  kTayyor = true;
}

// Kalibrlash: bir haftalik sikl ichidagi eng yangi o'sgan juftlik (foiz kamaysa — limit yangilangan, juftlik olinmaydi)
function kalibrHisob(olchov: any[], rows: any[], birlik: (r: any) => number) {
  const ol = [...olchov].sort((a, c) => Date.parse(a.vaqt) - Date.parse(c.vaqt));
  for (let i = ol.length - 1; i > 0; i--) {
    for (let j = i - 1; j >= 0; j--) {
      const a = ol[j], c = ol[i]; const d = c.foiz - a.foiz; if (d < 0) break; if (d < 1) continue;
      const u = rows.filter((r) => Date.parse(r.boshlangan) > Date.parse(a.vaqt) && Date.parse(r.boshlangan) <= Date.parse(c.vaqt)).reduce((s, r) => s + birlik(r), 0);
      if (u > 0) return { foiz_birlik: d / u, dan: a.vaqt as string, gacha: c.vaqt as string, delta: d, birlik: Math.round(u) };
    }
  }
  return null;
}
// O'lchovlar oralig'ini qamrab oladigan seanslar (28 kundan eski o'lchov ham kalibrlashda qolsin)
async function kalibrlash(S: Awaited<ReturnType<typeof sozlama>>) {
  const olchov = await (q(`select id, vaqt, foiz::float foiz, izoh from limit_olchov order by vaqt desc limit 30`).catch(() => []) as Promise<any[]>);
  const eng = olchov.reduce((m, x) => Math.min(m, Date.parse(x.vaqt)), Date.now());
  const kun = Math.min(120, Math.max(28, Math.ceil((Date.now() - eng) / 864e5) + 1));
  const rows = await seanslar(kun);
  const birlik = (r: any) => daqiqa(r, S.maks_daq) * (S.vazn as any)[modelK(r.model)];
  let kal = kalibrHisob(olchov, rows, birlik);
  if (!kal) { // o'lchovlar juda eski bo'lsa — oxirgi saqlangan koeffitsiyent
    const k = Number((await q(`select k from sarf_kunlik where k is not null order by sana desc limit 1`).catch(() => []))[0]?.k);
    if (k > 0) kal = { foiz_birlik: k, dan: "", gacha: "", delta: 0, birlik: 0 };
  }
  return { olchov, rows, kal, birlik };
}

// Har kuni (cron 08:00 Toshkent) — oxirgi `kun` kunning (bugundan tashqari) yozuvi; idempotent (sana bo'yicha yangilanadi)
export async function kunlikYoz(b: { kun?: unknown } = {}) {
  await jadval(); await kunlikJadval();
  const S = await sozlama(); const n = Math.min(30, Math.max(1, Number(b.kun) || 14));
  const bugun = hozirTosh().sana; const kunlar = Array.from({ length: n }, (_, i) => kunQosh(bugun, i - n));
  const { rows, kal, birlik } = await kalibrlash(S);
  const ai = await (q(`select to_char(vaqt at time zone 'Asia/Tashkent','YYYY-MM-DD') kun, count(*) filter (where joy <> 'tekshiruv')::int n, count(*) filter (where holat = 429)::int lim
                       from ai_log where vaqt > now() - ($1::int * interval '1 day') group by 1`, [n + 1]).catch(() => []) as Promise<any[]>);
  const aiK: Record<string, any> = Object.fromEntries(ai.map((x) => [x.kun, x]));
  const k = kal?.foiz_birlik ?? null; let yozildi = 0; let oxirgi: any = null;
  for (const d of kunlar) {
    const x = { birlik: 0, daqiqa: 0, seans: 0, opus: 0, sonnet: 0, haiku: 0, boshqa: 0, video: 0, isrof: 0 } as Record<string, number>;
    for (const r of rows) {
      if (r.kun !== d) continue; const u = birlik(r);
      x.birlik += u; x.daqiqa += daqiqa(r, S.maks_daq); x.seans++; x[modelK(r.model)] += u;
      if (r.tur === "video" && r.holat === "joylandi") x.video++;
      if (["xato", "rad", "bekor"].includes(r.holat) || ["xato", "rad", "qayta"].includes(r.avto)) x.isrof += u;
    }
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const qator = [d, r1(x.birlik), r1(x.daqiqa), x.seans, r1(x.opus), r1(x.sonnet), r1(x.haiku), r1(x.boshqa), x.video, r1(x.isrof),
      Number(aiK[d]?.n) || 0, Number(aiK[d]?.lim) || 0, k, k != null ? r1(x.birlik * k) : null];
    await q(`insert into sarf_kunlik (sana, birlik, daqiqa, seans, opus, sonnet, haiku, boshqa, video, isrof, ai_sorov, ai_429, k, taxmin_foiz, yozildi)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now())
             on conflict (sana) do update set birlik = excluded.birlik, daqiqa = excluded.daqiqa, seans = excluded.seans, opus = excluded.opus, sonnet = excluded.sonnet,
               haiku = excluded.haiku, boshqa = excluded.boshqa, video = excluded.video, isrof = excluded.isrof, ai_sorov = excluded.ai_sorov, ai_429 = excluded.ai_429,
               k = excluded.k, taxmin_foiz = excluded.taxmin_foiz, yozildi = now()`, qator);
    yozildi++; oxirgi = { sana: d, birlik: qator[1], taxmin_foiz: qator[13] };
  }
  return { ok: true, yozildi, oxirgi, k };
}

async function kunlikOqi(n: number) {
  await kunlikJadval();
  let r = await (q(`select to_char(sana,'YYYY-MM-DD') sana, birlik::float, daqiqa::float, seans, opus::float, sonnet::float, haiku::float, video, isrof::float, ai_sorov, ai_429, taxmin_foiz::float, yozildi
                    from sarf_kunlik order by sana desc limit $1`, [n]).catch(() => []) as Promise<any[]>);
  const kecha = kunQosh(hozirTosh().sana, -1);
  if (!r.length || r[0].sana < kecha) { // cron o'tkazib yuborilgan bo'lsa — shu yerda to'ldiramiz
    await kunlikYoz({ kun: 14 }).catch((e) => console.error("kunlikYoz", e));
    r = await (q(`select to_char(sana,'YYYY-MM-DD') sana, birlik::float, daqiqa::float, seans, opus::float, sonnet::float, haiku::float, video, isrof::float, ai_sorov, ai_429, taxmin_foiz::float, yozildi
                  from sarf_kunlik order by sana desc limit $1`, [n]).catch(() => []) as Promise<any[]>);
  }
  return r;
}

export async function hisobot(b: { kun?: unknown } = {}) {
  await jadval();
  const kun = Math.min(60, Math.max(1, Number(b.kun) || 7)); const S = await sozlama();
  const [{ olchov, rows, kal, birlik }, br, kunlik] = await Promise.all([
    kalibrlash(S),
    q(`select id, nom, sozlama from brendlar where coalesce((sozlama->>'arxiv')::boolean, false) = false order by tartib, id`).catch(() => []) as Promise<any[]>,
    kunlikOqi(14).catch(() => []),
  ]);
  const chegara = Date.now() - kun * 864e5;
  const davr = rows.filter((r) => Date.parse(r.boshlangan) >= chegara);
  const k = kal?.foiz_birlik ?? null; const haftaK = 7 / kun;

  const L: Record<number, any> = {};
  for (const r of davr) {
    const id = Number(r.brend_id) || 0; const u = birlik(r);
    const x = (L[id] ??= { id, nom: r.nom || (id ? `#${id}` : "Umumiy (loyihasiz)"), birlik: 0, daqiqa: 0, seans: 0, video: 0, isrof: 0, qayta: 0, bosqich: {} as Record<string, number>, model: {} as Record<string, number>, kunlar: {} as Record<string, number> });
    x.birlik += u; x.daqiqa += daqiqa(r, S.maks_daq); x.seans++;
    if (r.tur === "video" && r.holat === "joylandi") x.video++;
    if (["xato", "rad", "bekor"].includes(r.holat) || ["xato", "rad", "qayta"].includes(r.avto)) x.isrof += u;
    if (Number(r.urinish) > 1) x.qayta++;
    const bq = BOSQICH[r.bosqich] || r.bosqich || "boshqa"; x.bosqich[bq] = (x.bosqich[bq] || 0) + u;
    const mk = modelK(r.model); x.model[mk] = (x.model[mk] || 0) + u; x.kunlar[r.kun] = (x.kunlar[r.kun] || 0) + u;
  }
  const jami = Object.values(L).reduce((s: number, x: any) => s + x.birlik, 0);
  const bugun = hozirTosh().sana; const kunlar = Array.from({ length: kun }, (_, i) => kunQosh(bugun, i - kun + 1));
  const sozB: Record<number, any> = Object.fromEntries(br.map((x) => [x.id, x.sozlama || {}]));
  const loyihalar = Object.values(L).map((x: any) => {
    const vid = x.video || 0; const birVideo = vid ? x.birlik / vid : null; const ch = chastotaNorm(sozB[x.id]?.chastota);
    const haftaVideo = 168 / ch; const haftaBirlik = birVideo != null ? birVideo * haftaVideo : x.birlik * haftaK;
    return { ...x, birlik: Math.round(x.birlik), daqiqa: Math.round(x.daqiqa), isrof: Math.round(x.isrof), ulush: jami ? Math.round((x.birlik / jami) * 1000) / 10 : 0,
      bir_video: birVideo != null ? Math.round(birVideo) : null, chastota: ch,
      bosqich: Object.entries(x.bosqich).map(([n, v]) => ({ n, v: Math.round(v as number) })).sort((a, c) => c.v - a.v),
      model: Object.fromEntries(Object.entries(x.model).map(([n, v]) => [n, Math.round(v as number)])),
      kunlar: kunlar.map((d) => Math.round(x.kunlar[d] || 0)),
      foiz_hafta: k != null ? Math.round(x.birlik * haftaK * k * 10) / 10 : null,
      foiz_video: k != null && birVideo != null ? Math.round(birVideo * k * 10) / 10 : null,
      pro_foiz_hafta: k != null ? Math.round(haftaBirlik * k * S.koef * 10) / 10 : null };
  }).sort((a: any, c: any) => c.birlik - a.birlik);
  const haftaJami = loyihalar.reduce((s: number, x: any) => s + (x.pro_foiz_hafta ?? 0), 0);
  return {
    kun, kunlar, sozlama: S, jami: Math.round(jami), loyihalar,
    kalibr: kal ? { ...kal, foiz_birlik: Math.round(kal.foiz_birlik * 10000) / 10000 } : null, olchovlar: olchov,
    // Har kungi avtomatik yozuv (oxirgi 14 kun) va oxirgi 7 kun taxminiy haftalik limit %
    kunlik, oxirgi7_foiz: kunlik.length && kunlik.slice(0, 7).every((x: any) => x.taxmin_foiz != null) ? Math.round(kunlik.slice(0, 7).reduce((s: number, x: any) => s + x.taxmin_foiz, 0) * 10) / 10 : null,
    olchov_kun: olchov[0] ? Math.floor((Date.now() - Date.parse(olchov[0].vaqt)) / 864e5) : null,
    bashorat: k != null ? { hozirgi_hafta_foiz: Math.round(jami * haftaK * k * 10) / 10, pro_hafta_foiz: Math.round(haftaJami * 10) / 10, koef: S.koef } : null,
    izoh: "Kuch birligi = agent seansining ish daqiqasi × model og'irligi. Tizim har kuni sarfni o'zi yozadi (sarf_kunlik). % — siz kiritgan «Usage» o'lchovlari asosida taxmin (sizning o'z chatlaringiz ham limitdan yeydi); yangi foiz kiritsangiz — aniqroq.",
  };
}
