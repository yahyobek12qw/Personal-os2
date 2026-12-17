// Notion'da har loyihaning alohida sahifasi: profil, qoidalar, faol rejalar, statistika, saboqlar, trendlar, tahlillar.
// Asl ma'lumot Neon'da (Studiya OS); Notion — o'qish va ulashish uchun ko'zgu. Har yangilashda avtomatik blok almashtiriladi,
// egasi sahifaga o'zi yozgan narsalar (avtomatik blokdan tashqarida) saqlanib qoladi.

import { q } from "./db";
import * as X from "./xotira";
import * as R from "./reja";
import * as zernio from "./zernio";
import { hozirToshkent } from "./v2";

const NV = "2025-09-03";
async function notion(usul: string, yol: string, body?: unknown) {
  const t = process.env.NOTION_TOKEN;
  if (!t) throw new Error("Notion ulanmagan (NOTION_TOKEN yo'q)");
  const r = await fetch(`https://api.notion.com/v1${yol}`, {
    method: usul,
    headers: { Authorization: `Bearer ${t}`, "Notion-Version": NV, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Notion ${r.status}: ${d.message || "xato"}`);
  return d;
}

const matn = (s: string) => [{ type: "text", text: { content: String(s).slice(0, 1900) } }];
const h2 = (s: string) => ({ object: "block", type: "heading_2", heading_2: { rich_text: matn(s) } });
const h3 = (s: string) => ({ object: "block", type: "heading_3", heading_3: { rich_text: matn(s) } });
const li = (s: string) => ({ object: "block", type: "bulleted_list_item", bulleted_list_item: { rich_text: matn(s) } });
const p = (s: string) => ({ object: "block", type: "paragraph", paragraph: { rich_text: matn(s) } });
const ILOVA = `${(process.env.APP_URL || "https://personal-02.vercel.app").replace(/\/+$/, "")}/`;

// Ildiz sahifa: "📁 Studiya OS · Loyihalar" — integratsiya ko'ra oladigan sahifa ichida bir marta yaratiladi
async function ildiz(): Promise<string> {
  const bor = (await q(`select qiymat from sozlamalar where kalit = 'notion_loyihalar'`))[0]?.qiymat;
  if (bor?.id) {
    const ok = await notion("GET", `/pages/${bor.id}`).then((x) => !x.in_trash && !x.archived).catch(() => false);
    if (ok) return bor.id;
  }
  const izla = async (soz: string) => (await notion("POST", "/search", { query: soz, page_size: 20, filter: { property: "object", value: "page" } })).results as any[];
  const nomi = (x: any) => Object.values<any>(x.properties || {}).find((v) => v.type === "title")?.title?.map((t: any) => t.plain_text).join("") || "";
  let ota: any = (await izla("Studiya OS · Loyihalar")).find((x) => nomi(x).includes("Studiya OS · Loyihalar") && !x.in_trash);
  if (ota) {
    await q(`insert into sozlamalar (kalit, qiymat) values ('notion_loyihalar', $1) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify({ id: ota.id })]);
    return ota.id;
  }
  const nomzod = [...(await izla("Studiya OS")), ...(await izla("Personal OS")), ...(await izla(""))].filter((x) => !x.in_trash && (x.parent?.type === "workspace" || x.parent?.type === "page_id"));
  const asos = nomzod.find((x) => x.parent?.type === "workspace") ?? nomzod[0];
  if (!asos) throw new Error("Notion integratsiyasiga hech bir sahifa ulashilmagan. Notion'da biror sahifani oching → ••• → Connections → integratsiyani qo'shing.");
  ota = await notion("POST", "/pages", {
    parent: { page_id: asos.id },
    icon: { type: "emoji", emoji: "📁" },
    properties: { title: { title: matn("Studiya OS · Loyihalar") } },
    children: [p("Har loyihaning alohida sahifasi. Studiya OS avtomatik yangilaydi (menejer har kuni, yoki loyiha sahifasidagi «Notion'ga yozish»). Loyihalar bir-biriga aralashmaydi.")],
  });
  await q(`insert into sozlamalar (kalit, qiymat) values ('notion_loyihalar', $1) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify({ id: ota.id, ota: asos.id })]);
  return ota.id;
}

async function loyihaSahifasi(b: { id: number; nom: string; sozlama: any }): Promise<string> {
  const bor = b.sozlama?.notion_sahifa;
  if (bor) {
    const ok = await notion("GET", `/pages/${bor}`).then((x) => !x.in_trash && !x.archived).catch(() => false);
    if (ok) return bor;
  }
  const root = await ildiz();
  const s = await notion("POST", "/pages", {
    parent: { page_id: root },
    icon: { type: "emoji", emoji: "📁" },
    properties: { title: { title: matn(b.nom) } },
    children: [p(`«${b.nom}» loyihasi. Pastdagi avtomatik blokni Studiya OS yangilaydi — o'zingiz yozadigan eslatmalarni undan tashqarida yozing. Ilovada: ${ILOVA}#/loyiha/${b.id}`)],
  });
  await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('notion_sahifa', $2::text) - 'notion_blok' where id = $1`, [b.id, s.id]);
  b.sozlama = { ...(b.sozlama || {}), notion_sahifa: s.id, notion_blok: null };
  return s.id;
}

async function mazmun(brendId: number) {
  const [x, pr, rl, st] = await Promise.all([
    X.royxat(brendId, 200),
    X.profilOl(brendId),
    R.rejalar(brendId).catch(() => ({ items: [] as any[] })),
    zernio.loyihaStat(brendId, 28).catch(() => null),
  ]);
  const b: any[] = [];
  const tur = (t: string, n: number) => x.filter((y: any) => y.tur === t).slice(0, n);
  const profil = pr.profil || {};
  const pq = Object.entries(profil).filter(([k, v]) => k !== "yangilangan" && v != null && String(v).trim());
  b.push(h2("Profil"));
  if (pq.length) for (const [k, v] of pq.slice(0, 14)) b.push(li(`${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`));
  else b.push(p("Hali yo'q — Opus tahlilidan keyin to'ladi."));
  const qoida = tur("qoida", 15);
  if (qoida.length) { b.push(h2("Egasining qoidalari")); for (const y of qoida) b.push(li(y.matn)); }
  const faol = rl.items.filter((r: any) => r.holat === "faol" || r.holat === "qoralama").slice(0, 3);
  if (faol.length) {
    b.push(h2("Rejalar"));
    for (const r of faol) {
      b.push(h3(`${r.davr === "hafta" ? "Hafta" : r.davr === "oy" ? "Oy" : "Yil"} · ${r.nom} (${r.bosh} … ${r.oxir})${r.holat === "qoralama" ? " — qoralama" : ` — ${r.umumiy_foiz ?? "?"}% bajarildi, vaqt ${r.vaqt_foiz}%`}`));
      for (const m of r.maqsadlar || []) b.push(li(`🎯 ${m.nom}: ${m.hozir ?? "—"} / ${m.maqsad}${m.birlik || ""}`));
      for (const k of (r.kalendar || []).slice(0, 12)) b.push(li(`${k.sana || "sanasiz"} · ${k.nom} — ${k.holat}`));
    }
  }
  if (st?.jami) {
    b.push(h2("Statistika · 28 kun"));
    b.push(li(`Ko'rish: ${st.jami.views ?? 0} · Layk: ${st.jami.likes ?? 0} · Izoh: ${st.jami.comments ?? 0}${st.obunachi?.current != null ? ` · Obunachi: ${st.obunachi.current}` : ""}`));
    for (const e of (st.eng_yaxshi || []).slice(0, 5)) b.push(li(`Eng yaxshi: ${e.platforma || ""} ${String(e.sana || "").slice(0, 10)} — ${e.korish ?? 0} ko'rish, ${e.layk ?? 0} layk`));
  }
  for (const [t, n, sar] of [["saboq", 15, "Saboqlar"], ["trend", 12, "Trendlar"], ["tahlil", 8, "Tahlillar va research"], ["tanlov", 10, "Tanlovlar"], ["video", 10, "Videolar"], ["natija", 8, "Natijalar"]] as const) {
    const l = tur(t, n);
    if (l.length) { b.push(h2(sar)); for (const y of l) { const m = String(y.matn); b.push(li(/^\d{4}-\d{2}-\d{2}/.test(m) ? m : `${String(y.sana || y.created_at || "").slice(0, 10)} — ${m}`)); } }
  }
  return b.slice(0, 98);
}

export async function notionYoz(brendId: number) {
  await X.jadval();
  const b = (await q(`select id, nom, sozlama from brendlar where id = $1`, [brendId]))[0];
  if (!b) throw new Error("Loyiha topilmadi");
  const sahifa = await loyihaSahifasi(b);
  const bloklar = await mazmun(brendId);
  if (b.sozlama?.notion_blok) await notion("DELETE", `/blocks/${b.sozlama.notion_blok}`).catch(() => {});
  const sarlavha = `🤖 Avtomatik · ${hozirToshkent().sana} ${hozirToshkent().vaqt} — Studiya OS yangiladi`;
  let blokId: string | null = null;
  try {
    const d = await notion("PATCH", `/blocks/${sahifa}/children`, { children: [{ object: "block", type: "synced_block", synced_block: { synced_from: null, children: [p(sarlavha), ...bloklar] } }] });
    blokId = d.results?.[0]?.id ?? null;
  } catch {
    const d = await notion("PATCH", `/blocks/${sahifa}/children`, { children: [{ object: "block", type: "callout", callout: { rich_text: matn(sarlavha), icon: { type: "emoji", emoji: "🤖" }, children: bloklar } }] });
    blokId = d.results?.[0]?.id ?? null;
  }
  await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('notion_blok', $2::text, 'notion_vaqt', now()::text) where id = $1`, [brendId, blokId]);
  const s = await notion("GET", `/pages/${sahifa}`).catch(() => null);
  return { ok: true, sahifa, url: s?.url ?? null, bloklar: bloklar.length };
}
