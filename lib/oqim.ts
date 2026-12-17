// Chat dvigateli: model tanlash va oqim (SSE) bilan javob.
// Provayderlar: Gemini (bepul kalit), Claude API (egasi kalit kiritsa), Claude agent (rejali Claude navbati — obuna orqali).

import crypto from "node:crypto";
import { q } from "./db";
import { aiLog } from "./ailog";
import { ASBOBLAR, tizim, qisqaNatija, KEY, KEYS, loyihalarMatni, type Amal } from "./ai";
import { claudeChaqir, kutishMatni, agentTuri } from "./chaqir";

export type Fayl = { nom: string; mime: string; b64: string };
export type Hodisa = (e: Record<string, unknown>) => void;

// ---------------- kalitlar (bazada shifrlangan) ----------------
const sir = (n: string) => crypto.createHash("sha256").update(`${process.env.SESSION_SECRET || process.env.TELEGRAM_BOT_TOKEN}:${n}`).digest();
export function shifrla(nom: string, s: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", sir(nom), iv);
  const b = Buffer.concat([c.update(s, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), b].map((x) => x.toString("base64")).join(".");
}
export function och(nom: string, s: string) {
  const [iv, tag, b] = s.split(".").map((x) => Buffer.from(x, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", sir(nom), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(b), d.final()]).toString("utf8");
}
export async function anthropicKalit(): Promise<string | null> {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  const r = await q(`select qiymat from sozlamalar where kalit = 'anthropic'`);
  try { return r[0]?.qiymat?.k ? och("anthropic", r[0].qiymat.k) : null; } catch { return null; }
}
export async function anthropicSaqla(k: string) {
  const t = String(k || "").trim();
  if (!/^sk-ant-[\w-]{20,}$/.test(t)) throw new Error("Kalit «sk-ant-…» bilan boshlanadi");
  const r = await fetch("https://api.anthropic.com/v1/models?limit=5", { headers: { "x-api-key": t, "anthropic-version": "2023-06-01" } });
  if (!r.ok) throw new Error(`Anthropic kalitni qabul qilmadi (${r.status})`);
  await q(`insert into sozlamalar (kalit, qiymat) values ('anthropic', $1) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify({ k: shifrla("anthropic", t), sana: new Date().toISOString() })]);
  return { ok: true };
}
export async function anthropicOchir() {
  await q(`delete from sozlamalar where kalit = 'anthropic'`);
  return { ok: true };
}

// ---------------- modellar ----------------
export type Model = { id: string; nom: string; izoh: string; tur: "gemini" | "claude" | "agent"; bor: boolean };
export async function modellar(): Promise<Model[]> {
  const ak = Boolean(await anthropicKalit());
  return [
    { id: "gemini-3.5-flash-lite", nom: "Gemini Flash-Lite", izoh: "Tez, bepul — kundalik ishlar", tur: "gemini", bor: Boolean(KEY()) },
    { id: "gemini-3.5-flash", nom: "Gemini Flash", izoh: "Kuchliroq, bepul — 5–10 s", tur: "gemini", bor: Boolean(KEY()) },
    { id: "claude-agent", nom: "Claude (agent)", izoh: "Obunangizdagi Claude — navbat orqali, javob 1 soatgacha; og‘ir tahlil, ssenariy", tur: "agent", bor: true },
    { id: "claude-sonnet-5-5", nom: "Claude Sonnet 5.5", izoh: ak ? "Darhol, asboblar bilan (API — pullik)" : "API kaliti kerak (pullik)", tur: "claude", bor: ak },
    { id: "claude-opus-5-5", nom: "Claude Opus 5.5", izoh: ak ? "Eng kuchli (API — qimmatroq)" : "API kaliti kerak (pullik)", tur: "claude", bor: ak },
    { id: "claude-haiku-5-5", nom: "Claude Haiku 5.5", izoh: ak ? "Tez va arzon (API)" : "API kaliti kerak (pullik)", tur: "claude", bor: ak },
  ];
}

async function korsatma() {
  const r = await q(`select qiymat from sozlamalar where kalit = 'ai_korsatma'`);
  return String(r[0]?.qiymat?.matn || "").slice(0, 4000);
}
export async function korsatmaSaqla(matn: string) {
  await q(`insert into sozlamalar (kalit, qiymat) values ('ai_korsatma', $1) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify({ matn: String(matn || "").slice(0, 4000) })]);
  return { ok: true };
}
export async function korsatmaOl() {
  return { matn: await korsatma() };
}

// ---------------- SSE o'qish ----------------
async function* sse(r: Response) {
  const rd = r.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await rd.read();
    if (done) break;
    buf += dec.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const blok = buf.slice(0, i); buf = buf.slice(i + 2);
      const data = blok.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      if (data && data !== "[DONE]") { try { yield JSON.parse(data); } catch {} }
    }
  }
}

export type Ktx = { matn: string; brend: number | null; rejim: string; suhbat: string | null; oxirgi?: string };
const BOSH_KTX: Ktx = { matn: "", brend: null, rejim: "nazorat", suhbat: null };

async function asbobBajar(name: string, args: any, amallar: Amal[], h: Hodisa, ktx: Ktx = BOSH_KTX) {
  const a = ASBOBLAR[name];
  h({ t: "asbob", asbob: name, holat: "boshlandi" });
  let natija: any;
  try {
    natija = a ? await a.f({ ...(args ?? {}), _ktx: ktx }) : { xato: "Bunday asbob yo'q" };
    const am: Amal = { asbob: name, natija: qisqaNatija(name, natija), ok: !natija?.xato };
    if (natija?.agent_id) { am.agent_id = Number(natija.agent_id); am.brend_id = natija.brend_id ?? null; (am as any).bosqich = natija.bosqich ?? (name === "video_buyurtma" ? "video" : null); (am as any).rejim = natija.rejim ?? null; }
    if (Array.isArray(natija?.takliflar)) am.takliflar = natija.takliflar;
    if (natija?.joylash) am.joylash = natija.joylash;
    amallar.push(am); h({ t: "asbob", ...am, holat: "tugadi" });
  } catch (e) {
    natija = { xato: (e as Error).message };
    const am = { asbob: name, natija: (e as Error).message, ok: false };
    amallar.push(am); h({ t: "asbob", ...am, holat: "tugadi" });
  }
  return natija;
}

// ---------------- Gemini (oqim + asboblar) ----------------
async function gemini(model: string, tarix: Array<{ rol: string; matn: string }>, xabar: string, fayllar: Fayl[], h: Hodisa, signal: AbortSignal, ktx: Ktx = BOSH_KTX) {
  const contents: any[] = tarix.map((m) => ({ role: m.rol === "user" ? "user" : "model", parts: [{ text: m.matn }] }));
  contents.push({ role: "user", parts: [...fayllar.map((f) => ({ inline_data: { mime_type: f.mime, data: f.b64 } })), { text: xabar }] });
  const tools = [{ functionDeclarations: Object.entries(ASBOBLAR).map(([name, a]) => ({ name, ...a.s })) }];
  const system = tizim(await korsatma(), await loyihalarMatni(), ktx.matn, ktx.rejim);
  const amallar: Amal[] = [];
  let javob = "";
  const zaxira = model === "gemini-3.5-flash" ? ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"] : ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.5-flash"];
  let ishlatilgan = zaxira[0];
  for (let qadam = 0; qadam < 7; qadam++) {
    let r: Response | null = null;
    let oxirgiXato = "";
    const juftlar = KEYS().flatMap((k) => zaxira.map((m) => [k, m] as const));
    for (const [kalit, m] of juftlar) {
      // javob sarlavhalari 25 s ichida kelmasa — keyingi modelga o'tamiz
      const ctl = new AbortController();
      const ulash = () => ctl.abort();
      signal.addEventListener("abort", ulash);
      const timer = setTimeout(() => ctl.abort(), 25000);
      const t0 = Date.now(), ki = KEYS().indexOf(kalit) + 1;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:streamGenerateContent?alt=sse&key=${kalit}`, {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, tools, generationConfig: { temperature: 0.5 } }),
        });
      } catch (e) {
        clearTimeout(timer);
        if (signal.aborted) throw e;
        oxirgiXato = `${m}: javob kelmadi`; r = null; await aiLog(ki, m, 0, Date.now() - t0, "chat"); continue;
      }
      clearTimeout(timer);
      await aiLog(ki, m, r.status, Date.now() - t0, "chat");
      if (r.ok) { ishlatilgan = m; break; }
      const d: any = await r.json().catch(() => ({}));
      oxirgiXato = d?.error?.message || `Gemini ${r.status}`;
      if (![429, 503, 404, 500].includes(r.status)) break;
      r = null;
    }
    if (!r) throw new Error(/quota|exceeded/i.test(oxirgiXato) ? "Gemini bepul limiti tugadi — boshqa model tanlang yoki keyinroq urining" : oxirgiXato);
    const parts: any[] = [];
    for await (const ch of sse(r)) {
      for (const p of ch.candidates?.[0]?.content?.parts ?? []) {
        if (p.text && !p.thought) { javob += p.text; h({ t: "matn", d: p.text }); }
        parts.push(p);
      }
    }
    // matn bo'laklarini birlashtirib, model javobini tarixga qo'shamiz
    const birlash: any[] = [];
    for (const p of parts) { const l = birlash[birlash.length - 1]; if (p.text && l && l.text !== undefined && !l.functionCall && !p.thoughtSignature && !l.thoughtSignature) l.text += p.text; else birlash.push({ ...p }); }
    contents.push({ role: "model", parts: birlash.length ? birlash : [{ text: "" }] });
    const chaqiruv = parts.filter((p) => p.functionCall);
    if (!chaqiruv.length) break;
    const javoblar: any[] = [];
    for (const p of chaqiruv) {
      const { name, args, id } = p.functionCall;
      const natija = await asbobBajar(name, args, amallar, h, ktx);
      javoblar.push({ functionResponse: { name, ...(id ? { id } : {}), response: { natija } } });
    }
    contents.push({ role: "user", parts: javoblar });
    if (javob && !javob.endsWith("\n")) { javob += "\n\n"; h({ t: "matn", d: "\n\n" }); }
  }
  return { javob: javob.trim(), amallar, model: ishlatilgan };
}

// ---------------- Claude API (oqim + asboblar) ----------------
const kichik = (x: any): any => {
  if (Array.isArray(x)) return x.map(kichik);
  if (x && typeof x === "object") { const o: any = {}; for (const [k, v] of Object.entries(x)) o[k] = k === "type" && typeof v === "string" ? v.toLowerCase() : kichik(v); return o; }
  return x;
};
async function claude(model: string, tarix: Array<{ rol: string; matn: string }>, xabar: string, fayllar: Fayl[], h: Hodisa, signal: AbortSignal, ktx: Ktx = BOSH_KTX) {
  const key = await anthropicKalit();
  if (!key) throw new Error("Claude API kaliti kiritilmagan (Integratsiyalar)");
  const messages: any[] = tarix.map((m) => ({ role: m.rol === "user" ? "user" : "assistant", content: m.matn }));
  // ketma-ket bir xil rollarni birlashtirish (Claude talabi)
  const toza: any[] = [];
  for (const m of messages) { const l = toza[toza.length - 1]; if (l && l.role === m.role) l.content += "\n\n" + m.content; else toza.push(m); }
  if (toza[0]?.role === "assistant") toza.shift();
  const content: any[] = fayllar.map((f) => (f.mime === "application/pdf" ? { type: "document", source: { type: "base64", media_type: f.mime, data: f.b64 } } : { type: "image", source: { type: "base64", media_type: f.mime, data: f.b64 } }));
  content.push({ type: "text", text: xabar });
  const tl = toza[toza.length - 1];
  if (tl && tl.role === "user") toza.push({ role: "assistant", content: "…" });
  toza.push({ role: "user", content });
  const tools = Object.entries(ASBOBLAR).map(([name, a]) => ({ name, description: a.s.description, input_schema: kichik(a.s.parameters) }));
  const system = tizim(await korsatma(), await loyihalarMatni(), ktx.matn, ktx.rejim);
  const amallar: Amal[] = [];
  let javob = "";
  for (let qadam = 0; qadam < 8; qadam++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 4096, system, messages: toza, tools, stream: true }),
    });
    if (!r.ok) { const d: any = await r.json().catch(() => ({})); throw new Error(d?.error?.message || `Claude ${r.status}`); }
    const bloklar: any[] = [];
    let stop = "";
    for await (const e of sse(r)) {
      if (e.type === "content_block_start") bloklar[e.index] = e.content_block.type === "tool_use" ? { ...e.content_block, _json: "" } : { ...e.content_block };
      else if (e.type === "content_block_delta") {
        const b = bloklar[e.index];
        if (e.delta.type === "text_delta") { b.text = (b.text || "") + e.delta.text; javob += e.delta.text; h({ t: "matn", d: e.delta.text }); }
        else if (e.delta.type === "input_json_delta") b._json += e.delta.partial_json;
      } else if (e.type === "message_delta") stop = e.delta?.stop_reason || stop;
      else if (e.type === "error") throw new Error(e.error?.message || "Claude xatosi");
    }
    const yakuniy: any[] = bloklar.filter(Boolean).map((b: any) => (b.type === "tool_use" ? { type: "tool_use", id: b.id, name: b.name, input: b._json ? JSON.parse(b._json) : {} } : b.type === "text" ? { type: "text", text: b.text || "" } : null)).filter(Boolean);
    toza.push({ role: "assistant", content: yakuniy });
    if (stop !== "tool_use") break;
    const natijalar: any[] = [];
    for (const b of yakuniy.filter((x: any) => x && x.type === "tool_use") as any[]) {
      const n = await asbobBajar(b.name, b.input, amallar, h, ktx);
      natijalar.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(n).slice(0, 60000) });
    }
    toza.push({ role: "user", content: natijalar });
    if (javob && !javob.endsWith("\n")) { javob += "\n\n"; h({ t: "matn", d: "\n\n" }); }
  }
  return { javob: javob.trim(), amallar, model };
}

// ---------------- Claude agent (rejali Claude navbati) ----------------
export async function agentgaYubor(tarix: Array<{ rol: string; matn: string }>, xabar: string, faol = "", brendId: number | null = null) {
  const kontekst = tarix.slice(-6).map((m) => `${m.rol === "user" ? "Egasi" : "Yordamchi"}: ${m.matn.slice(0, 1200)}`).join("\n");
  const yoriq = `\n\n---\nBU STUDIYA OS CHATIDAGI TOPSHIRIQ (egasi ilovadagi chatda obunadagi Claude'ga yozgan). Hisobot shablonisiz, chat javobi sifatida bajar:
- "matn" — to'liq javob, markdown (qisqa sarlavhalar, punktlar); u chatda ko'rinadi. Oddiy savolga qisqa javob; ssenariy, reja, research so'ralsa — sifatli va to'liq. Kerak bo'lsa WebSearch/WebFetch va Projects bilimlari.
- "qisqa" — 1–2 qator (botga). "takliflar" — ixtiyoriy 1–3 keyingi qadam ("buyruq" — chatga yuboriladigan to'liq matn).
- Ilovada narsa yaratish kerak bo'lsa (egasi so'ragan yoki uzun natija), "matn" OXIRIGA shu blokni qo'sh — ilova o'zi bajaradi va blokni ko'rsatmaydi:
\`\`\`studiya
[{"tur":"sahifa","nom":"Nomi","ikon":"🎬","matn":"markdown mazmun"},{"tur":"yozuv","matn":"ertaga 10:00 montajni tekshirish"},{"tur":"kontent","nom":"Chiqish nomi","sana":"YYYY-MM-DD","vaqt":"19:00","turi":"video","platformalar":["instagram"],"izoh":"..."}]
\`\`\`
Faqat shu 3 tur (sahifa, yozuv — tabiiy tilda vazifa/xarajat/qayd, kontent rejasi). O'chirish va joylash yo'q. JSON to'g'ri bo'lsin.`;
  const buyruq = `Studiya OS chatidan: ${xabar}${faol ? `\n\nLoyiha: ${faol}` : ""}${kontekst ? `\n\nOldingi suhbat:\n${kontekst}` : ""}${yoriq}`;
  const r = await q(`insert into agent_vazifalar (loyiha, tur, buyruq, holat, brend_id) values ('studiya', 'tahlil', $1, 'navbatda', $2) returning id`, [buyruq.slice(0, 8000), brendId]);
  await claudeChaqir("chat", "tahlil");
  return r[0].id as number;
}
export async function agentHolati(ids: number[]) {
  if (!ids.length) return [];
  return q(`select id, tur, holat, model, joriy, reja, natija->>'matn' matn, natija->>'qisqa' qisqa, natija->'takliflar' takliflar, natija->'amallar' amallar,
    natija->>'media_url' media_url, natija->>'toliq_url' toliq_url, natija->>'caption' caption, natija->>'izoh' izoh, natija->'ssenariylar' ssenariylar, natija->'media_urls' media_urls, natija->>'xotira' xotira, natija->>'arxiv' arxiv, natija->>'format' nformat, natija->>'sarlavha' sarlavha, natija->>'muqova' muqova, kontent_id, brend_id, bosqich, rejim, zanjir, updated_at from agent_vazifalar where id = any($1::int[])`, [ids]);
}

// Navbatdagi vazifa holati matni: agentlar faqat chaqirilganda ishlaydi (soatlik jadval yo'q)
export function agentEta(tur?: string | null) {
  return kutishMatni(agentTuri(tur));
}

export async function javobBer(model: string, tarix: Array<{ rol: string; matn: string }>, xabar: string, fayllar: Fayl[], h: Hodisa, signal: AbortSignal, ktx: Ktx = BOSH_KTX) {
  if (model.startsWith("claude-") && model !== "claude-agent") return claude(model, tarix, xabar, fayllar, h, signal, ktx);
  return gemini(model, tarix, xabar, fayllar, h, signal, ktx);
}


// Agent natijasidagi amallar — faqat xavfsiz ro'yxat (yaratish), egasining chatdagi topshirig'i bo'yicha
import * as P from "./platforma";
import * as v2 from "./v2";
export async function agentAmallari(l: any[]): Promise<Array<{ asbob: string; natija: string; ok: boolean; havola?: string }>> {
  const out: Array<{ asbob: string; natija: string; ok: boolean; havola?: string }> = [];
  for (const a of (Array.isArray(l) ? l : []).slice(0, 10)) {
    try {
      if (a?.tur === "sahifa" && a.nom) {
        const r = await P.sahifaSaqla(null, { nom: String(a.nom).slice(0, 120), ikon: String(a.ikon || "📄").slice(0, 4), kontent: P.matndanDoc(String(a.matn || "")), manba: "claude" });
        out.push({ asbob: "sahifa_yarat", natija: String(a.nom).slice(0, 60), ok: true, havola: `#/sahifa/${r.id}` });
      } else if (a?.tur === "yozuv" && a.matn) {
        const r = await v2.tezQosh(String(a.matn).slice(0, 500), {}, "Claude");
        out.push({ asbob: "yozuv_qosh", natija: r.tahlil.nom, ok: true, havola: `#/e/${r.id}` });
      } else if (a?.tur === "kontent" && a.nom) {
        const r = await P.kontentSaqla(null, { nom: String(a.nom).slice(0, 200), sana: /^\d{4}-\d{2}-\d{2}$/.test(a.sana) ? a.sana : null, vaqt: /^\d{2}:\d{2}$/.test(a.vaqt) ? a.vaqt : null, turi: ["video", "karusel", "rasm", "story", "matn"].includes(a.turi) ? a.turi : "video", holat: "goya", platformalar: Array.isArray(a.platformalar) && a.platformalar.length ? a.platformalar.slice(0, 3) : ["instagram"], izoh: a.izoh ? String(a.izoh).slice(0, 2000) : null });
        out.push({ asbob: "kontent_qosh", natija: String(a.nom).slice(0, 60), ok: true, havola: `#/kontent/${r.id}` });
      }
    } catch (e) {
      out.push({ asbob: String(a?.tur || "amal"), natija: (e as Error).message, ok: false });
    }
  }
  return out;
}
