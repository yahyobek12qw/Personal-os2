// Zernio (Instagram, YouTube, Telegram joylash) integratsiyasi — bir nechta akkaunt.
import { LOYIHALAR_V2, MULTIK_V2, ARXIV_V2, LOYIHALAR_V3 } from "./loyihalar";
// Har bir LOYIHA (brend: masalan «Multik», «product CRM», «EduFlow») o'z Zernio akkauntiga (API kalitiga) ega.
// Kalitlar bazada shifrlangan holda (`brendlar.zernio`) saqlanadi va hech qachon brauzerga qaytarilmaydi.
// Eslatma: `studio_loyiha` — bitta video loyihasi (eski doska); `brendlar` — undan yuqoridagi bo'linish.

import crypto from "node:crypto";
import { q } from "./db";

const BASE = "https://zernio.com/api/v1";
const sir = () => crypto.createHash("sha256").update(`${process.env.SESSION_SECRET || process.env.TELEGRAM_BOT_TOKEN}:zernio`).digest();
export const RANGLAR = ["loy", "oqish", "oila", "pul", "sog", "ish"];

function shifrla(s: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", sir(), iv);
  const b = Buffer.concat([c.update(s, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), b].map((x) => x.toString("base64")).join(".");
}
function och(s: string) {
  const [iv, tag, b] = s.split(".").map((x) => Buffer.from(x, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", sir(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(b), d.final()]).toString("utf8");
}

// ---------- jadval (birinchi murojaatda yaratiladi) ----------
let tayyor: Promise<unknown> | null = null;
export const jadval = () =>
  (tayyor ??= (async () => {
    await q(`create table if not exists brendlar (
      id serial primary key,
      nom text not null,
      rang text not null default 'loy',
      zernio jsonb,
      tartib integer not null default 0,
      created_at timestamptz not null default now()
    )`);
    await q(`alter table kontent_reja add column if not exists brend_id integer references brendlar(id) on delete set null`);
    await q(`alter table studio_loyiha add column if not exists brend_id integer`);
    // Loyiha tavsifi (agentlar uchun) va har loyihaning o'z murojaat havolalari (post oxiriga qo'shiladi)
    await q(`alter table brendlar add column if not exists tavsif text`);
    await q(`alter table brendlar add column if not exists havolalar jsonb`);
    await q(`alter table brendlar add column if not exists profil jsonb`);
    await q(`alter table brendlar add column if not exists sozlama jsonb`);
    // Agent vazifasi qaysi loyihaga tegishli (bot va Studiya OS umumiy jadvali)
    await q(`alter table agent_vazifalar add column if not exists brend_id integer`).catch(() => {});
    await q(`alter table agent_vazifalar add column if not exists kontent_id text`).catch(() => {});
    await q(`alter table chat_suhbat add column if not exists brend_id integer`).catch(() => {});
    // Boshlang'ich loyihalar (bir marta): product CRM va EduFlow — tavsif va havolalar bilan.
    // Zernio kaliti bo'lmasa ham yaratiladi; egasi «Loyihalar → Kalit»da ulaydi.
    const ekildi = await q(`select 1 from sozlamalar where kalit = 'loyihalar_ekildi'`).catch(() => [1]);
    if (!ekildi.length) {
      const bor = (await q(`select lower(nom) as n from brendlar`)).map((r: any) => String(r.n));
      const pk = process.env.PRODUCTCRM_ZERNIO_KEY;
      if (!bor.some((n) => n.includes("crm"))) await q(`insert into brendlar (nom, rang, zernio, tavsif, havolalar, tartib) values ('product CRM', 'pul', $1, $2, $3, 10)`, [
        pk ? JSON.stringify({ k: shifrla(pk), sana: new Date().toISOString() }) : null,
        "product CRM — tikuvxona va kichik korxonalar uchun hisob tizimi (Telegram Mini App). Kontent: tadbirkor, tikuvxona, qarz daftar, oy oxiri hisob-kitobi haqida kulgili/ijtimoiy skitlar; mahsulot faqat syujet ichida, haqiqiy da'volar bilan.",
        JSON.stringify({ ig: "📩 Savol va demo — Telegram: @yahyobekqodirov\n🤖 Bepul sinov: @productCRMbot\n📢 Telegram kanal: @product_crm", tg: "📩 Admin: t.me/yahyobekqodirov\n🤖 Bepul sinov: t.me/productCRMbot\n📢 Kanal: t.me/product_crm" }),
      ]);
      if (!bor.some((n) => n.includes("eduflow"))) await q(`insert into brendlar (nom, rang, tavsif, tartib) values ('EduFlow', 'oqish', $1, 20)`, [
        "EduFlow — o'qituvchilar uchun AI bilan dars boshqaruv tizimi (LMS). Auditoriya: o'qituvchilar. Havolalarni «Loyihalar → Tavsif va havolalar»da kiriting.",
      ]);
      await q(`update brendlar set tavsif = $1 where lower(nom) like '%multik%' and tavsif is null`, ["Multik (Inkframe Stories) — multfilm kanali (YouTube + Instagram). Boshqa loyihalar (product CRM, EduFlow) reklamasi va havolalari qo'shilmaydi."]);
      await q(`insert into sozlamalar (kalit, qiymat) values ('loyihalar_ekildi', 'true'::jsonb) on conflict (kalit) do nothing`).catch(() => {});
    }
    // Loyihalar v2 (egasi, 2026-11-21 kech): Multik, Kino, Qurilish, Avtomobil, Ingliz tili faol; eski product CRM, EduFlow, cartoon — arxivda
    const v2 = await q(`select 1 from sozlamalar where kalit = 'loyihalar_v2'`).catch(() => [1]);
    if (!v2.length) {
      for (const k of ARXIV_V2) await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || '{"arxiv":true,"menejer":false}'::jsonb where lower(nom) like $1`, [`%${k}%`]);
      const bor = (await q(`select id, lower(nom) as n from brendlar`)) as { id: number; n: string }[];
      for (const L of LOYIHALAR_V2) {
        if (bor.some((b) => L.moslik.some((m) => b.n.includes(m)))) continue;
        await q(`insert into brendlar (nom, rang, tavsif, profil, sozlama, tartib) values ($1, $2, $3, $4, $5, $6)`, [
          L.nom, L.rang, L.tavsif, JSON.stringify({ ...L.profil, yangilangan: new Date().toISOString() }),
          JSON.stringify({ bilim: L.bilim, turlar: L.turlar, rejim: "nazorat", menejer: false, ...(L.mavzular ? { mavzular: L.mavzular } : {}) }), L.tartib,
        ]);
      }
      await q(`update brendlar set tavsif = $1, tartib = 1, profil = coalesce(profil,'{}'::jsonb) || $2::jsonb, sozlama = coalesce(sozlama,'{}'::jsonb) || $3::jsonb where lower(nom) like '%multik%' or lower(nom) like '%inkframe%'`,
        [MULTIK_V2.tavsif, JSON.stringify(MULTIK_V2.profil), JSON.stringify({ bilim: MULTIK_V2.bilim })]);
      await q(`insert into sozlamalar (kalit, qiymat) values ('loyihalar_v2', 'true'::jsonb) on conflict (kalit) do nothing`).catch(() => {});
    }
    // v2b: loyiha bo'yicha motion-kit mavzulari (Ingliz tili seriyasi — editorial, kolaj, neon)
    const v2b = await q(`select 1 from sozlamalar where kalit = 'loyihalar_v2b'`).catch(() => [1]);
    if (!v2b.length) {
      await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || '{"mavzular":["editorial","kolaj","neon"]}'::jsonb where sozlama->>'bilim' = 'ingliz-tili' or lower(nom) like '%ingliz%'`);
      await q(`insert into sozlamalar (kalit, qiymat) values ('loyihalar_v2b', 'true'::jsonb) on conflict (kalit) do nothing`).catch(() => {});
    }
    // v3: 6 loyiha (Qurilish → Global EN + O'zbek), har loyihaga til, bozor, 2 platforma, hafta kuni, brend uslubi
    const v3 = await q(`select 1 from sozlamalar where kalit = 'loyihalar_v3'`).catch(() => [1]);
    if (!v3.length) {
      // mavjud o'zbekcha «Qurilish» → «Qurilish (O'zbek)» (ma'lumoti saqlanadi)
      await q(`update brendlar set nom = $1, sozlama = coalesce(sozlama,'{}'::jsonb) || '{"bilim":"qurilish-uz"}'::jsonb where sozlama->>'bilim' = 'qurilish'`, ["Qurilish (O'zbek)"]);
      for (const L of LOYIHALAR_V3) {
        const soz = { bilim: L.bilim, til: L.til, bozor: L.bozor, platformalar: L.platformalar, kun: L.kun, vaqt: L.vaqt, mavzular: L.mavzular, brend: L.brend, ovoz: L.ovoz, turlar: L.turlar, haftalik: 1, ...(L.tarjima_manba ? { tarjima_manba: L.tarjima_manba } : {}) };
        const prof = JSON.stringify({ ...L.profil, yangilangan: new Date().toISOString() });
        const bor = await q(`select id from brendlar where sozlama->>'bilim' = $1 limit 1`, [L.bilim]);
        if (bor.length) await q(`update brendlar set tavsif = $2, tartib = $3, profil = coalesce(profil,'{}'::jsonb) || $4::jsonb, sozlama = coalesce(sozlama,'{}'::jsonb) || $5::jsonb where id = $1`, [bor[0].id, L.tavsif, L.tartib, prof, JSON.stringify(soz)]);
        else await q(`insert into brendlar (nom, rang, tavsif, profil, sozlama, tartib) values ($1, $2, $3, $4, $5, $6)`, [L.nom, L.rang, L.tavsif, prof, JSON.stringify({ ...soz, rejim: "nazorat", menejer: false }), L.tartib]);
      }
      await q(`insert into sozlamalar (kalit, qiymat) values ('loyihalar_v3', 'true'::jsonb) on conflict (kalit) do nothing`).catch(() => {});
    }
    // 2026-11-26: 5-loyiha «Texnika» (egasi UI'da qo'shgan) — bilim papkasi va pasporti bir marta yoziladi
    const tx = await q(`select 1 from sozlamalar where kalit = 'loyiha_texnika_v1'`).catch(() => [1]);
    if (!tx.length) {
      await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || $1::jsonb where lower(nom) like '%texnika%' and coalesce(sozlama->>'bilim','') = ''`,
        [JSON.stringify({ bilim: "texnika", til: "uz", bozor: "O'zbekiston", platformalar: ["instagram", "youtube"], turlar: ["maslahat", "qanday", "faktlar", "top"] })]).catch((e) => console.error("texnika v1", e));
      await q(`insert into sozlamalar (kalit, qiymat) values ('loyiha_texnika_v1', 'true'::jsonb) on conflict (kalit) do nothing`).catch(() => {});
    }
    // 2026-12-13: egasi qarori — yangi asosiy loyiha «Mono hikoyalar» (bilim/loyihalar/mono). SINOV bosqichi: jadvaldan tashqarida,
    // joylanmaydi (joylash_toxtat), Zernio ulanmagan; 3 ta sinov ssenariysini avtopilot bir marta buyuradi (sinov_mavzular).
    const mn = await q(`insert into sozlamalar (kalit, qiymat) values ('loyiha_mono_v1', 'true'::jsonb) on conflict (kalit) do nothing returning kalit`).catch(() => []);
    if (mn.length) {
      const bor = await q(`select id from brendlar where sozlama->>'bilim' = 'mono' limit 1`);
      if (!bor.length) {
        const soz = {
          bilim: "mono", til: "uz", bozor: "O'zbekiston", platformalar: ["instagram", "youtube", "tiktok"], vaqt: "21:00", chastota: 48,
          turlar: ["hikoya", "masal"], rejim: "toliq", menejer: false, jadval: false, joylash_toxtat: true,
          brend: { f: { sar: "Inter", sub: "Inter", mat: "Inter", raq: "Inter" }, r: { ak: "#d7263d", ak2: "#141414" } },
          ovoz: "Gemini TTS Algieba — sokin, iliq erkak hikoyachi",
          sinov_mavzular: [
            "Janjaldan keyingi sukut: ikkovi «men haqman» deb jim yuradi, orada devor o'sadi → «Choy damlaymi?» → birinchi gapirgan yutqazmaydi (brendbuk §7, 1-mavzu)",
            "Uyda telefon, mehmonda shirin so'z: er hammaga shirin, uyda jim → ayol to'kin uyda o'zini kambag'al his qiladi → so'z puldan arzon, lekin qimmatroq (brendbuk §7, 2-mavzu)",
            "Bola gapiradi, ota telefonda: bola bir necha marta urinadi, keyin gapirmay qo'yadi → ota telefonni qo'yadi → eshitmagan bolani yo'qotasiz (brendbuk §7, 13-mavzu)",
          ],
        };
        await q(`insert into brendlar (nom, rang, tavsif, sozlama, tartib) values ($1, 'oila', $2, $3::jsonb, 2)`, ["Mono hikoyalar",
          "Mono hikoyalar — oila, sovchilik, ota-ona va do'stlik haqida qisqa hayotiy hikoyalar; oq-qora chiziqli uslub, hikoyachi ovozi. Auditoriya: O'zbekiston, 18–40 yosh. SINOV: birinchi 3 video joylanmaydi, egasi ko'radi.",
          JSON.stringify(soz)]).catch((e) => console.error("mono v1", e));
      }
    }
    // Eski yagona kalit (sozlamalar.zernio) bo'lsa — «Asosiy» loyihaga ko'chiriladi
    const eski = await q(`select qiymat from sozlamalar where kalit = 'zernio'`).catch(() => []);
    if (eski[0]?.qiymat?.k) {
      const bor = await q(`select 1 from brendlar limit 1`);
      if (!bor.length) await q(`insert into brendlar (nom, zernio) values ('Asosiy', $1)`, [JSON.stringify(eski[0].qiymat)]);
      await q(`delete from sozlamalar where kalit = 'zernio'`);
    }
  })().catch((e) => { tayyor = null; throw e; }));

export type Brend = { id: number; nom: string; rang: string; ulangan: boolean; ulandi: string | null; tavsif?: string | null; havolalar?: { ig?: string; tg?: string } | null; rejim?: string | null; turlar?: string[]; uslublar?: string[]; arxiv?: boolean; bilim?: string | null; vizual?: string; til?: string | null; toifasiz?: boolean };

// hammasi=false — arxivdagilar (sozlama.arxiv) chiqmaydi: menyu, chat, menejer, joylash faqat faol loyihalar bilan ishlaydi
export async function brendlar(hammasi = false): Promise<Brend[]> {
  await jadval();
  const r = await q(`select id, nom, rang, zernio is not null ulangan, zernio->>'sana' ulandi, tavsif, havolalar, sozlama->>'rejim' rejim, coalesce(sozlama->'turlar', '[]'::jsonb) turlar, coalesce(sozlama->'uslublar', '[]'::jsonb) uslublar, profil is not null profil_bor, coalesce((sozlama->>'arxiv')::boolean, false) arxiv, sozlama->>'bilim' bilim, coalesce(sozlama->>'vizual', 'sora') vizual, sozlama->>'til' til, coalesce((sozlama->>'toifasiz')::boolean, false) toifasiz, (sozlama->>'slot')::int slot, sozlama->'yashirin' yashirin from brendlar order by tartib, id`);
  return (hammasi ? r : r.filter((b: any) => !b.arxiv)) as Brend[];
}

async function kalit(brendId: number): Promise<string> {
  await jadval();
  const r = await q(`select nom, zernio from brendlar where id = $1`, [brendId]);
  if (!r.length) throw new Error("Loyiha topilmadi");
  if (!r[0].zernio?.k) throw new Error(`«${r[0].nom}» loyihasiga Zernio ulanmagan`);
  try { return och(r[0].zernio.k); } catch { throw new Error(`«${r[0].nom}»: kalitni o'qib bo'lmadi — qayta kiriting`); }
}

async function zaprosKalit(k: string, usul: string, yol: string, body?: unknown) {
  const r = await fetch(BASE + yol, {
    method: usul,
    headers: { Authorization: `Bearer ${k}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const d: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error || d?.message || `Zernio ${r.status}`);
  return d;
}
const zapros = async (brendId: number, usul: string, yol: string, body?: unknown) => zaprosKalit(await kalit(brendId), usul, yol, body);

const akkMap = (d: any) => ((d.accounts ?? d.data ?? []) as any[]).map((a) => ({ id: a._id ?? a.id, platforma: a.platform, nom: a.username ?? a.displayName ?? a.name, rasm: a.profilePicture ?? a.avatarUrl ?? null }));

// Loyiha yaratish / o'zgartirish. `kalit` berilsa — avval Zernio'da tekshiriladi, keyin shifrlab saqlanadi.
export async function brendSaqla(id: number | null, x: { nom?: string; rang?: string; kalit?: string; tavsif?: string; havolalar?: { ig?: string; tg?: string } }) {
  await jadval();
  const nom = x.nom == null ? null : String(x.nom).trim().slice(0, 40);
  if (!id && !nom) throw new Error("Loyiha nomini yozing");
  if (nom === "") throw new Error("Loyiha nomini yozing");
  if (x.rang != null && !RANGLAR.includes(x.rang)) throw new Error("Noto'g'ri rang");
  let z: string | null = null;
  let akk: ReturnType<typeof akkMap> = [];
  if (x.kalit != null && String(x.kalit).trim()) {
    const t = String(x.kalit).trim();
    if (!/^[A-Za-z0-9_\-.]{16,}$/.test(t)) throw new Error("Kalit formati noto'g'ri");
    try { akk = akkMap(await zaprosKalit(t, "GET", "/accounts?limit=50")); } catch (e) { throw new Error("Zernio kalitni qabul qilmadi: " + (e as Error).message); }
    // Bitta Zernio akkauntini ikki loyihaga ulab qo'ymaslik uchun: akkauntlari boshqa loyihada bormi?
    const ids = new Set(akk.map((a) => a.id));
    for (const b of (await brendlar(true)).filter((b) => b.ulangan && b.id !== id)) {
      const bosh = await akkauntlar(b.id).catch(() => []);
      if (bosh.some((a) => ids.has(a.id))) throw new Error(`Bu Zernio akkaunti allaqachon «${b.nom}» loyihasiga ulangan`);
    }
    z = JSON.stringify({ k: shifrla(t), sana: new Date().toISOString() });
  }
  if (id) {
    const set: string[] = [];
    const val: unknown[] = [];
    if (nom) { val.push(nom); set.push(`nom = $${val.length}`); }
    if (x.rang) { val.push(x.rang); set.push(`rang = $${val.length}`); }
    if (z) { val.push(z); set.push(`zernio = $${val.length}`); }
    if (x.tavsif != null) { val.push(String(x.tavsif).slice(0, 1500) || null); set.push(`tavsif = $${val.length}`); }
    if (x.havolalar != null) { val.push(JSON.stringify({ ig: String(x.havolalar.ig || "").slice(0, 600), tg: String(x.havolalar.tg || "").slice(0, 600) })); set.push(`havolalar = $${val.length}`); }
    if (!set.length) return { id, akkauntlar: akk };
    val.push(id);
    const r = await q(`update brendlar set ${set.join(", ")} where id = $${val.length} returning id`, val);
    if (!r.length) throw new Error("Loyiha topilmadi");
    return { id, akkauntlar: akk };
  }
  const n = (await q(`select count(*)::int n from brendlar`))[0].n;
  if (n >= 12) throw new Error("Ko'pi bilan 12 ta loyiha");
  const r = await q(`insert into brendlar (nom, rang, zernio, tartib) values ($1, $2, $3, $4) returning id`, [nom, x.rang || RANGLAR[n % RANGLAR.length], z, n]);
  return { id: r[0].id as number, akkauntlar: akk };
}

// Arxiv: loyiha va hamma ma'lumoti qoladi; menyu, chat, menejer va joylashdan yashiriladi. Qaytarish — arxiv=false
export async function brendArxiv(id: number, arxiv: boolean) {
  await jadval();
  await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || $2::jsonb where id = $1`, [id, JSON.stringify(arxiv ? { arxiv: true, menejer: false } : { arxiv: false })]);
  return { ok: true };
}

// Zernio'ni uzish: loyiha va uning kontenti qoladi, faqat kalit o'chadi
export async function brendUz(id: number) {
  await jadval();
  await q(`update brendlar set zernio = null where id = $1`, [id]);
  return { ok: true };
}

// Loyihani o'chirish: kontent rejasidagi chiqishlar o'chmaydi — loyihasiz bo'lib qoladi
export async function brendOchir(id: number) {
  await jadval();
  await q(`update studio_loyiha set brend_id = null where brend_id = $1`, [id]);
  await q(`delete from brendlar where id = $1`, [id]);
  return { ok: true };
}

export async function ulanganmi() {
  return (await brendlar()).some((b) => b.ulangan);
}

export async function akkauntlar(brendId: number) {
  return akkMap(await zapros(brendId, "GET", "/accounts?limit=50"));
}

// Hamma ulangan loyihalar bo'yicha: akkauntlar (holat sahifasi uchun) — bittasi xato bersa, qolganlari ko'rinaveradi
export async function hammaAkkauntlar() {
  const l = await brendlar(true);
  return Promise.all(l.map(async (b) => {
    if (!b.ulangan) return { ...b, akkauntlar: [] as ReturnType<typeof akkMap>, xato: null as string | null };
    try { return { ...b, akkauntlar: await akkauntlar(b.id), xato: null as string | null }; } catch (e) { return { ...b, akkauntlar: [], xato: String((e as Error).message).slice(0, 160) }; }
  }));
}

// Postlarni kalendar uchun soddalashtiradi (hamma ulangan loyihalardan, loyiha belgisi bilan)
export async function postlar(limit = 100) {
  const l = (await brendlar()).filter((b) => b.ulangan);
  const xatolar: string[] = [];
  const hammasi = await Promise.all(l.map(async (b) => {
    try {
      const d = await zapros(b.id, "GET", `/posts?limit=${limit}`);
      return ((d.posts ?? d.data ?? []) as any[]).map((p) => {
        const vaqt = p.publishedAt ?? p.scheduledFor ?? p.createdAt ?? null;
        const plat = (p.platforms ?? []).map((x: any) => x.platform ?? x);
        const havola = (p.platforms ?? []).map((x: any) => x.platformPostUrl ?? x.url).find(Boolean) ?? null;
        return { id: p._id ?? p.id, brend_id: b.id, holat: p.status, matn: String(p.content ?? ""), vaqt, platformalar: plat, havola, media: (p.mediaItems ?? []).map((m: any) => ({ url: m.url, tur: m.type })) };
      });
    } catch (e) { xatolar.push(`${b.nom}: ${String((e as Error).message).slice(0, 120)}`); return []; }
  }));
  return { postlar: hammasi.flat(), xato: xatolar.length ? xatolar.join("; ") : null };
}

// Loyiha statistikasi (Zernio analytics dashboard): oxirgi N kun va oldingi davr bilan solishtirish
export async function loyihaStat(brendId: number, kun = 28) {
  const kun2 = (d: Date) => d.toISOString().slice(0, 10);
  const oxir = new Date(Date.now() - 864e5), bosh = new Date(oxir.getTime() - (kun - 1) * 864e5);
  const [d, akk] = await Promise.all([
    zapros(brendId, "GET", `/analytics/dashboard?fromDate=${kun2(bosh)}&toDate=${kun2(oxir)}&compare=previous_period&topPosts=3&recentPosts=0`),
    akkauntlar(brendId).catch(() => []),
  ]);
  const qisqa = (p: any) => ({ id: p.postId ?? null, platforma: p.platform ?? null, sana: p.publishedAt ?? null, korish: p.metrics?.views ?? null, layk: p.metrics?.likes ?? null, izoh: p.metrics?.comments ?? null });
  return { davr: { bosh: kun2(bosh), oxir: kun2(oxir) }, jami: d.totals ?? null, oldingi: d.previousTotals ?? null, obunachi: d.followers ?? null, oldingi_obunachi: d.previousFollowers ?? null, eng_yaxshi: (d.topPosts ?? []).slice(0, 3).map(qisqa), akkauntlar: akk };
}

// Loyiha postlari matni va natijalari (Zernio analytics): eng ko'p ko'rilgan va eng yangi — xotira va ssenariy uchun
export async function postlarTahlil(brendId: number, kun = 120) {
  const bosh = new Date(Date.now() - kun * 864e5).toISOString().slice(0, 10);
  const ol = async (tartib: string) => (await zapros(brendId, "GET", `/analytics?fromDate=${bosh}&limit=40&sortBy=${tartib}&order=desc&view=summary`)).posts ?? [];
  const [top, yangi] = await Promise.all([ol("views"), ol("date")]);
  const map = (p: any) => ({
    id: p._id, post_id: p.postId ?? p.latePostId ?? p.post?._id ?? null, platforma: p.platform, sana: String(p.publishedAt || "").slice(0, 10), havola: p.platformPostUrl ?? null,
    matn: String(p.content ?? "").slice(0, 600), korish: p.analytics?.views ?? 0, layk: p.analytics?.likes ?? 0, izoh: p.analytics?.comments ?? 0,
    saqlash: p.analytics?.saves ?? 0, ulashish: p.analytics?.shares ?? 0, skip: p.analytics?.reelsSkipRate ?? null, tomosha_ms: p.analytics?.igReelsAvgWatchTime ?? null, uzunlik: p.analytics?.videoDurationSeconds ?? null,
  });
  return { top: top.map(map), yangi: yangi.map(map) };
}

// Bitta postning real izohlari (mijoz bo'limi uchun): GET /v1/inbox/comments/{postId}
export async function postIzohlar(brendId: number, postId: string): Promise<Array<{ matn: string; muallif: string | null; platforma: string | null }>> {
  const d = await zapros(brendId, "GET", `/inbox/comments/${encodeURIComponent(postId)}?limit=30`);
  const l: any[] = d.comments ?? d.data ?? [];
  return l.map((c: any) => ({ matn: String(c.message ?? c.text ?? c.content ?? ""), muallif: c.from?.username ?? c.from?.name ?? c.author?.username ?? null, platforma: c.platform ?? d.meta?.platform ?? null })).filter((c) => c.matn.trim());
}

export async function presign(brendId: number, nom: string, turi: string, hajm?: number) {
  const d = await zapros(brendId, "POST", "/media/presign", { filename: nom, contentType: turi, ...(hajm ? { size: hajm } : {}) });
  return { uploadUrl: d.uploadUrl, publicUrl: d.publicUrl };
}

// Post yaratish — faqat egasi ilovada «Joylash»ni tasdiqlaganda chaqiriladi
// sinov (2026-11-30, Sinov rejimi): Instagram'da «trial» — Trial Reels (faqat obunachi bo'lmaganlarga; ≥ 200 obunachi kerak;
// yaxshi ishlasa Instagram o'zi hammaga ochadi), «reels» — oddiy Reels, lekin asosiy to'rda emas (shareToFeed: false).
export type SinovTur = "trial" | "reels";
export function platformaPsd(platforma: string, x: { sarlavha?: string | null; muqova?: string | null; sinov?: SinovTur | null }): Record<string, unknown> | null {
  if (platforma === "youtube") return x.sarlavha ? { title: String(x.sarlavha).slice(0, 100), visibility: "public" } : null;
  if (platforma !== "instagram") return null;
  const sinov = x.sinov === "trial" ? { trialParams: { graduationStrategy: "SS_PERFORMANCE" } } : x.sinov === "reels" ? { shareToFeed: false } : {};
  const psd = { ...(x.muqova ? { instagramThumbnail: x.muqova } : {}), ...sinov };
  return Object.keys(psd).length ? psd : null;
}
export async function postYarat(brendId: number, x: { matn: string; sarlavha?: string | null; media: Array<{ url: string; tur: "video" | "image"; muqova?: string | null }>; akkauntlar: Array<{ id: string; platforma: string }>; vaqt?: string | null; qoralama?: boolean; platformaMatn?: Record<string, string>; sinov?: SinovTur | null }) {
  const body: any = {
    content: x.matn,
    mediaItems: x.media.map((m) => ({ url: m.url, type: m.tur, ...(m.muqova ? { thumbnail: m.muqova } : {}) })),
    // YouTube: sarlavha alohida (aks holda matnning birinchi qatori bo'ladi)
    // Har platformaga o'z matni (customContent): YouTube tavsifi, IG caption + hashtaglar, Telegram posti
    // Muqova: YouTube va Facebook — mediaItems[].thumbnail; Instagram Reels — platformSpecificData.instagramThumbnail (1080×1920)
    platforms: x.akkauntlar.map((a) => {
      const muq = x.media.find((m) => m.tur === "video" && m.muqova)?.muqova;
      const psd = platformaPsd(a.platforma, { sarlavha: x.sarlavha, muqova: muq, sinov: x.sinov });
      return { platform: a.platforma, accountId: a.id, ...(x.platformaMatn?.[a.platforma] ? { customContent: x.platformaMatn[a.platforma] } : {}), ...(psd ? { platformSpecificData: psd } : {}) };
    }),
  };
  if (x.qoralama) body.isDraft = true;
  else if (x.vaqt) { body.scheduledFor = x.vaqt; body.timezone = "Asia/Tashkent"; }
  else body.publishNow = true;
  const d = await zapros(brendId, "POST", "/posts", body);
  const p = d.post ?? d;
  if (!x.qoralama && !x.vaqt && p.status === "failed") throw new Error("Zernio: post chiqmadi — " + String(p.platforms?.map((x: any) => x.errorMessage || x.error).filter(Boolean).join("; ") || "sabab noma'lum"));
  return { id: p._id ?? p.id, holat: p.status };
}

// Faqat chiqmagan qoralamani o'chiradi (egasi o'sha videoni haqiqiy post qilib chiqarganda — takror qoralama qolmasin)
export async function qoralamaOchir(brendId: number, postId: string) {
  const d = await zapros(brendId, "GET", `/posts/${encodeURIComponent(postId)}`).catch(() => null);
  const st = (d?.post ?? d)?.status;
  if (st !== "draft") return { ok: false, holat: st ?? null };
  await zapros(brendId, "DELETE", `/posts/${encodeURIComponent(postId)}`);
  return { ok: true };
}

// Hali chiqmagan (rejalangan) postni bekor qilish — loyiha pauzaga o'tganda eski yo'nalish videosi chiqmasin
export async function rejaliOchir(brendId: number, postId: string) {
  const d = await zapros(brendId, "GET", `/posts/${encodeURIComponent(postId)}`).catch(() => null);
  const st = (d?.post ?? d)?.status;
  if (!["scheduled", "pending", "draft"].includes(String(st))) return { ok: false, holat: st ?? null };
  await zapros(brendId, "DELETE", `/posts/${encodeURIComponent(postId)}`);
  return { ok: true, holat: st };
}

// Post holati va har platformadagi havola (operator hisoboti uchun)
export async function postHolati(brendId: number, postId: string) {
  const d = await zapros(brendId, "GET", `/posts/${encodeURIComponent(postId)}`);
  const p = d.post ?? d;
  const platformalar = ((p.platforms ?? []) as any[]).map((x) => ({
    platforma: String(x.platform ?? ""), holat: x.status ?? null, havola: x.platformPostUrl ?? x.url ?? null,
    xato: x.errorMessage ?? x.error ?? null, accountId: typeof x.accountId === "string" ? x.accountId : x.accountId?._id ?? null,
  }));
  return { holat: String(p.status ?? ""), vaqt: p.publishedAt ?? p.scheduledFor ?? null, platformalar };
}

// Loyihaning so'nggi postlari holati: post ID → Zernio holati (scheduled / publishing / published / partial / failed),
// rejalangan vaqt va xato. Studiya OS'dagi «joylandi» faqat Zernio'ga topshirilganini bildiradi — kanalga chiqqanini shu aytadi.
export type ZHolat = { holat: string; vaqt: string | null; chiqdi: string | null; xato: string | null };
export async function postHolatlari(brendId: number, limit = 100): Promise<Record<string, ZHolat>> {
  const d = await zapros(brendId, "GET", `/posts?limit=${limit}`);
  const out: Record<string, ZHolat> = {};
  for (const p of (d.posts ?? d.data ?? []) as any[]) {
    const id = p._id ?? p.id;
    if (!id) continue;
    const xato = ((p.platforms ?? []) as any[]).map((x) => x.errorMessage || x.error).filter(Boolean).join("; ") || null;
    out[String(id)] = { holat: String(p.status ?? ""), vaqt: p.scheduledFor ?? null, chiqdi: p.publishedAt ?? null, xato };
  }
  return out;
}

// Har post qaysi akkauntlarga yuborilgani (akkaunt ID bo'yicha). Zernio postni nik bo'yicha emas, ID bo'yicha yuboradi:
// Instagram/YouTube nik o'zgarsa ID o'zgarmaydi. Nazoratchiga hozirgi nikni ko'rsatish uchun (Ingliz tili, 2026-11-26:
// @yahyobekqodirov15 → @uzstudy1, jurnalda eski nik qolib, nazoratchi «boshqa akkauntga rejalangan» deb ogohlantirgan).
export async function postAkkauntlari(brendId: number, limit = 100): Promise<Record<string, Array<{ platforma: string; accountId: string | null; holat: string | null }>>> {
  const d = await zapros(brendId, "GET", `/posts?limit=${limit}`);
  const out: Record<string, Array<{ platforma: string; accountId: string | null; holat: string | null }>> = {};
  for (const p of (d.posts ?? d.data ?? []) as any[]) {
    const id = p._id ?? p.id;
    if (!id) continue;
    out[String(id)] = ((p.platforms ?? []) as any[]).map((x) => ({
      platforma: String(x.platform ?? ""), holat: x.status ?? null,
      accountId: typeof x.accountId === "string" ? x.accountId : x.accountId?._id ?? null,
    }));
  }
  return out;
}

// Chiqmagan platformalarni qayta urinish (faqat yiqilganlari qayta ishlaydi)
export async function postQaytaUrin(brendId: number, postId: string) {
  return zapros(brendId, "POST", `/posts/${encodeURIComponent(postId)}/retry`);
}

// Postni olib tashlash. Chiqmagan (qoralama/rejalangan) — yozuv o'chadi; chiqqan — har platformadan unpublish.
// Zernio unpublish qo'llaydigan platformalar (Instagram API o'chirishga ruxsat bermaydi):
const UNPUBLISH = new Set(["threads", "facebook", "twitter", "linkedin", "youtube", "pinterest", "reddit", "bluesky", "googlebusiness", "telegram"]);
export async function postOchir(brendId: number, postId: string) {
  const h = await postHolati(brendId, postId);
  const olindi: Array<{ platforma: string; havola: string | null }> = [];
  const qoldi: Array<{ platforma: string; havola: string | null; sabab: string }> = [];
  if (["draft", "scheduled", "pending", "pending_approval", "cancelled", "failed"].includes(h.holat)) {
    await zapros(brendId, "DELETE", `/posts/${encodeURIComponent(postId)}`);
    for (const p of h.platformalar) olindi.push({ platforma: p.platforma, havola: p.havola });
    return { holat: h.holat, olindi, qoldi };
  }
  for (const p of h.platformalar) {
    if (p.holat !== "published") continue;
    if (!UNPUBLISH.has(p.platforma)) { qoldi.push({ platforma: p.platforma, havola: p.havola, sabab: "platforma API postni o'chirishga ruxsat bermaydi — ilovada qo'lda arxivlang" }); continue; }
    try {
      await zapros(brendId, "POST", `/posts/${encodeURIComponent(postId)}/unpublish`, { platform: p.platforma, ...(p.accountId ? { accountId: p.accountId } : {}) });
      olindi.push({ platforma: p.platforma, havola: p.havola });
    } catch (e) { qoldi.push({ platforma: p.platforma, havola: p.havola, sabab: (e as Error).message.slice(0, 200) }); }
  }
  return { holat: h.holat, olindi, qoldi };
}

// Davr ichida chiqqan postlar (reja progressi uchun): soni va ko'rishlar
export async function davrPostlari(brendId: number, bosh: string, oxir: string) {
  const d = await zapros(brendId, "GET", `/analytics?fromDate=${bosh}&toDate=${oxir}&limit=100&sortBy=date&order=desc&view=summary`);
  const l = ((d.posts ?? []) as any[]).filter((p) => { const s = String(p.publishedAt || "").slice(0, 10); return s >= bosh && s <= oxir; });
  return { soni: l.length, korish: l.reduce((a, p) => a + (Number(p.analytics?.views) || 0), 0), layk: l.reduce((a, p) => a + (Number(p.analytics?.likes) || 0), 0) };
}

// Tahlil: davr ichida chiqqan postlar va to'liq natijalari (har post — bitta platformadagi chiqish).
// Zernio bir sahifada ko'pi bilan 40 ta beradi — sahifalab olinadi (avval limit=100 bitta so'rov edi: 40 dan ko'p postda qolgani tushib qolardi).
export async function davrAnalitika(brendId: number, bosh: string) {
  const hammasi: any[] = [];
  for (let sahifa = 1; sahifa <= 10; sahifa++) {
    const d = await zapros(brendId, "GET", `/analytics?fromDate=${bosh}&limit=40&page=${sahifa}&sortBy=date&order=desc&view=summary`);
    const l = (d.posts ?? []) as any[];
    hammasi.push(...l);
    const pg = d.pagination ?? {};
    if (!l.length || sahifa >= Number(pg.pages || 1) || (pg.total != null && hammasi.length >= Number(pg.total))) break;
  }
  const kor = new Set<string>();
  return hammasi.filter((p) => { const k = String(p._id ?? ""); if (kor.has(k)) return false; kor.add(k); return String(p.publishedAt || "").slice(0, 10) >= bosh; }).map((p) => {
    const a = p.analytics ?? {};
    const n = (v: unknown) => (v == null ? null : Number(v) || 0);
    const pl = (p.platforms ?? [])[0] ?? {};
    return {
      id: String(p._id ?? ""), post_id: p.postId ?? p.latePostId ?? p.post?._id ?? null, platforma: p.platform ?? null, sana: String(p.publishedAt || "").slice(0, 10),
      vaqt: String(p.publishedAt || ""), tashqi: p.isExternal === true && !p.latePostId,
      havola: p.platformPostUrl ?? null, muqova: p.thumbnailUrl ?? (p.mediaItems ?? []).find((m: any) => m.thumbnail || m.type === "image")?.thumbnail ?? null, matn: String(p.content ?? "").slice(0, 160),
      korish: n(a.views) ?? 0, layk: n(a.likes) ?? 0, izoh: n(a.comments) ?? 0, ulashish: n(a.shares) ?? 0, saqlash: n(a.saves) ?? 0, qamrov: n(a.reach), obuna: n(a.follows),
      tomosha_ms: n(a.igReelsAvgWatchTime), tugatish: a.completionRate == null ? null : Number(a.completionRate),
      skip: n(a.reelsSkipRate), davomiylik: n(a.videoDurationSeconds),
      // Raqam qachon yangilangan: platforma bermasa Zernio oxirgi ma'lum qiymatni saqlaydi (syncStatus = unavailable)
      yangilandi: a.lastUpdated ?? null, sinxron: pl.syncStatus ?? null,
    };
  });
}

// Loyiha Zernio postlaridagi media havolalari: post ID → [url]. Chatdan yoki boshqa yo'l bilan joylangan postni
// Studiya videosiga (natija.media_url / toliq_url — o'sha Zernio havolasi) bog'lash uchun.
export async function postMedia(brendId: number, limit = 100): Promise<Map<string, string[]>> {
  const d = await zapros(brendId, "GET", `/posts?limit=${limit}`);
  const m = new Map<string, string[]>();
  for (const p of (d.posts ?? d.data ?? []) as any[]) {
    const urls = (p.mediaItems ?? []).map((x: any) => String(x.url || "")).filter(Boolean);
    if (urls.length) m.set(String(p._id ?? p.id), urls);
  }
  return m;
}

// Takror joylash to'sig'i (2026-12-01: «Deraza tirqishi» 29.11 da 15:00 va 18:00 da ikki marta chiqdi).
// Oxirgi `soat` ichida shu loyihada chiqqan yoki rejalangan postlardan: bir xil media havolasi yoki bir platformada
// birinchi qatori (YouTube'da sarlavha) o'xshash post. Topilsa — qisqa tavsif, aks holda null. Zernio javob bermasa — null (joylash to'xtamaydi).
export async function takrorPost(brendId: number, x: { urls: string[]; matnlar: Array<{ platforma: string; matn: string }> }, soat = 72): Promise<string | null> {
  const { birinchiQator, oxshashlik, umumiySozlar, TAKROR_CHEGARA } = await import("./tahlilHisob");
  const urls = new Set(x.urls.filter(Boolean));
  const chegara = Date.now() - soat * 3600e3;
  // /posts — Zernio orqali yaratilganlar (rejalanganlari ham); /analytics — platformadan sinxron qilinganlar ham (qo'lda joylangan)
  const [d, an] = await Promise.all([
    zapros(brendId, "GET", `/posts?limit=50`).catch(() => null),
    zapros(brendId, "GET", `/analytics?fromDate=${new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)}&limit=40&sortBy=date&order=desc&view=summary`).catch(() => null),
  ]);
  type Q = { platforma: string; qator: string; vaqt: number; nom: string; hol: string; media: string[] };
  const l: Q[] = [];
  for (const p of (d?.posts ?? d?.data ?? []) as any[]) {
    const st = String(p.status ?? "");
    if (!["published", "scheduled", "publishing", "partial", "pending"].includes(st)) continue;
    const vaqt = Date.parse(p.publishedAt ?? p.scheduledFor ?? p.createdAt ?? "") || 0;
    const media = (p.mediaItems ?? []).map((m: any) => String(m.url || "")).filter(Boolean);
    const hol = st === "published" ? "chiqqan" : "rejalangan";
    for (const pt of (p.platforms ?? []) as any[]) {
      const pl = String(pt.platform ?? pt ?? "");
      const qator = birinchiQator(pl === "youtube" ? pt.platformSpecificData?.title || pt.customContent || p.content : pt.customContent || p.content);
      l.push({ platforma: pl, qator, vaqt, nom: birinchiQator(p.content).slice(0, 70), hol, media });
    }
  }
  for (const p of (an?.posts ?? []) as any[]) {
    const qator = birinchiQator(p.content);
    l.push({ platforma: String(p.platform ?? ""), qator, vaqt: Date.parse(p.publishedAt ?? "") || 0, nom: qator.slice(0, 70), hol: "chiqqan", media: [] });
  }
  const qachon = (t: number) => new Date(t + 5 * 3600e3).toISOString().slice(5, 16).replace("T", " ").replace(/^(\d\d)-(\d\d)/, "$2.$1");
  for (const y of l) if (y.vaqt >= chegara && y.media.some((u) => urls.has(u))) return `«${y.nom}» — xuddi shu video fayl ${qachon(y.vaqt)} da ${y.hol}`;
  for (const m of x.matnlar) {
    const shu = l.filter((y) => y.platforma === m.platforma);
    // Seriya nomi kabi ko'p postda takrorlanadigan so'zlar hisobga kirmaydi (bir post ikki manbada bo'lsa — bir marta)
    const umumiy = umumiySozlar([...new Set(shu.map((y) => y.qator))]);
    for (const y of shu) {
      if (y.vaqt < chegara) continue;
      const s = oxshashlik(y.qator, birinchiQator(m.matn), umumiy);
      if (s >= TAKROR_CHEGARA) return `«${y.nom}» — o'xshash post ${qachon(y.vaqt)} da ${y.hol} (${m.platforma}, o'xshashlik ${Math.round(s * 100)} %)`;
    }
  }
  return null;
}

// Bitta post natijasi (Sinov rejimi uchun): ko'rish, qamrov, birinchi soniyalarda o'tkazib yuborish (skip, %), o'rtacha tomosha.
// Zernio sinxron qilayotgan bo'lsa (202) yoki platforma ma'lumot bermasa — null.
export async function postAnalitika(brendId: number, postId: string) {
  const d = await zapros(brendId, "GET", `/analytics?postId=${encodeURIComponent(postId)}`).catch(() => null);
  const a = d?.analytics;
  if (!a) return null;
  const n = (v: unknown) => (v == null ? null : Number(v) || 0);
  return {
    korish: n(a.views) ?? 0, qamrov: n(a.reach), layk: n(a.likes) ?? 0, izoh: n(a.comments) ?? 0, ulashish: n(a.shares) ?? 0, saqlash: n(a.saves) ?? 0,
    obuna: n(a.follows), tomosha_ms: n(a.igReelsAvgWatchTime), skip: n(a.reelsSkipRate), davomiylik: n(a.videoDurationSeconds),
    havola: d.platformPostUrl ?? a.platformPostUrl ?? null, holat: d.status ?? null,
  };
}

// Loyiha Instagram akkauntining obunachilari (Trial Reels sharti: professional akkauntda ≥ 200). Bilinmasa — null.
export async function igObunachi(brendId: number): Promise<{ accountId: string; obunachi: number | null } | null> {
  const ig = (await akkauntlar(brendId).catch(() => [])).find((x: any) => x.platforma === "instagram");
  if (!ig) return null;
  const d = await zapros(brendId, "GET", `/accounts/follower-stats?accountIds=${encodeURIComponent(ig.id)}&granularity=daily`).catch(() => null);
  const a = (d?.accounts ?? []).find((x: any) => String(x._id ?? x.id) === String(ig.id));
  return { accountId: ig.id, obunachi: a?.currentFollowers == null ? null : Number(a.currentFollowers) };
}

// Sinov maydoni (toifasiz bo'lim): yangi vizual va ovoz uslublari sinaladigan alohida «loyiha» — hech qayerga joylanmaydi.
// Bitta bo'ladi; yo'q bo'lsa yaratiladi.
export async function sinovOl(): Promise<{ id: number; yangi: boolean }> {
  await jadval();
  const r = (await q(`select id from brendlar where coalesce((sozlama->>'toifasiz')::boolean, false) order by id limit 1`))[0];
  if (r) return { id: r.id, yangi: false };
  const n = (await q(`select coalesce(max(tartib), 0) + 1 n from brendlar`))[0]?.n ?? 99;
  const y = await q(`insert into brendlar (nom, rang, tartib, sozlama, tavsif) values ('Sinov maydoni', 'ish', $1, $2::jsonb, $3) returning id`,
    [n, JSON.stringify({ toifasiz: true, vizual: "sora", rejim: "nazorat", til: "uz" }), "Toifasiz bo'lim: yangi vizual va ovoz uslublari, SFX va musiqa sinovlari. Natijalar hech qayerga joylanmaydi; yoqqan uslub loyihaga ko'chiriladi."]);
  return { id: y[0].id as number, yangi: true };
}
