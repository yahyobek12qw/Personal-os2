// Studiya OS — platforma mantiqi: sahifalar, kontent rejasi, studiya ko'rinishi, fayllar, montaj, global qidiruv.

import { q } from "./db";
import * as v2 from "./v2";
import * as zernio from "./zernio";
import { kunQosh } from "./parse";
import { urlProksi, proksi } from "./media";
import { jadval as xJadval } from "./xotira";
import { formatOl } from "./format";
import { TUR_MAP } from "./turlar";
import { USLUB_MAP } from "./uslublar";

export const STUDIYA_URL = `${(process.env.APP_URL || "https://personal-02.vercel.app").replace(/\/+$/, "")}/`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const uuid = (x: unknown) => {
  const s = String(x ?? "");
  if (!UUID.test(s)) throw new Error("Noto'g'ri ID");
  return s;
};

// ======================= SAHIFALAR =======================

// TipTap JSON'dan oddiy matn (qidiruv va AI uchun)
export function docMatn(n: any): string {
  if (!n) return "";
  if (n.type === "text") return n.text || "";
  const ichi = (n.content || []).map(docMatn).join(n.type === "doc" ? "\n" : "");
  return ["paragraph", "heading", "listItem", "taskItem", "blockquote", "codeBlock"].includes(n.type) ? ichi + "\n" : ichi;
}

export function bazaMatn(b: any): string {
  const us = (b.ustunlar || []) as any[];
  return (b.qatorlar || []).map((r: any) => us.map((u) => r.q?.[u.id]).filter((v) => v != null && v !== "").join(" · ")).join("\n");
}

export async function sahifaNusxa(id: string) {
  const p = (await q(`select * from sahifalar where id = $1`, [uuid(id)]))[0];
  if (!p) throw new Error("Sahifa topilmadi");
  return sahifaSaqla(null, { nom: p.nom + " (nusxa)", ikon: p.ikon, ota_id: p.ota_id, soha_id: p.soha_id, kontent: p.kontent, baza: p.baza, manba: "nusxa" });
}

export async function sahifaDaraxt() {
  const r = await q(`select id, ota_id, nom, ikon, sevimli, tartib, updated_at, soha_id, (baza is not null) baza from sahifalar where not arxiv order by tartib, created_at`);
  return { sahifalar: r };
}

export async function sahifa(id: string) {
  const p = (await q(`select * from sahifalar where id = $1`, [uuid(id)]))[0];
  if (!p) throw new Error("Sahifa topilmadi");
  const [bolalar, yol, reja] = await Promise.all([
    q(`select id, nom, ikon from sahifalar where ota_id = $1 and not arxiv order by tartib, created_at`, [p.id]),
    q(`with recursive y as (select id, ota_id, nom, ikon, 0 d from sahifalar where id = $1 union all select s.id, s.ota_id, s.nom, s.ikon, y.d+1 from sahifalar s join y on s.id = y.ota_id where y.d < 30) select id, nom, ikon from y where id <> $1 order by d desc`, [p.id]),
    q(`select id, nom, holat, to_char(sana,'YYYY-MM-DD') sana from kontent_reja where sahifa_id = $1`, [p.id]),
  ]);
  return { sahifa: p, bolalar, yol, kontent: reja };
}

export async function sahifaSaqla(id: string | null, x: any) {
  const ruxsat = ["nom", "ikon", "muqova", "ota_id", "soha_id", "sevimli", "arxiv", "tartib"];
  const set: string[] = [];
  const val: unknown[] = [];
  for (const k of ruxsat) if (k in x) { val.push(x[k] === "" ? null : x[k]); set.push(`${k} = $${val.length}`); }
  if ("kontent" in x) {
    val.push(JSON.stringify(x.kontent)); set.push(`kontent = $${val.length}::jsonb`);
    val.push(docMatn(x.kontent).slice(0, 50000)); set.push(`matn = $${val.length}`);
  }
  if ("baza" in x) {
    const b = x.baza && typeof x.baza === "object" ? x.baza : null;
    if (b && JSON.stringify(b).length > 900000) throw new Error("Baza juda katta");
    val.push(b ? JSON.stringify(b) : null); set.push(`baza = $${val.length}::jsonb`);
    if (b) { val.push(bazaMatn(b).slice(0, 50000)); set.push(`matn = $${val.length}`); }
  }
  if (x.ota_id) uuid(x.ota_id);
  if (id) {
    uuid(id);
    if (x.ota_id === id) throw new Error("Sahifa o'ziga ota bo'lolmaydi");
    if (x.ota_id) {
      const avlod = await q(`with recursive a as (select id, 0 d from sahifalar where id = $1 union all select s.id, a.d+1 from sahifalar s join a on s.ota_id = a.id where a.d < 30) select 1 from a where id = $2`, [id, x.ota_id]);
      if (avlod.length) throw new Error("Sahifani o'zining ichki sahifasiga ko'chirib bo'lmaydi");
    }
    if (!set.length) return { id };
    val.push(id);
    const r = await q(`update sahifalar set ${set.join(", ")}, updated_at = now() where id = $${val.length} returning id, updated_at`, val);
    if (!r.length) throw new Error("Sahifa topilmadi");
    return r[0];
  }
  const t = await q(`select coalesce(max(tartib),0)+1 t from sahifalar where ota_id is not distinct from $1`, [x.ota_id ?? null]);
  const r = await q(
    `insert into sahifalar (nom, ikon, ota_id, soha_id, kontent, matn, tartib, manba, baza) values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9::jsonb) returning id`,
    [x.nom || "Nomsiz", x.ikon ?? null, x.ota_id ?? null, x.soha_id ?? null, JSON.stringify(x.kontent ?? { type: "doc", content: [] }), x.baza ? bazaMatn(x.baza) : docMatn(x.kontent), t[0].t, x.manba ?? "ilova", x.baza ? JSON.stringify(x.baza) : null],
  );
  return { id: r[0].id };
}

const AVLOD = `with recursive a as (select id, 0 d from sahifalar where id = $1 union all select s.id, a.d+1 from sahifalar s join a on s.ota_id = a.id where a.d < 30) select id from a`;
export async function sahifaOchir(id: string) {
  await q(`update sahifalar set arxiv = true, updated_at = now() where id in (${AVLOD})`, [uuid(id)]);
  return { ok: true };
}
export async function sahifaQaytar(id: string) {
  await q(`update sahifalar set arxiv = false, ota_id = case when ota_id in (select id from sahifalar where arxiv) and id = $1 then null else ota_id end, updated_at = now() where id in (${AVLOD})`, [uuid(id)]);
  return { ok: true };
}
export async function savat() {
  return { sahifalar: await q(`select s.id, s.nom, s.ikon, s.updated_at from sahifalar s where s.arxiv and (s.ota_id is null or not exists (select 1 from sahifalar o where o.id = s.ota_id and o.arxiv)) order by s.updated_at desc limit 100`) };
}

// Matndan (markdown-ga yaqin) TipTap hujjati — AI va import uchun
export function matndanDoc(matn: string) {
  const content: any[] = [];
  const txt = (s: string) => (s ? [{ type: "text", text: s }] : []);
  let ro: any = null;
  const yop = () => { if (ro) { content.push(ro); ro = null; } };
  for (const qator of String(matn || "").split(/\r?\n/)) {
    const l = qator.trimEnd();
    let m: RegExpMatchArray | null;
    if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { yop(); content.push({ type: "heading", attrs: { level: m[1].length }, content: txt(m[2]) }); }
    else if ((m = l.match(/^\s*[-*]\s+\[( |x)\]\s+(.*)$/i))) {
      if (!ro || ro.type !== "taskList") { yop(); ro = { type: "taskList", content: [] }; }
      ro.content.push({ type: "taskItem", attrs: { checked: m[1].toLowerCase() === "x" }, content: [{ type: "paragraph", content: txt(m[2]) }] });
    } else if ((m = l.match(/^\s*[-*•]\s+(.*)$/))) {
      if (!ro || ro.type !== "bulletList") { yop(); ro = { type: "bulletList", content: [] }; }
      ro.content.push({ type: "listItem", content: [{ type: "paragraph", content: txt(m[1]) }] });
    } else if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) {
      if (!ro || ro.type !== "orderedList") { yop(); ro = { type: "orderedList", content: [] }; }
      ro.content.push({ type: "listItem", content: [{ type: "paragraph", content: txt(m[1]) }] });
    } else if ((m = l.match(/^>\s?(.*)$/))) { yop(); content.push({ type: "blockquote", content: [{ type: "paragraph", content: txt(m[1]) }] }); }
    else if (/^---+$/.test(l)) { yop(); content.push({ type: "horizontalRule" }); }
    else { yop(); content.push({ type: "paragraph", content: txt(l.replace(/\*\*(.+?)\*\*/g, "$1")) }); }
  }
  yop();
  while (content.length && content[content.length - 1].type === "paragraph" && !content[content.length - 1].content.length) content.pop();
  return { type: "doc", content };
}

// ======================= NOTION IMPORT =======================

const NV = "2025-09-03";
async function notion(yol: string, body?: unknown) {
  const t = process.env.NOTION_TOKEN;
  if (!t) throw new Error("Notion ulanmagan");
  const r = await fetch(`https://api.notion.com/v1${yol}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${t}`, "Notion-Version": NV, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d: any = await r.json();
  if (!r.ok) throw new Error(d.message || `Notion ${r.status}`);
  return d;
}
const rt = (a: any[] = []) => a.map((x) => x.plain_text).join("");
const rtNodes = (a: any[] = []) =>
  a.filter((x) => x.plain_text).map((x) => {
    const marks: any[] = [];
    if (x.annotations?.bold) marks.push({ type: "bold" });
    if (x.annotations?.italic) marks.push({ type: "italic" });
    if (x.annotations?.strikethrough) marks.push({ type: "strike" });
    if (x.annotations?.code) marks.push({ type: "code" });
    if (x.href) marks.push({ type: "link", attrs: { href: x.href } });
    return { type: "text", text: x.plain_text, ...(marks.length ? { marks } : {}) };
  });
const sarlavhaOl = (p: any) => {
  for (const v of Object.values<any>(p.properties || {})) if (v.type === "title") return rt(v.title) || "Nomsiz";
  return "Nomsiz";
};

export async function notionQidir(soz: string) {
  const d = await notion("/search", { query: soz || "", page_size: 20, filter: { property: "object", value: "page" } });
  return { items: d.results.map((p: any) => ({ id: p.id, nom: sarlavhaOl(p), ikon: p.icon?.emoji ?? null, url: p.url, vaqt: p.last_edited_time })) };
}

async function bloklar(id: string) {
  const out: any[] = [];
  let cursor: string | undefined;
  do {
    const d = await notion(`/blocks/${id}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`);
    out.push(...d.results);
    cursor = d.has_more ? d.next_cursor : undefined;
  } while (cursor && out.length < 600);
  return out;
}

export async function notionImport(id: string, ota_id: string | null = null) {
  const pid = String(id).replace(/^.*([0-9a-f]{32}).*$/i, "$1").replace(/-/g, "");
  if (!/^[0-9a-f]{32}$/i.test(pid)) throw new Error("Notion havolasi noto'g'ri");
  const p = await notion(`/pages/${pid}`);
  const bl = await bloklar(pid);
  const content: any[] = [];
  let ro: any = null;
  const yop = () => { if (ro) { content.push(ro); ro = null; } };
  for (const b of bl) {
    const v = b[b.type] || {};
    const ichi = rtNodes(v.rich_text);
    const ro2 = (t: string, item: any) => { if (!ro || ro.type !== t) { yop(); ro = { type: t, content: [] }; } ro.content.push(item); };
    switch (b.type) {
      case "paragraph": yop(); content.push({ type: "paragraph", content: ichi }); break;
      case "heading_1": case "heading_2": case "heading_3": yop(); content.push({ type: "heading", attrs: { level: Number(b.type.slice(-1)) }, content: ichi }); break;
      case "bulleted_list_item": ro2("bulletList", { type: "listItem", content: [{ type: "paragraph", content: ichi }] }); break;
      case "numbered_list_item": ro2("orderedList", { type: "listItem", content: [{ type: "paragraph", content: ichi }] }); break;
      case "to_do": ro2("taskList", { type: "taskItem", attrs: { checked: Boolean(v.checked) }, content: [{ type: "paragraph", content: ichi }] }); break;
      case "quote": case "callout": yop(); content.push({ type: "blockquote", content: [{ type: "paragraph", content: (b.type === "callout" && v.icon?.emoji ? [{ type: "text", text: v.icon.emoji + " " }] : []).concat(ichi) }] }); break;
      case "code": yop(); content.push({ type: "codeBlock", attrs: { language: v.language || null }, content: rt(v.rich_text) ? [{ type: "text", text: rt(v.rich_text) }] : [] }); break;
      case "divider": yop(); content.push({ type: "horizontalRule" }); break;
      case "image": { yop(); const u = v.external?.url || v.file?.url; if (u) content.push({ type: "image", attrs: { src: v.external?.url || urlProksi(u), alt: rt(v.caption) } }); break; }
      case "bookmark": case "embed": case "video": case "file": case "pdf": { yop(); const u = v.url || v.external?.url || v.file?.url; if (u) content.push({ type: "paragraph", content: [{ type: "text", text: rt(v.caption) || u, marks: [{ type: "link", attrs: { href: u } }] }] }); break; }
      case "child_page": yop(); content.push({ type: "paragraph", content: [{ type: "text", text: `📄 ${v.title}` }] }); break;
      default: if (ichi.length) { yop(); content.push({ type: "paragraph", content: ichi }); }
    }
  }
  yop();
  const doc = { type: "doc", content };
  const mavjud = (await q(`select id from sahifalar where notion_id = $1`, [p.id]))[0];
  if (mavjud) {
    await sahifaSaqla(mavjud.id, { nom: sarlavhaOl(p), ikon: p.icon?.emoji ?? null, kontent: doc, arxiv: false });
    return { id: mavjud.id, yangilandi: true };
  }
  const r = await sahifaSaqla(null, { nom: sarlavhaOl(p), ikon: p.icon?.emoji ?? "📄", kontent: doc, ota_id, manba: "notion" });
  await q(`update sahifalar set notion_id = $1 where id = $2`, [p.id, r.id]);
  return { id: r.id, yangilandi: false };
}

// ======================= KONTENT REJASI =======================

export const KONTENT_HOLAT = ["goya", "ssenariy", "ishlab_chiqarish", "tayyor", "rejalashtirildi", "chiqdi", "bekor"];

export async function kontentRoyxat() {
  await zernio.jadval();
  const r = await q(`select k.*, to_char(k.sana,'YYYY-MM-DD') sana, to_char(k.vaqt,'HH24:MI') vaqt, l.nom loyiha_nom, s.nom sahifa_nom, b.nom brend_nom
    from kontent_reja k left join studio_loyiha l on l.id = k.studio_loyiha_id left join sahifalar s on s.id = k.sahifa_id left join brendlar b on b.id = k.brend_id
    where k.holat <> 'bekor' order by k.sana nulls first, k.vaqt nulls last, k.created_at desc`);
  return { items: r };
}

export async function kontentSaqla(id: string | null, x: any) {
  const ruxsat = ["nom", "turi", "holat", "sana", "vaqt", "platformalar", "studio_loyiha_id", "sahifa_id", "zernio_post_id", "caption", "havola", "media_url", "izoh", "brend_id", "format", "video_turi", "uslub"];
  if (x.holat && !KONTENT_HOLAT.includes(x.holat)) throw new Error("Noto'g'ri holat");
  await xJadval();
  // Format va video turi: faqat ma'lum qiymatlar (bo'sh — «aniqlanmagan»)
  if ("format" in x) x.format = formatOl(x.format);
  if ("video_turi" in x) x.video_turi = x.video_turi && TUR_MAP[String(x.video_turi)] ? String(x.video_turi) : null;
  if ("uslub" in x) x.uslub = x.uslub && (USLUB_MAP[String(x.uslub)] || String(x.uslub) === "aralash") ? String(x.uslub) : null;
  if ("brend_id" in x) x.brend_id = x.brend_id ? Number(x.brend_id) || null : null;
  const val: unknown[] = [];
  const set: string[] = [];
  for (const k of ruxsat) if (k in x) { val.push(x[k] === "" ? null : x[k]); set.push(`${k} = $${val.length}`); }
  if (id) {
    uuid(id);
    if (!set.length) return { id };
    val.push(id);
    const r = await q(`update kontent_reja set ${set.join(", ")}, updated_at = now() where id = $${val.length} returning id`, val);
    if (!r.length) throw new Error("Topilmadi");
    return { id };
  }
  if (!String(x.nom || "").trim()) throw new Error("Nomini yozing");
  const cols = set.map((s) => s.split(" = ")[0]);
  const r = await q(`insert into kontent_reja (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`, val);
  return { id: r[0].id };
}

export async function kontentOchir(id: string) {
  await q(`delete from kontent_reja where id = $1`, [uuid(id)]);
  return { ok: true };
}

// ======================= KALENDAR (umumiy) =======================

export async function kalendar(bosh: string, oxir: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bosh) || !/^\d{4}-\d{2}-\d{2}$/.test(oxir)) throw new Error("Sana noto'g'ri");
  await xJadval();
  const [hayot, kontent, studiya, agent] = await Promise.all([
    q(`select e.id, e.tur, e.nom, e.soha_id, e.holat, to_char(e.sana,'YYYY-MM-DD') sana, to_char(e.vaqt,'HH24:MI') vaqt, e.summa::float summa
       from elementlar e where e.sana between $1 and $2 and e.holat <> 'bekor' and e.tur not in ('odat','tolov') order by e.sana, e.vaqt nulls last`, [bosh, oxir]),
    q(`select k.id, k.nom, k.turi, k.holat, to_char(k.sana,'YYYY-MM-DD') sana, to_char(k.vaqt,'HH24:MI') vaqt, k.platformalar, k.studio_loyiha_id, k.havola, k.zernio_post_id, k.brend_id, l.nom loyiha_nom, k.izoh, k.sahifa_id, k.media_url, k.format, k.video_turi, k.uslub, k.caption
       from kontent_reja k left join studio_loyiha l on l.id = k.studio_loyiha_id where k.sana between $1 and $2 and k.holat <> 'bekor'`, [bosh, oxir]),
    q(`select id, nom, holat, brend_id, to_char((created_at at time zone 'Asia/Tashkent')::date,'YYYY-MM-DD') sana from studio_loyiha where (created_at at time zone 'Asia/Tashkent')::date between $1 and $2`, [bosh, oxir]),
    // Agent ishlari (video, tahlil): yaratilgan kun bo'yicha — media natijasi borlari joylash oynasiga olib boradi
    q(`select id, tur, holat, brend_id, left(split_part(buyruq, E'\n', 1), 120) nom, to_char((created_at at time zone 'Asia/Tashkent')::date,'YYYY-MM-DD') sana, to_char(created_at at time zone 'Asia/Tashkent','HH24:MI') vaqt,
              (natija ? 'media_url' or natija ? 'toliq_url' or natija ? 'media_urls' or natija ? 'tg_file_id') media
       from agent_vazifalar where (created_at at time zone 'Asia/Tashkent')::date between $1 and $2 and holat not in ('rad','bekor') and tur in ('video','tahlil','studio','post','rasmpost','kontent') order by id`, [bosh, oxir]).catch(() => []),
  ]);
  let postlar: any[] = [];
  let zernioXato: string | null = null;
  const ulangan = await zernio.ulanganmi();
  if (ulangan) {
    try {
      const bog = new Set(kontent.map((k) => k.zernio_post_id).filter(Boolean));
      const z = await zernio.postlar(100);
      zernioXato = z.xato;
      postlar = z.postlar
        .filter((p) => p.vaqt && !bog.has(p.id))
        .map((p) => { const t = new Date(new Date(p.vaqt).getTime() + 5 * 3600e3).toISOString(); return { ...p, sana: t.slice(0, 10), soat: t.slice(11, 16) }; })
        .filter((p) => p.sana >= bosh && p.sana <= oxir);
    } catch (e) { zernioXato = (e as Error).message; }
  }
  return { hayot, kontent, studiya, agent, postlar, zernio: { ulangan, xato: zernioXato } };
}

// ======================= STUDIYA (ko'rinish) =======================

export async function studiya() {
  const [loyihalar, tugunlar, kut, agent] = await Promise.all([
    zernio.jadval().then(() => q(`select id, nom, mavzu, holat, reklama, format, brend_id, created_at, updated_at from studio_loyiha order by updated_at desc nulls last, id desc`)),
    q(`select loyiha_id, kalit, nom, holat, foiz, bosqich, tartib, mazmun->>'rasm' rasm, mazmun->>'media_url' media_url, mazmun->>'media_tur' media_tur from studio_tugun order by loyiha_id, tartib, id`),
    q(`select tur, count(*)::int n from studio_kutubxona group by tur`),
    q(`select id, tur, holat, bosqich, suhbat_id, left(buyruq, 140) buyruq, (natija ? 'media_url' or natija ? 'toliq_url' or natija ? 'media_urls') media, created_at, updated_at from agent_vazifalar order by id desc limit 12`).catch(() => q(`select id, tur, holat, left(buyruq, 140) buyruq, created_at, updated_at from agent_vazifalar order by id desc limit 8`)),
  ]);
  const reja = await q(`select studio_loyiha_id, id, nom, holat, to_char(sana,'YYYY-MM-DD') sana from kontent_reja where studio_loyiha_id is not null`);
  return {
    url: STUDIYA_URL,
    loyihalar: loyihalar.map((l) => {
      const t = tugunlar.filter((x) => x.loyiha_id === l.id);
      const asosiy = t.filter((x) => !String(x.kalit).startsWith("sahna-"));
      const tasdiq = t.filter((x) => x.holat === "tasdiqlandi").length;
      const video = t.find((x) => x.kalit === "video");
      return {
        ...l,
        tugunlar: asosiy.map((x) => ({ kalit: x.kalit, nom: x.nom, holat: x.holat, foiz: x.foiz })),
        sahnalar: t.filter((x) => String(x.kalit).startsWith("sahna-")).length,
        foiz: t.length ? Math.round((tasdiq / t.length) * 100) : 0,
        tekshiruvda: t.filter((x) => x.holat === "tekshiruvda").length,
        rasm: (t.find((x) => x.rasm) || {}).rasm ?? null,
        video: video?.media_url ? { url: video.media_url, proksi: urlProksi(video.media_url) } : null,
        reja: reja.filter((r) => r.studio_loyiha_id === l.id),
        havola: `${STUDIYA_URL}#l=${l.id}`,
      };
    }),
    kutubxona: kut,
    agent,
  };
}

// Studiya (video) loyihasini loyihaga (brendga) biriktirish; unga bog'langan kontent rejasi ham shu loyihaga o'tadi
export async function studioBrend(id: number, brendId: number | null) {
  await zernio.jadval();
  if (!Number.isInteger(id)) throw new Error("Noto'g'ri ID");
  if (brendId != null && !(await q(`select 1 from brendlar where id = $1`, [brendId])).length) throw new Error("Loyiha topilmadi");
  const r = await q(`update studio_loyiha set brend_id = $2 where id = $1 returning id`, [id, brendId]);
  if (!r.length) throw new Error("Studiya loyihasi topilmadi");
  if (brendId != null) await q(`update kontent_reja set brend_id = $2 where studio_loyiha_id = $1 and brend_id is null`, [id, brendId]);
  return { ok: true };
}

// Montaj uchun studiyadagi tayyor media (video, ovoz, rasm)
export async function studiyaMedia() {
  const r = await q(`select t.loyiha_id, l.nom loyiha, l.brend_id, t.kalit, t.nom, t.mazmun->>'media_url' url, coalesce(t.mazmun->>'media_tur','video') tur, t.mazmun->>'rasm' rasm, t.mazmun->>'davomiylik' davomiylik, t.updated_at
    from studio_tugun t join studio_loyiha l on l.id = t.loyiha_id where t.mazmun->>'media_url' is not null order by t.updated_at desc limit 200`);
  return r.filter((x) => /^https:\/\//.test(x.url)).map((x) => ({ ...x, manba: "studiya", src: urlProksi(x.url), thumb: x.rasm && /^https:/.test(x.rasm) ? urlProksi(x.rasm) : null }));
}

// Montaj uchun yangi imzolangan havolalar
export async function proksilar(urllar: string[], fidlar: string[]) {
  const url: Record<string, string> = {};
  const fid: Record<string, string> = {};
  for (const u of (urllar || []).slice(0, 50)) if (/^https:\/\//.test(u)) url[u] = urlProksi(u);
  for (const f of (fidlar || []).slice(0, 50)) if (/^[\w-]{20,}$/.test(f)) fid[f] = proksi(f);
  return { url, fid };
}

// ======================= FAYLLAR =======================

// Fayllar: Telegram arxivi + studiya natijalari + agent videolari; loyiha (brend) va sana bilan.
// Videolarning oldindan ko'rish kadri brauzerda bir marta olinadi va fayl_rasm jadvalida saqlanadi.
export async function fayllar(tur?: string) {
  await q(`create table if not exists fayl_rasm (kalit text primary key, rasm text not null, created_at timestamptz not null default now())`);
  const [r, st, ag, rasmlar] = await Promise.all([
    q(`select f.*, e.nom el_nom, e.id el_id, e.soha_id, e.brend_id el_brend from fayllar f join elementlar e on e.id = f.element_id ${tur ? "where f.tur = $1" : ""} order by f.created_at desc limit 300`, tur ? [tur] : []),
    studiyaMedia(),
    !tur || tur === "video" || tur === "rasm" ? q(`select id, tur, bosqich, holat, zanjir, brend_id, left(split_part(buyruq, E'\n', 1), 100) nom, natija, created_at from agent_vazifalar
        where (natija ? 'arxiv' or natija ? 'toliq_url' or natija ? 'media_url' or natija ? 'media_urls') and holat not in ('rad','bekor') order by id desc limit 80`).catch(() => []) : Promise.resolve([] as any[]),
    q(`select kalit, rasm from fayl_rasm`),
  ]);
  const rasm = new Map(rasmlar.map((x: any) => [x.kalit, x.rasm]));
  const tg = r.map((f) => ({ ...v2.faylKorinish(f), fid: Number(f.hajm || 0) <= 20 * 1024 * 1024 ? f.file_id : null, sana: f.created_at, element: { id: f.el_id, nom: f.el_nom }, soha_id: f.soha_id, manba: "telegram", brend_id: f.brend_id ?? f.el_brend ?? null }));
  // Studiya: ovoz fayllariga o'sha loyiha videosining rasmi (muqova)
  const muqova = new Map<number, string>();
  for (const x of st) if (x.thumb && !muqova.has(x.loyiha_id)) muqova.set(x.loyiha_id, x.thumb);
  const stud = st.filter((x) => !tur || x.tur === tur || (tur === "rasm" && x.rasm)).map((x) => ({
    id: `st:${x.loyiha_id}:${x.kalit}`, tur: x.tur === "ovoz" ? "ovoz" : "video", nom: `${x.loyiha} · ${x.nom}`, src: x.src, thumb: x.thumb, muqova: x.thumb || muqova.get(x.loyiha_id) || null, katta: false, tgLink: null,
    manba: "studiya", url: x.url, loyiha_id: x.loyiha_id, brend_id: x.brend_id ?? null, sana: x.updated_at,
  }));
  const agBarcha = ag.flatMap((a: any) => {
    const n = a.natija || {};
    const u = n.arxiv || n.toliq_url || n.media_url || (n.media_urls || [])[0];
    if (!u || !/^https:\/\//.test(u)) return [];
    const video = a.tur === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(u) || /\/api\/media\?/.test(u);
    if (tur && (tur === "video") !== video) return [];
    const src = /studiya-os\.vercel\.app\/api\/media/.test(u) ? u.replace(/^https:\/\/[^/]+/, "") : urlProksi(u);
    return [{ ...a, video, src }];
  });
  // Bitta video = bitta fayl: namuna va nazoratchi qaytargan versiyalar asosiy video ichida (lib/versiya.ts)
  const { ildizlar, guruhla } = await import("./versiya");
  const agGuruh = guruhla(agBarcha, await ildizlar(agBarcha.map((a: any) => a.id)).catch(() => new Map<number, number>()));
  const agent = agGuruh.map(({ asosiy: a, versiyalar }) => ({
    id: `ag:${a.id}`, tur: a.video ? "video" : "rasm", nom: `#${a.id} · ${String(a.nom).replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, "")}`, src: a.src, thumb: a.video ? null : a.src,
    katta: false, tgLink: null, manba: "agent", agent_id: a.id, brend_id: a.brend_id ?? null, sana: a.created_at, versiya: versiyalar.length,
  }));
  const items = [...stud, ...agent, ...tg].map((x: any) => ({ ...x, thumb: x.thumb || rasm.get(String(x.id)) || null }));
  items.sort((a: any, b: any) => String(b.sana || "").localeCompare(String(a.sana || "")));
  return { items };
}
export async function faylRasm(kalit: string, rasm: string) {
  if (!/^[\w:.-]{1,80}$/.test(kalit) || !/^data:image\/(jpeg|webp|png);base64,/.test(rasm) || rasm.length > 90000) throw new Error("Rasm noto'g'ri");
  await q(`insert into fayl_rasm (kalit, rasm) values ($1, $2) on conflict (kalit) do update set rasm = excluded.rasm`, [kalit, rasm]);
  return { ok: true };
}

// ======================= MONTAJ =======================

// Montajlar loyiha bo'yicha alohida (brend_id); brend berilmasa — hammasi
let montajUstun: Promise<unknown> | null = null;
const montajJadval = () => (montajUstun ??= q(`alter table montaj_loyiha add column if not exists brend_id integer`).catch((e) => { montajUstun = null; throw e; }));
export async function montajlar(brend: number | null = null) {
  await montajJadval();
  return { items: await q(`select id, nom, olcham, natija_url, updated_at, timeline->>'v' v, timeline->>'muqova' muqova, case when jsonb_typeof(timeline->'klipler') = 'array' then jsonb_array_length(timeline->'klipler') end klip from montaj_loyiha where ($1::int is null or brend_id = $1) order by updated_at desc`, [brend]) };
}
export async function montaj(id: string) {
  const r = (await q(`select * from montaj_loyiha where id = $1`, [uuid(id)]))[0];
  if (!r) throw new Error("Montaj topilmadi");
  return r;
}
export async function montajSaqla(id: string | null, x: any) {
  const tl = x.timeline ? JSON.stringify(x.timeline) : null;
  if (tl && tl.length > 900000) throw new Error("Montaj juda katta");
  if (id) {
    const r = await q(`update montaj_loyiha set nom = coalesce($2, nom), olcham = coalesce($3, olcham), timeline = coalesce($4::jsonb, timeline), natija_url = coalesce($5, natija_url), updated_at = now() where id = $1 returning id, updated_at`, [uuid(id), x.nom ?? null, x.olcham ?? null, tl, x.natija_url ?? null]);
    if (!r.length) throw new Error("Montaj topilmadi");
    return r[0];
  }
  await montajJadval();
  const r = await q(`insert into montaj_loyiha (nom, olcham, timeline, brend_id) values ($1, $2, coalesce($3::jsonb, '{"klipler":[],"matnlar":[]}'::jsonb), $4) returning id`, [x.nom || "Yangi montaj", x.olcham || "1080x1920", tl, Number(x.brend_id) || null]);
  return { id: r[0].id };
}
export async function montajOchir(id: string) {
  await q(`delete from montaj_loyiha where id = $1`, [uuid(id)]);
  return { ok: true };
}

// ======================= MOLIYA TRENDI =======================
export async function moliyaTrend() {
  const r = await q(`select to_char(date_trunc('month', sana),'YYYY-MM') oy,
      coalesce(sum(case when tur='daromad' then summa end),0)::float daromad,
      coalesce(sum(case when tur='xarajat' then summa end),0)::float xarajat
    from elementlar where tur in ('xarajat','daromad') and sana >= (date_trunc('month', now() at time zone 'Asia/Tashkent') - interval '5 months')::date
    group by 1 order by 1`);
  return { oylar: r };
}

// ======================= GLOBAL QIDIRUV =======================

export async function qidiruv(soz: string) {
  const t = String(soz || "").trim();
  if (t.length < 2) return { items: [] };
  const p = `%${t}%`;
  const [el, sah, kon, st] = await Promise.all([
    q(`select id, tur, nom, soha_id, to_char(sana,'YYYY-MM-DD') sana from elementlar where nom ilike $1 or matn ilike $1 order by (nom ilike $1) desc, updated_at desc limit 15`, [p]),
    q(`select id, nom, ikon, left(matn, 120) parcha from sahifalar where not arxiv and (nom ilike $1 or matn ilike $1) order by (nom ilike $1) desc, updated_at desc limit 15`, [p]),
    q(`select id, nom, holat, to_char(sana,'YYYY-MM-DD') sana from kontent_reja where nom ilike $1 or caption ilike $1 limit 10`, [p]),
    q(`select id, nom, mavzu from studio_loyiha where nom ilike $1 or mavzu ilike $1 limit 8`, [p]),
  ]);
  return {
    items: [
      ...sah.map((x) => ({ turi: "sahifa", id: x.id, nom: x.nom, ikon: x.ikon, izoh: x.parcha })),
      ...el.map((x) => ({ turi: "element", id: x.id, nom: x.nom, tur: x.tur, izoh: x.sana })),
      ...kon.map((x) => ({ turi: "kontent", id: x.id, nom: x.nom, izoh: `${x.holat}${x.sana ? " · " + x.sana : ""}` })),
      ...st.map((x) => ({ turi: "studiya", id: x.id, nom: x.nom, izoh: x.mavzu })),
    ],
  };
}

// ======================= BOSH SAHIFA uchun xulosa =======================

export async function xulosa() {
  const bugun = v2.hozirToshkent().sana;
  const [b, kon, sah, st] = await Promise.all([
    v2.bugunKorinish(),
    q(`select id, nom, holat, turi, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt, platformalar, brend_id from kontent_reja where sana between $1 and $2 and holat not in ('bekor','chiqdi') order by sana, vaqt nulls last limit 6`, [bugun, kunQosh(bugun, 7)]),
    q(`select id, nom, ikon, updated_at from sahifalar where not arxiv order by updated_at desc limit 5`),
    q(`select count(*) filter (where holat = 'tekshiruvda')::int tekshiruv from studio_tugun`),
  ]);
  return { bugun: b, kontent: kon, sahifalar: sah, studiya: st[0] };
}

// ======================= INTEGRATSIYALAR =======================

export async function integratsiyalar() {
  const zb = await zernio.hammaAkkauntlar();
  const z = zb.some((b) => b.ulangan);
  const akk = zb.flatMap((b) => b.akkauntlar.map((a) => ({ ...a, brend_id: b.id, brend: b.nom })));
  const zx = zb.map((b) => b.xato && `${b.nom}: ${b.xato}`).filter(Boolean).join("; ") || null;
  const [st, dbv] = await Promise.all([
    q(`select (select count(*) from elementlar)::int elementlar, (select count(*) from sahifalar)::int sahifalar, (select count(*) from fayllar)::int fayllar, (select count(*) from studio_loyiha)::int studiya`),
    q(`select version() v`),
  ]);
  return {
    neon: { ulangan: true, versiya: String(dbv[0].v).split(" ").slice(0, 2).join(" "), ...st[0] },
    telegram: { ulangan: Boolean(process.env.TELEGRAM_BOT_TOKEN), arxiv: Boolean(process.env.FILES_CHAT_ID) },
    notion: { ulangan: Boolean(process.env.NOTION_TOKEN) },
    gemini: { ulangan: Boolean(process.env.GEMINI_API_KEY) },
    zernio: { ulangan: z, akkauntlar: akk, xato: zx },
    studiya: { url: STUDIYA_URL },
  };
}
