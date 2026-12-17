// «Tizim holati»: Neon, Telegram (bot + fayllar guruhi), Notion, AI (Gemini kalitlari, Groq, Claude agent), Zernio.
// Har tekshiruv alohida, vaqt chegarasi bilan: bittasi ishlamasa qolganlari baribir ko'rinadi.

import { q } from "./db";
import { KEYS } from "./ai";
import { aiStat } from "./ailog";
import { agentEta } from "./oqim";
import * as zernio from "./zernio";

const NEON_BEPUL_MB = 1024; // Neon Free: 1 GB / loyiha (2026-10 dan), 100 CU-soat / oy

async function xavfsiz<T>(f: () => Promise<T>, ms = 12000): Promise<T | { ok: false; xato: string }> {
  try {
    return await Promise.race([f(), new Promise<never>((_, r) => setTimeout(() => r(new Error(`${ms / 1000} s ichida javob yo'q`)), ms))]);
  } catch (e) {
    return { ok: false, xato: String((e as Error).message).slice(0, 200) };
  }
}

const tg = async (metod: string, body?: unknown) => {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${metod}`, {
    method: body ? "POST" : "GET", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000),
  });
  const d: any = await r.json().catch(() => ({}));
  if (!d.ok) throw new Error(d.description || `Telegram ${r.status}`);
  return d.result;
};

async function neon() {
  const t0 = Date.now();
  await q(`select 1`);
  const ping = Date.now() - t0;
  const [hajm, jadvallar, ulanish] = await Promise.all([
    q(`select pg_database_size(current_database())::bigint b, current_database() nom, split_part(version(), ' ', 2) versiya`),
    q(`select relname nom, n_live_tup::bigint qator, pg_total_relation_size(relid)::bigint b from pg_stat_user_tables order by 3 desc limit 14`),
    q(`select count(*)::int n from pg_stat_activity where datname = current_database()`),
  ]);
  const mb = Number(hajm[0].b) / 1048576;
  return { ok: true, ping, nom: hajm[0].nom, versiya: hajm[0].versiya, mb: Math.round(mb * 10) / 10, limitMb: NEON_BEPUL_MB, foiz: Math.round((mb / NEON_BEPUL_MB) * 1000) / 10, ulanishlar: ulanish[0].n,
    jadvallar: jadvallar.map((j) => ({ nom: j.nom, qator: Number(j.qator), kb: Math.round(Number(j.b) / 1024) })) };
}

async function telegram() {
  if (!process.env.TELEGRAM_BOT_TOKEN) return { ok: false, xato: "TELEGRAM_BOT_TOKEN yo'q" };
  const chat = process.env.FILES_CHAT_ID;
  const [men, wh, guruh, azo, f, bolim, oxirgi] = await Promise.all([
    tg("getMe"),
    tg("getWebhookInfo").catch(() => null),
    chat ? tg("getChat", { chat_id: chat }).catch((e) => ({ xato: (e as Error).message })) : null,
    chat ? tg("getChatMemberCount", { chat_id: chat }).catch(() => null) : null,
    q(`select count(*)::int n, coalesce(sum(hajm),0)::bigint b from fayllar`),
    q(`select coalesce(tg_bolim, tur, 'boshqa') bolim, count(*)::int n, coalesce(sum(hajm),0)::bigint b, max(created_at) oxirgi from fayllar group by 1 order by 2 desc`),
    q(`select nom, tur, hajm, created_at from fayllar order by created_at desc limit 5`),
  ]);
  let mavzular: Record<string, unknown> = {};
  try { mavzular = JSON.parse(process.env.FILES_TOPICS || "{}"); } catch { /* bo'sh */ }
  return {
    ok: true,
    bot: { username: men.username, nom: men.first_name },
    webhook: wh ? { ulangan: Boolean(wh.url), host: wh.url ? new URL(wh.url).host : null, kutayotgan: wh.pending_update_count ?? 0, oxirgiXato: wh.last_error_message || null, oxirgiXatoVaqt: wh.last_error_date ? new Date(wh.last_error_date * 1000).toISOString() : null } : null,
    guruh: !chat ? null : (guruh as any)?.xato ? { ok: false, xato: (guruh as any).xato } : { ok: true, nom: (guruh as any)?.title, forum: Boolean((guruh as any)?.is_forum), azolar: azo, mavzular: Object.keys(mavzular) },
    fayllar: { soni: f[0].n, mb: Math.round(Number(f[0].b) / 104857.6) / 10, bolimlar: bolim.map((x) => ({ ...x, mb: Math.round(Number(x.b) / 104857.6) / 10 })), oxirgi },
  };
}

async function notion() {
  const t = process.env.NOTION_TOKEN;
  if (!t) return { ok: false, xato: "NOTION_TOKEN yo'q" };
  const h = { Authorization: `Bearer ${t}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" };
  const t0 = Date.now();
  const r = await fetch("https://api.notion.com/v1/users/me", { headers: h, signal: AbortSignal.timeout(10000) });
  const me: any = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, xato: me?.message || `Notion ${r.status}` };
  const ping = Date.now() - t0;
  const s = await fetch("https://api.notion.com/v1/search", { method: "POST", headers: h, body: JSON.stringify({ page_size: 100, filter: { property: "object", value: "page" } }), signal: AbortSignal.timeout(12000) });
  const sd: any = await s.json().catch(() => ({}));
  const imp = await q(`select count(*)::int n, max(created_at) oxirgi from sahifalar where manba = 'notion'`);
  return { ok: true, ping, bot: me?.name || "integratsiya", workspace: me?.bot?.workspace_name || null, sahifalar: Array.isArray(sd.results) ? sd.results.length : null, yana: Boolean(sd.has_more), import: imp[0] };
}

async function groq() {
  const k = process.env.STT_API_KEY;
  if (!k) return { ok: false, xato: "Kalit yo'q" };
  const r = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${k}` }, signal: AbortSignal.timeout(8000) });
  const d: any = await r.json().catch(() => ({}));
  return r.ok ? { ok: true } : { ok: false, xato: d?.error?.message || d?.error?.code || `Groq ${r.status}` };
}

async function agent() {
  const [h, bugun, oxirgi] = await Promise.all([
    q(`select holat, count(*)::int n from agent_vazifalar where holat in ('navbatda','ishlanmoqda','tasdiq','xato') group by 1`),
    q(`select count(*)::int n from agent_vazifalar where holat in ('bajarildi','joylandi','tasdiq') and updated_at >= date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'`),
    q(`select id, tur, holat, left(buyruq, 90) buyruq, updated_at, model from agent_vazifalar order by updated_at desc nulls last limit 5`),
  ]);
  const s = Object.fromEntries(h.map((x) => [x.holat, x.n]));
  const { chaqiruvHolati } = await import("./chaqir");
  return { ok: true, navbatda: s.navbatda ?? 0, ishlanmoqda: s.ishlanmoqda ?? 0, tasdiq: s.tasdiq ?? 0, xato: s.xato ?? 0, bugun: bugun[0].n, keyingi: agentEta(), oxirgi, chaqiruv: chaqiruvHolati() };
}

async function ai() {
  const k = KEYS();
  const st = await aiStat();
  return { ok: k.length > 0, kalitlar: k.map((x, i) => ({ n: i + 1, oxiri: x.slice(-4) })), tavily: Boolean(process.env.TAVILY_API_KEY), ...st };
}

async function zernioH() {
  const b = await zernio.hammaAkkauntlar();
  const ul = b.some((x) => x.ulangan);
  return { ok: ul && !b.some((x) => x.xato), ulangan: ul, brendlar: b, ranglar: zernio.RANGLAR, xato: ul ? null : "Hech bir loyihaga Zernio ulanmagan" };
}

export async function tizimHolati() {
  const [n, t, no, g, a, iz, z] = await Promise.all([xavfsiz(neon), xavfsiz(telegram, 15000), xavfsiz(notion, 15000), xavfsiz(groq), xavfsiz(agent), xavfsiz(ai), xavfsiz(zernioH)]);
  return { vaqt: new Date().toISOString(), neon: n, telegram: t, notion: no, groq: g, agent: a, ai: iz, zernio: z };
}
