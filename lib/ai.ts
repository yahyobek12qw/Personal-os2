// Studiya OS chat agenti: Gemini (bepul) + asboblar (baza ustidagi amallar, internet research, Claude navbati).

import { aiLog } from "./ailog";
import { q } from "./db";
import * as v2 from "./v2";
import * as P from "./platforma";
import { kunQosh } from "./parse";
import { brendlar, loyihaStat } from "./zernio";
import * as Z from "./zanjir";
import * as X from "./xotira";
import * as R from "./reja";
import { claudeChaqir, kutishMatni } from "./chaqir";
import { VIDEO_TURLAR, TUR_MAP, turOl } from "./turlar";
import { USLUBLAR, USLUBLAR_2D, USLUB_MAP, uslubOl, uslubDvigatel, vizualOl, realmi, ikkiDQatori, type Vizual } from "./uslublar";
import { formatOl, FORMAT } from "./format";
import { vizualTugmalar, kontekstQator as uslubKontekst } from "./uslubKutubxona";

const TUR_IDLAR = VIDEO_TURLAR.map((t) => t.id).join(" | ");
const USLUB_IDLAR = USLUBLAR_2D.map((u) => `${u.id} (${u.nom})`).join(" | ");
// Loyiha sozlamasidagi vizual standart: «real» / «2d» — so'ralmaydi; «sora» yoki yo'q — null (egasidan so'raladi)
async function loyihaVizual(loyiha: unknown, ktx: any): Promise<Vizual | null> {
  const id = (await brendNomdan(loyiha as any)) ?? ktx?.brend ?? null;
  if (!id) return null;
  const b: any = (await brendlar().catch(() => [] as any[])).find((x: any) => x.id === id);
  return b?.vizual === "real" || b?.vizual === "2d" ? b.vizual : null;
}
// Vizual tanlanmagan bo'lsa — asbob ishlamaydi, egasiga ikki tugma qaytadi (chat boshida so'raladi)
const vizualSavol = (nima: string, qosh: Array<{ matn: string; buyruq: string }> = []) => ({ savol: `VIZUAL TANLANMAGAN — asbob ishlamadi. Egasidan bitta qisqa savol so'ra: «📷 Real media yoki 🎨 2D${qosh.length ? " yoki loyiha uslubi (" + qosh.map((x) => x.matn).join(", ") + ")" : ""}?» (tugmalar ko'rsatildi). Javobini kut, shu xabarda asbobni qayta chaqirma.`, takliflar: [
  { matn: "📷 Real media", buyruq: `📷 Real media bilan: ${nima}`.slice(0, 2000) },
  { matn: "🎨 2D", buyruq: `🎨 2D bilan: ${nima}`.slice(0, 2000) },
  ...qosh.slice(0, 2),
] });
const vizualSavolL = async (nima: string, loyiha: unknown, ktx: any) => vizualSavol(nima, await vizualTugmalar((await brendNomdan(String(loyiha || ""))) ?? ktx?.brend ?? null, nima));
const VIZUAL_PARAM = "real (📷 haqiqiy surat/video, loyiha brendbuki §4) yoki 2d (🎨 2D multfilm, stickman, Blender, motion — aralash yoki bitta uslub). Egasi shu suhbatda tanlagan/aytgan bo'lsa («real», «2D», «multfilm», «haqiqiy video», tugma «📷 Real media bilan: …» / «🎨 2D bilan: …»). Aytmagan bo'lsa BO'SH qoldir — asbob egasidan o'zi so'raydi";

// Loyiha (brend) nomidan ID: aniq yoki qisman mos kelsa; topilmasa — loyihasiz
async function brendNomdan(nom?: string): Promise<number | null> {
  const n = String(nom || "").trim().toLowerCase();
  if (!n) return null;
  const l = await brendlar();
  return (l.find((b) => b.nom.toLowerCase() === n) || l.find((b) => b.nom.toLowerCase().includes(n) || n.includes(b.nom.toLowerCase())))?.id ?? null;
}

// Chat tizim promptiga: egasining loyihalari (brendlar) va ularning tavsifi
export async function loyihalarMatni() {
  try {
    const l = await brendlar();
    if (!l.length) return "";
    return l.map((b) => `- ${b.nom}${b.tavsif ? ` — ${String(b.tavsif).slice(0, 300)}` : ""}${b.ulangan ? "" : " (Zernio ulanmagan)"}`).join("\n");
  } catch { return ""; }
}

export const KEY = () => process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_2 || "";
// Bir nechta bepul kalit: birinchisining limiti tugasa (429) — keyingisi
export const KEYS = () => [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2].filter(Boolean) as string[];
// Pullik kalit FAQAT ovoz (TTS) uchun (egasi qarori, 2026-11-24): bepul kalitlar oldin, pullik — ular 429 bo'lgandagina.
// Chat, STT, eshitish va boshqa ishlar bu kalitga hech qachon tegmaydi (KEYS() ichida yo'q).
export const TTS_KEYS = () => [...KEYS(), process.env.GEMINI_TTS_KEY].filter(Boolean) as string[];
const CHAT_MODELLAR = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.8-flash"];
const IZLASH_MODELLAR = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-3.5-flash-lite"];
const BAND = new Map<string, number>(); // 429 bo'lgan model → qachongacha chetlab o'tamiz

// Kalit×model 429 bo'lsa (daqiqalik bepul limit), shu juftlik 70 s davomida oxirga suriladi — har so'rov avval charchagan
// 1-kalitga urilib, behuda 429 yozmasin (2026-12-15: 14.12 da TTS 49 urinishdan 22 tasi 429, ko'pi 1-kalitda).
const KALIT_BAND = new Map<string, number>();
async function gemini(model: string, body: unknown, ms = 45000, joy = "ai", kalitlar: string[] = KEYS()) {
  let r!: Response; let d: any = {};
  const tartib = kalitlar.map((k, i) => ({ k, i, t: KALIT_BAND.get(`${i}|${model}`) ?? 0 })).sort((a, b) => (a.t > Date.now() ? 1 : 0) - (b.t > Date.now() ? 1 : 0) || a.i - b.i);
  for (let j = 0; j < tartib.length; j++) {
    const i = tartib[j].i;
    const t0 = Date.now();
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${kalitlar[i]}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(ms),
      });
    } catch (e) { await aiLog(i + 1, model, 0, Date.now() - t0, joy); throw e; }
    d = await r.json().catch(() => ({}));
    await aiLog(i + 1, model, r.status, Date.now() - t0, joy);
    if (r.status !== 429) break;
    KALIT_BAND.set(`${i}|${model}`, Date.now() + 70_000);
  }
  if (!r.ok) {
    const e: any = new Error(d?.error?.message || `Gemini ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return d;
}

export async function zanjir(modellar: string[], body: unknown, ms?: number, joy = "ai", kalitlar?: string[]) {
  let oxirgi: any = null;
  // Hamma model vaqtincha chetlatilgan bo'lsa ham qo'ng'iroqsiz yiqilmaymiz: chetlatilishi eng tez tugaydiganini baribir sinaymiz.
  const ochiq = modellar.filter((m) => (BAND.get(m) ?? 0) <= Date.now());
  const navbat = ochiq.length ? ochiq : [...modellar].sort((a, b) => (BAND.get(a) ?? 0) - (BAND.get(b) ?? 0)).slice(0, 1);
  for (const m of navbat) {
    try {
      return { model: m, d: await gemini(m, body, ms, joy, kalitlar ?? KEYS()) };
    } catch (e: any) {
      oxirgi = e;
      if (e.status === 429) BAND.set(m, Date.now() + 10 * 60 * 1000);
      else if (e.status === 503 || e.name === "TimeoutError") BAND.set(m, Date.now() + 60 * 1000);
      else if (e.status !== 404 && e.status !== 500) throw e;
    }
  }
  throw new Error(oxirgi?.status === 429 ? "AI kunlik bepul chegarasi tugadi — birozdan keyin urining" : `AI javob bermadi: ${oxirgi?.message ?? "noma'lum"}`);
}

// Strukturali javob (JSON) — laboratoriya va boshqa server ishlari uchun. Kuchliroq modellar oldinda.
export async function geminiJson(prompt: string, schema: unknown, ms = 60000, harorat = 0.8) {
  const { d, model } = await zanjir(["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash", ...CHAT_MODELLAR], {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: harorat, responseMimeType: "application/json", responseSchema: schema },
  }, ms, "lab");
  const t = (d.candidates?.[0]?.content?.parts ?? []).map((x: any) => x.text ?? "").join("");
  return { natija: JSON.parse(t), model };
}

// ---------------- Internet research ----------------
// 1) Gemini + Google Search (bepul chegarasi kichik). 2) Bo'lmasa: DuckDuckGo natijalari + sahifalar matni → Gemini xulosasi.
const SORAQ = `Javobni o'zbek tilida (lotin), qisqa va tuzilgan holda yoz: asosiy topilmalar punktlar bilan, raqamlar bo'lsa manbasi bilan. Taxminni fakt sifatida yozma.`;

type Natija = { nom: string; url: string; parcha: string };
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const toza = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const olib = async (url: string, init: RequestInit = {}) => {
  const r = await fetch(url, { ...init, headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.8,ru;q=0.6", ...(init.headers || {}) }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.text();
};
const yaxshiUrl = (u: string) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.pathname.length > 1 && !/duckduckgo\.com|bing\.com|mojeek\.com/.test(x.host); } catch { return false; } };

async function bing(soz: string): Promise<Natija[]> {
  const h = await olib(`https://www.bing.com/search?format=rss&q=${encodeURIComponent(soz)}&count=10`);
  const out: Natija[] = [];
  for (const it of h.split("<item>").slice(1)) {
    const g = (t: string) => toza(it.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] || "");
    const url = g("link");
    if (yaxshiUrl(url)) out.push({ nom: g("title"), url, parcha: g("description") });
  }
  return out;
}
async function ddgHtml(soz: string): Promise<Natija[]> {
  const h = await olib(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(soz)}&kl=wt-wt`);
  const out: Natija[] = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(h))) {
    let url = m[1]; const u = url.match(/uddg=([^&]+)/); if (u) url = decodeURIComponent(u[1]);
    if (yaxshiUrl(url)) out.push({ url, nom: toza(m[2]), parcha: toza(m[3]) });
  }
  return out;
}
async function ddgLite(soz: string): Promise<Natija[]> {
  const h = await olib("https://lite.duckduckgo.com/lite/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `q=${encodeURIComponent(soz)}&kl=wt-wt` });
  const out: Natija[] = [];
  const re = /<a[^>]+href="([^"]+)"[^>]*class=['"]result-link['"][^>]*>([\s\S]*?)<\/a>[\s\S]*?class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(h))) {
    let url = m[1]; const u = url.match(/uddg=([^&]+)/); if (u) url = decodeURIComponent(u[1]);
    if (yaxshiUrl(url)) out.push({ url, nom: toza(m[2]), parcha: toza(m[3]) });
  }
  return out;
}
async function mojeek(soz: string): Promise<Natija[]> {
  const h = await olib(`https://www.mojeek.com/search?q=${encodeURIComponent(soz)}`);
  const out: Natija[] = [];
  const re = /<h2[^>]*><a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a><\/h2>[\s\S]*?<p class="s">([\s\S]*?)<\/p>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(h))) if (yaxshiUrl(m[1])) out.push({ url: m[1], nom: toza(m[2]), parcha: toza(m[3]) });
  return out;
}
async function bingHtml(soz: string): Promise<Natija[]> {
  const h = await olib(`https://www.bing.com/search?q=${encodeURIComponent(soz)}&count=10&setlang=en`);
  const out: Natija[] = [];
  for (const b of h.split('<li class="b_algo"').slice(1)) {
    const a = b.match(/<h2[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/); if (!a) continue;
    const p = b.match(/<p[^>]*>([\s\S]*?)<\/p>/);
    let url = a[1].replace(/&amp;/g, "&");
    const u = url.match(/[?&]u=a1([^&]+)/); if (u) { try { url = Buffer.from(u[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(); } catch { /* */ } }
    if (yaxshiUrl(url)) out.push({ url, nom: toza(a[2]), parcha: toza(p?.[1] || "") });
  }
  return out;
}
async function yahoo(soz: string): Promise<Natija[]> {
  const h = await olib(`https://search.yahoo.com/search?p=${encodeURIComponent(soz)}&n=10`);
  const out: Natija[] = [];
  for (const b of h.split('class="dd algo').slice(1)) {
    const a = b.match(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/); if (!a) continue;
    let url = a[1].replace(/&amp;/g, "&"); const ru = url.match(/\/RU=([^/]+)\/R[KS]=/); if (ru) url = decodeURIComponent(ru[1]);
    const nom = toza((b.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || a[2]).replace(/^.*?›\s*/, "");
    const p = b.match(/class="compText[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    if (yaxshiUrl(url)) out.push({ url, nom, parcha: toza(p?.[1] || "") });
  }
  return out;
}
async function brave(soz: string): Promise<Natija[]> {
  const h = await olib(`https://search.brave.com/search?q=${encodeURIComponent(soz)}&source=web`);
  const out: Natija[] = [];
  const re = /<a href="(https?:\/\/[^"]+)"[^>]*class="[^"]*\bl1\b[^"]*"[^>]*>[\s\S]*?<div class="title[^"]*"[^>]*>([\s\S]*?)<\/div>[\s\S]*?<div class="(?:snippet-description|content)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(h))) if (yaxshiUrl(m[1])) out.push({ url: m[1], nom: toza(m[2]), parcha: toza(m[3]) });
  return out;
}
// Tavily — rasmiy qidiruv API (bepul: oyiga 1000 so'rov, TAVILY_API_KEY bo'lsa birinchi ishlatiladi)
async function tavily(soz: string): Promise<Natija[]> {
  const k = process.env.TAVILY_API_KEY; if (!k) throw new Error("kalit yo'q");
  const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${k}` }, body: JSON.stringify({ query: soz, max_results: 8, search_depth: "basic" }), signal: AbortSignal.timeout(15000) });
  const d: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(String(r.status));
  return (d.results ?? []).filter((x: any) => yaxshiUrl(x.url)).map((x: any) => ({ url: x.url, nom: String(x.title || ""), parcha: String(x.content || "").slice(0, 600) }));
}
async function wikipedia(soz: string): Promise<Natija[]> {
  const d: any = JSON.parse(await olib(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(soz)}&format=json&srlimit=3`));
  return (d.query?.search ?? []).map((x: any) => ({ url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(x.title).replace(/ /g, "_"))}`, nom: x.title, parcha: toza(x.snippet || "") }));
}
export const IZLOVCHILAR: Array<[string, (s: string) => Promise<Natija[]>]> = [["tavily", tavily], ["bing", bingHtml], ["wikipedia", wikipedia], ["yahoo", yahoo], ["brave", brave], ["bing-rss", bing], ["duckduckgo", ddgHtml], ["duckduckgo-lite", ddgLite], ["mojeek", mojeek]];

export async function izlash(soz: string) {
  const sinov: Record<string, string> = {};
  for (const [nom, f] of IZLOVCHILAR) {
    try {
      const r = (await f(soz)).filter((x, i, a) => a.findIndex((y) => y.url === x.url) === i);
      sinov[nom] = String(r.length);
      if (r.length >= 2) return { natijalar: r.slice(0, 8), usul: nom, sinov };
    } catch (e) { sinov[nom] = "xato " + (e as Error).message.slice(0, 40); }
  }
  return { natijalar: [] as Natija[], usul: "", sinov };
}

async function sahifaMatni(url: string) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 StudiyaOS research" }, signal: AbortSignal.timeout(8000), redirect: "follow" });
    if (!r.ok || !/text\/html|text\/plain/.test(r.headers.get("content-type") || "")) return "";
    const h = (await r.text()).slice(0, 400000);
    return h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, " ")
      .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().slice(0, 5000);
  } catch {
    return "";
  }
}

export async function research(savol: string) {
  try {
    const { d, model } = await zanjir(IZLASH_MODELLAR, { contents: [{ role: "user", parts: [{ text: `${savol}\n\n${SORAQ}` }] }], tools: [{ google_search: {} }] }, 90000, "research");
    const c = d.candidates?.[0] ?? {};
    const matn = (c.content?.parts ?? []).map((p: any) => p.text ?? "").join("").trim();
    const manbalar = ((c.groundingMetadata?.groundingChunks ?? []) as any[]).map((g) => g.web).filter(Boolean).map((w) => ({ nom: w.title, url: w.uri }));
    if (matn && manbalar.length) return { matn, manbalar: manbalar.slice(0, 10), model, usul: "google" };
  } catch {
    // pastdagi zaxira yo'lga o'tamiz
  }
  // Savolni qidiruv so'rovlariga aylantiramiz (inglizcha + asl tilda) — natijalar ancha sifatli bo'ladi
  let sozlar = [savol];
  try {
    const { d: qd } = await zanjir(CHAT_MODELLAR, {
      contents: [{ role: "user", parts: [{ text: `Bu savol bo'yicha internetda qidirish uchun 2 ta qisqa qidiruv so'rovi yoz: 1) ingliz tilida, 2) savol tilida. Faqat JSON massiv.\nSavol: ${savol}` }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: { type: "ARRAY", items: { type: "STRING" } } },
    }, 20000, "research");
    const l = JSON.parse((qd.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join(""));
    if (Array.isArray(l) && l.length) sozlar = l.slice(0, 2).map((x: any) => String(x).slice(0, 200));
  } catch { /* asl savol bilan qidiramiz */ }
  const izlar = await Promise.all(sozlar.map((x) => izlash(x)));
  const iz = izlar.find((x) => x.natijalar.length) ?? izlar[0];
  const natijalar: Natija[] = [];
  for (let i = 0; i < 8; i++) for (const x of izlar) { const n = x.natijalar[i]; if (n && !natijalar.some((y) => y.url === n.url) && natijalar.length < 8) natijalar.push(n); }
  if (!natijalar.length) throw new Error(`Internetdan natija topilmadi (${Object.entries(iz.sinov).map(([k, v]) => `${k}: ${v}`).join(", ")})`);
  const matnlar = await Promise.all(natijalar.slice(0, 4).map((n) => sahifaMatni(n.url)));
  const kontekst = natijalar.map((n, i) => `[${i + 1}] ${n.nom}\nURL: ${n.url}\nParcha: ${n.parcha}${matnlar[i] ? `\nMatn: ${matnlar[i]}` : ""}`).join("\n\n");
  const { d, model } = await zanjir(CHAT_MODELLAR, {
    contents: [{ role: "user", parts: [{ text: `Savol: ${savol}\n\nQuyidagi internet manbalaridan foydalan (faqat shulardagi ma'lumot; manbani [1], [2] kabi raqam bilan ko'rsat):\n\n${kontekst}\n\n${SORAQ}` }] }],
    generationConfig: { temperature: 0.3 },
  }, 60000, "research");
  const matn = (d.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join("").trim();
  return { matn, manbalar: natijalar.map((n) => ({ nom: n.nom, url: n.url })), model, usul: iz.usul };
}

// ---------------- Asboblar ----------------
const S = (description: string, properties: Record<string, any> = {}, required: string[] = []) => ({ description, parameters: { type: "OBJECT", properties, ...(required.length ? { required } : {}) } });
const STR = (d: string) => ({ type: "STRING", description: d });
const NUM = (d: string) => ({ type: "NUMBER", description: d });

export const ASBOBLAR: Record<string, { s: any; f: (a: any) => Promise<any> }> = {
  bugun_holati: {
    s: S("Bugungi reja, kechikkan ishlar, odatlar, pul eslatmalari va inbox soni"),
    f: async () => {
      const b = await v2.bugunKorinish();
      return { sana: b.sana, reja: b.reja.map((x: any) => ({ id: x.id, nom: x.nom, tur: x.tur, vaqt: x.vaqt, holat: x.holat })), kechikkan: b.kechikkan.map((x: any) => ({ id: x.id, nom: x.nom, sana: x.sana })), odatlar: b.odatlar.map((o) => ({ nom: o.nom, bajarildi: o.done, streak: o.streak })), pul: b.pul, inbox: b.inbox };
    },
  },
  yozuv_qosh: {
    s: S("Hayot bo'limiga yozuv qo'shadi. Matnni tabiiy tilda ber — sana, vaqt, summa, soha avtomatik ajratiladi. Misollar: 'ertaga 9:00 kafedra yig'ilishi', '-25k tushlik', '+3mln maosh', 'g: yangi g'oya', 'odat: Sport'.", { matn: STR("Yozuv matni") }, ["matn"]),
    f: async (a) => { const r = await v2.tezQosh(String(a.matn), {}, "Chat"); return { id: r.id, tur: r.tahlil.tur, nom: r.tahlil.nom, sana: r.tahlil.sana, vaqt: r.tahlil.vaqt, soha: r.tahlil.soha_id, summa: r.tahlil.summa }; },
  },
  yozuvlar: {
    s: S("Yozuvlarni qidiradi yoki ro'yxatini beradi (vazifa, qayd, g'oya, xarajat, loyiha...).", { soz: STR("Qidiruv so'zi (ixtiyoriy)"), tur: STR("vazifa|voqea|qayd|goya|havola|xarajat|daromad|loyiha|kurs|kitob|qarz|maqsad"), ochiq: { type: "BOOLEAN", description: "Faqat bajarilmaganlar" }, sana_dan: STR("YYYY-MM-DD"), sana_gacha: STR("YYYY-MM-DD") }),
    f: async (a) => {
      const w: string[] = ["e.holat <> 'bekor'"]; const p: unknown[] = [];
      if (a.soz) { p.push(`%${a.soz}%`); w.push(`(e.nom ilike $${p.length} or e.matn ilike $${p.length})`); }
      if (a.tur) { p.push(a.tur); w.push(`e.tur = $${p.length}`); }
      if (a.ochiq) w.push(`e.holat in ('ochiq','jarayonda')`);
      if (a.sana_dan) { p.push(a.sana_dan); w.push(`e.sana >= $${p.length}`); }
      if (a.sana_gacha) { p.push(a.sana_gacha); w.push(`e.sana <= $${p.length}`); }
      return q(`select e.id, e.tur, e.nom, e.holat, e.soha_id, to_char(e.sana,'YYYY-MM-DD') sana, to_char(e.vaqt,'HH24:MI') vaqt, e.summa::float summa from elementlar e where ${w.join(" and ")} order by e.sana nulls last, e.created_at desc limit 30`, p);
    },
  },
  yozuv_yangila: {
    s: S("Yozuvni o'zgartiradi: bajarildi qilish, sanani ko'chirish, nomini o'zgartirish.", { id: STR("Yozuv ID"), holat: STR("ochiq|bajarildi|bekor"), sana: STR("YYYY-MM-DD"), vaqt: STR("HH:MM"), nom: STR("Yangi nom") }, ["id"]),
    f: async (a) => { const x: any = {}; for (const k of ["holat", "sana", "vaqt", "nom"]) if (a[k]) x[k] = a[k]; return v2.saqla(P.uuid(a.id), x); },
  },
  moliya: {
    s: S("Shu oyning moliyasi: daromad, xarajat, kategoriyalar, byudjet, qarzlar, jamg'arma"),
    f: async () => { const m: any = await v2.moliya(v2.hozirToshkent().sana); return { oy: m.oy, daromad: m.daromad, xarajat: m.xarajat, kategoriyalar: m.kategoriyalar, byudjet: m.byudjet, qarzlar: m.qarzlar.map((x: any) => ({ nom: x.nom, summa: x.summa, holat: x.holat })), jamgarma: m.maqsadlar.map((x: any) => ({ nom: x.nom, maqsad: x.summa, yigilgan: x.meta?.yigilgan })) }; },
  },
  kalendar: {
    s: S("Sanalar oralig'idagi hamma narsa: hayot yozuvlari, kontent rejasi, Zernio postlari", { bosh: STR("YYYY-MM-DD"), oxir: STR("YYYY-MM-DD") }, ["bosh", "oxir"]),
    f: async (a) => { const k = await P.kalendar(a.bosh, a.oxir); return { hayot: k.hayot, kontent: k.kontent, postlar: k.postlar.map((p: any) => ({ sana: p.sana, holat: p.holat, matn: p.matn.slice(0, 80), platformalar: p.platformalar })) }; },
  },
  sahifa_yarat: {
    s: S("Yangi sahifa (Notion kabi hujjat) yaratadi. Matn markdown: # sarlavha, - ro'yxat, - [ ] vazifa, > iqtibos.", { nom: STR("Sahifa nomi"), matn: STR("Markdown mazmun"), ikon: STR("Bitta emoji"), ota_id: STR("Ota sahifa ID (ixtiyoriy)") }, ["nom", "matn"]),
    f: async (a) => { const r = await P.sahifaSaqla(null, { nom: a.nom, ikon: a.ikon || "📄", ota_id: a.ota_id || null, kontent: P.matndanDoc(a.matn), manba: "chat" }); return { id: r.id, havola: `#/sahifa/${r.id}` }; },
  },
  sahifa_qidir: {
    s: S("Sahifalarni nomi yoki matni bo'yicha qidiradi", { soz: STR("So'z") }, ["soz"]),
    f: async (a) => q(`select id, nom, left(matn, 200) parcha from sahifalar where not arxiv and (nom ilike $1 or matn ilike $1) order by updated_at desc limit 10`, [`%${a.soz}%`]),
  },
  sahifa_oqi: {
    s: S("Sahifaning to'liq matnini o'qiydi", { id: STR("Sahifa ID") }, ["id"]),
    f: async (a) => { const r = (await q(`select nom, left(matn, 12000) matn from sahifalar where id = $1`, [P.uuid(a.id)]))[0]; return r ?? { xato: "topilmadi" }; },
  },
  sahifaga_qosh: {
    s: S("Mavjud sahifa oxiriga markdown matn qo'shadi", { id: STR("Sahifa ID"), matn: STR("Markdown") }, ["id", "matn"]),
    f: async (a) => {
      const s = (await q(`select kontent from sahifalar where id = $1`, [P.uuid(a.id)]))[0];
      if (!s) return { xato: "topilmadi" };
      const doc = s.kontent?.content ? s.kontent : { type: "doc", content: [] };
      doc.content.push(...P.matndanDoc(a.matn).content);
      await P.sahifaSaqla(a.id, { kontent: doc });
      return { ok: true };
    },
  },
  kontent_rejasi: {
    s: S("Kontent rejasi (kalendardagi postlar/videolar) ro'yxati"),
    f: async () => (await P.kontentRoyxat()).items.map((x: any) => ({ id: x.id, nom: x.nom, turi: x.turi, video_turi: x.video_turi || null, format: x.format || null, holat: x.holat, sana: x.sana, vaqt: x.vaqt, platformalar: x.platformalar, loyiha: x.brend_nom, studiya: x.loyiha_nom })),
  },
  kontent_qosh: {
    s: S("Kontent rejasiga yangi chiqish qo'shadi (joylamaydi — faqat reja).", { nom: STR("Nomi"), sana: STR("YYYY-MM-DD"), vaqt: STR("HH:MM"), turi: STR("video|karusel|rasm|matn|story"), holat: STR("goya|ssenariy|ishlab_chiqarish|tayyor|rejalashtirildi"), platformalar: { type: "ARRAY", items: { type: "STRING" }, description: "instagram, youtube, telegram" }, studio_loyiha_id: NUM("Studiya loyihasi ID"), loyiha: STR("Loyiha (brend) nomi, masalan: Multik, product CRM, EduFlow"), izoh: STR("Izoh"), video_turi: STR(`Video turi (video bo'lsa): ${TUR_IDLAR}`), uslub: STR(`Vizual uslub (egasi aytsa): ${USLUB_IDLAR}`), format: STR("shorts yoki uzun (video bo'lsa)") }, ["nom"]),
    f: async (a) => { const t = turOl(a.video_turi); const f = formatOl(a.format) ?? (t && !(t.shorts && t.uzun) ? (t.shorts ? "shorts" : "uzun") : null); return P.kontentSaqla(null, { brend_id: await brendNomdan(a.loyiha), nom: a.nom, sana: a.sana || null, vaqt: a.vaqt || null, turi: a.turi || "video", holat: a.holat || "goya", platformalar: a.platformalar?.length ? a.platformalar : f ? FORMAT[f].platformalar : ["instagram"], studio_loyiha_id: a.studio_loyiha_id || null, izoh: a.izoh || null, video_turi: t?.id ?? null, uslub: uslubOl(a.uslub)?.id ?? null, format: f }); },
  },
  kontent_yangila: {
    s: S("Kontent rejasidagi chiqishni o'zgartiradi (sana, holat, nom)", { id: STR("ID"), sana: STR("YYYY-MM-DD"), vaqt: STR("HH:MM"), holat: STR("goya|ssenariy|ishlab_chiqarish|tayyor|rejalashtirildi|chiqdi|bekor"), nom: STR("Nomi"), sahifa_id: STR("Ssenariy sahifasi ID (bog'lash uchun)"), izoh: STR("Izoh") }, ["id"]),
    f: async (a) => { const x: any = {}; for (const k of ["sana", "vaqt", "holat", "nom", "sahifa_id", "izoh"]) if (a[k]) x[k] = a[k]; return P.kontentSaqla(a.id, x); },
  },
  loyiha_statistikasi: {
    s: S("Bitta loyihaning ijtimoiy tarmoq statistikasi (Zernio): ko'rishlar, layk, izoh, obunachilar, eng yaxshi postlar, oldingi davr bilan solishtirish. Loyihalarni aralashtirma — har biri alohida so'raladi.", { loyiha: STR("Loyiha nomi (LOYIHALAR ro'yxatidan)"), kun: NUM("Necha kunlik (7, 28 yoki 90; standart 28)") }, ["loyiha"]),
    f: async (a) => {
      const id = await brendNomdan(a.loyiha);
      if (!id) return { xato: `«${a.loyiha}» loyihasi topilmadi` };
      const d = await loyihaStat(id, Math.min(90, Math.max(7, Number(a.kun) || 28)));
      return { davr: d.davr, jami: d.jami, oldingi_davr: d.oldingi, obunachilar: d.obunachi, eng_yaxshi_postlar: d.eng_yaxshi, akkauntlar: d.akkauntlar.map((x: any) => `${x.platforma}: ${x.nom}`) };
    },
  },
  studiya_holati: {
    s: S("Studiya loyihalari (videolar) va ularning bosqichlari holati"),
    f: async () => (await P.studiya()).loyihalar.map((l: any) => ({ id: l.id, nom: l.nom, foiz: l.foiz, tekshiruvda: l.tekshiruvda, bosqichlar: l.tugunlar.map((t: any) => `${t.nom}: ${t.holat}`).join("; ") })),
  },
  internet_research: {
    s: S("Internetdan izlab, manbalar bilan javob beradi: trendlar, raqobatchilar, yangiliklar, faktlar.", { savol: STR("Aniq savol") }, ["savol"]),
    f: async (a) => research(String(a.savol)),
  },
  claude_agentga_topshir: {
    s: S("Og'ir tahlil, chuqur research yoki uzun yozuv ishini obunadagi Claude agentiga topshiradi. Natija shu chatga keladi. Faqat egasi aniq so'raganda yoki ish senga og'irlik qilsa.", { buyruq: STR("Vazifa matni — to'liq, kontekst bilan"), loyiha: STR("Loyiha nomi (ish aniq bir loyihaga tegishli bo'lsa)") }, ["buyruq"]),
    f: async (a) => {
      const bid = await brendNomdan(a.loyiha);
      const l = bid ? (await brendlar()).find((b) => b.id === bid) : null;
      const r = await q(`insert into agent_vazifalar (loyiha, tur, buyruq, holat, brend_id) values ('studiya', 'tahlil', $1, 'navbatda', $2) returning id`, [`Studiya OS chatidan: ${String(a.buyruq).slice(0, 4000)}${l ? `\n\nLoyiha: ${l.nom}${l.tavsif ? ` — ${l.tavsif}` : ""}` : ""}`, bid]);
      await claudeChaqir("tahlil", "tahlil");
      return { agent_id: r[0].id, holat: "navbatda", ...kutishMatni("matn") };
    },
  },
  ssenariy_buyurtma: {
    s: S("Video uchun ssenariy variantlarini Claude Opus agentiga buyuradi (kamida 2 ta, trend va bozor izohi bilan; loyiha xotirasi va postlar natijasiga tayanadi). Video, ssenariy, kalendardagi rejani tayyorlash so'ralganda — FAQAT shu asbob (o'zing ssenariy yozma).", {
      loyiha: STR("Loyiha nomi (faol loyiha bo'lsa — o'sha)"), mavzu: STR("Mavzu yoki reja nomi (bo'lmasa bo'sh — Opus o'zi taklif qiladi)"), kontent_id: STR("Xabardagi «Kontent ID» (kalendar rejasi)"),
      izoh: STR("Egasining istaklari va so'zlari (to'liq)"), soni: NUM("Variantlar soni: 2 yoki 3 (standart 2)"),
      format: STR("shorts (9:16, ≤60 s, YouTube Shorts + Instagram) yoki uzun (16:9, 5–8 daq, faqat YouTube). Egasi aytgan yoki kalendar bandidan aniq bo'lsa"),
      tur: STR(`Video turi — faqat egasi aytgan bo'lsa («faktlar video», «detektiv», «top-5», «bolalar multfilmi»…): ${TUR_IDLAR}. Aytilmagan bo'lsa bo'sh — Opus har variantga boshqa tur tanlaydi`),
      vizual: STR(VIZUAL_PARAM),
      uslub: STR(`Faqat vizual=2d da: 2D uslub — faqat egasi BITTA uslubni aniq aytgan bo'lsa («faqat Blender'da», «butunlay komiks»…): ${USLUB_IDLAR}. Aytilmasa bo'sh — standart ARALASH: Opus har sahnaga mos uslub tanlaydi (video ichida 3–5 uslub)`),
    }),
    f: async (a) => {
      const k = a._ktx || {};
      if (!vizualOl(a.vizual) && !uslubOl(a.uslub) && String(a.uslub || "").toLowerCase() !== "aralash") { const lv = await loyihaVizual(a.loyiha || k.brend, k); if (lv) a.vizual = lv; }
      if (!vizualOl(a.vizual) && !uslubOl(a.uslub) && String(a.uslub || "").toLowerCase() !== "aralash") return vizualSavolL(`ssenariy variantlari — ${[a.loyiha && `loyiha: ${a.loyiha}`, a.mavzu && `mavzu: ${a.mavzu}`, a.tur && `tur: ${a.tur}`, a.format && `format: ${a.format}`, a.kontent_id && `Kontent ID: ${a.kontent_id}`, a.izoh && `istak: ${a.izoh}`].filter(Boolean).join("; ") || "keyingi video"}`, a.loyiha || k.brend, k);
      return Z.ssenariyBuyurtma({ loyiha: a.loyiha || k.brend, mavzu: a.mavzu, kontent_id: a.kontent_id, izoh: a.izoh, soni: a.soni, rejim: k.rejim, suhbat: k.suhbat, format: a.format, tur: a.tur, uslub: a.uslub, vizual: a.vizual });
    },
  },
  ssenariy_tanla: {
    s: S("Egasi Opus bergan ssenariy variantlaridan birini tanladi (va/yoki fikr aytdi). Nazorat rejimida kadr namunasi, avtonom rejimda video boshlanadi. Hech biri yoqmasa — raqamsiz, izoh bilan: yangi variantlar so'raladi.", {
      agent_id: NUM("Variantlar kelgan vazifa raqami (#N)"), raqam: NUM("Tanlangan variant raqami (1, 2, 3)"), izoh: STR("Egasining fikri — so'zlari bilan"), format: STR("shorts yoki uzun — egasi aytgan bo'lsa"),
    }, ["agent_id"]),
    f: async (a) => Z.ssenariyTanla({ agent_id: Number(a.agent_id), raqam: a.raqam ? Number(a.raqam) : null, izoh: a.izoh, suhbat: a._ktx?.suhbat, format: a.format }),
  },
  kadr_tasdiq: {
    s: S("Kadr namunasi bo'yicha egasining qarori: ma'qul bo'lsa video boshlanadi; o'zgartirish so'rasa (qayta=true, izoh bilan) yangi kadrlar chiziladi.", { agent_id: NUM("Kadr vazifasi raqami"), izoh: STR("Egasining fikri"), qayta: { type: "BOOLEAN", description: "Kadrlarni qayta chizish kerakmi" } }, ["agent_id"]),
    f: async (a) => Z.kadrTasdiq({ agent_id: Number(a.agent_id), izoh: a.izoh, qayta: Boolean(a.qayta), suhbat: a._ktx?.suhbat }),
  },
  xotiraga_yoz: {
    s: S("Loyiha xotirasiga yozadi: egasining qoidasi (til, ovoz, uslub, auditoriya), fikri yoki saboq. Keyingi ssenariy va videolarda hisobga olinadi.", { loyiha: STR("Loyiha nomi"), tur: STR("qoida | fikr | saboq"), matn: STR("Yoziladigan fakt — egasining so'zlariga yaqin") }, ["matn"]),
    f: async (a) => { const id = (await brendNomdan(a.loyiha)) ?? a._ktx?.brend; if (!id) return { xato: "Qaysi loyiha?" }; await X.yoz(id, ["qoida", "fikr", "saboq"].includes(String(a.tur)) ? String(a.tur) : "qoida", String(a.matn), "chat"); return { ok: true }; },
  },
  video_joyla: {
    s: S("Tayyor agent videosini HOZIR loyihaning akkauntlariga chiqaradi (Zernio): uzun format — faqat YouTube, Shorts — YouTube + Instagram; YouTube sarlavhasi va muqova bilan; Zernio'dagi eski qoralama o'chiriladi. FAQAT egasi shu xabarda aniq «joyla / chiqar / tasdiqlayman, joylansin» desa. Hech qachon claude_agentga_topshir bilan joylatma.", { agent_id: NUM("Video vazifasi raqami (#N)") }, ["agent_id"]),
    f: async (a) => {
      const m = String(a._ktx?.oxirgi || "");
      if (!/joyla|chiqar|publish|post qil|e'lon qil|tasdiqlay/i.test(m)) return { xato: "Joylash uchun egasining aniq buyrug'i kerak (masalan «#N ni joyla»)" };
      // Takror to'sig'i: egasi «baribir joyla» desa — chetlanadi
      return Z.tezJoyla({ agent_id: Number(a.agent_id), majburiy: /baribir|takror bo.lsa ham|majburiy/i.test(m) });
    },
  },
  formatga_otkaz: {
    s: S("Tayyor videoni boshqa formatga o'tkazadi: «uzun» (YouTube 16:9) yoki «shorts» (9:16). Ovoz va ssenariy qayta ishlatiladi, kadr tasdig'i so'ralmaydi. «#N ni YouTube uzun formatga o'tkaz», «16:9 versiyasini yasa» desa.", { agent_id: NUM("Tayyor video vazifasi raqami (#N)"), format: STR("uzun yoki shorts"), izoh: STR("Egasining qo'shimcha istagi"), kengaytir: { type: "boolean", description: "Uzun formatga yetkazish uchun ssenariyni kengaytirish (yangi ovoz kerak bo'ladi) — faqat egasi so'rasa" } as any }, ["agent_id", "format"]),
    f: async (a) => Z.formatgaOtkaz({ agent_id: Number(a.agent_id), format: a.format, izoh: a.izoh, suhbat: a._ktx?.suhbat, kengaytir: a.kengaytir === true }),
  },
  reja_tuz: {
    s: S("Loyiha uchun haftalik / oylik / yillik reja tuzishni Claude Opus'ga topshiradi: o'lchanadigan maqsadlar (ko'rish, post, video), kalendar bandlari (aniq mavzu va sana), strategiya. Egasi tasdiqlasa bandlar kalendarga tushadi. Har loyiha alohida.", { loyiha: STR("Loyiha nomi"), davr: STR("hafta | oy | yil"), bosh: STR("Boshlanish sanasi YYYY-MM-DD (bo'sh — bugundan)"), izoh: STR("Egasining talabi: maqsad, chastota, mavzular") }, ["davr"]),
    f: async (a) => { const id = (await brendNomdan(a.loyiha)) ?? a._ktx?.brend; if (!id) return { xato: "Qaysi loyiha uchun reja?" }; return R.rejaBuyurtma({ loyiha: id, davr: a.davr, bosh: a.bosh || null, izoh: a.izoh, suhbat: a._ktx?.suhbat }); },
  },
  reja_holati: {
    s: S("Loyihaning faol va qoralama rejalari: maqsadlar bo'yicha bajarilish foizi, vaqt, kalendar bandlari holati. «Reja qanday ketyapti?» savoliga.", { loyiha: STR("Loyiha nomi") }),
    f: async (a) => {
      const id = (await brendNomdan(a.loyiha)) ?? a._ktx?.brend; if (!id) return { xato: "Qaysi loyiha?" };
      const l = (await R.rejalar(id)).items;
      return { rejalar: l.map((r: any) => ({ id: r.id, havola: `#/loyiha/${id}`, davr: r.davr, nom: r.nom, bosh: r.bosh, oxir: r.oxir, holat: r.holat, vaqt_foiz: r.vaqt_foiz, bajarildi_foiz: r.umumiy_foiz, holati: r.holati, maqsadlar: (r.maqsadlar || []).map((m: any) => `${m.nom}: ${m.hozir ?? "?"}/${m.maqsad}${m.birlik || ""}`), kalendar: r.bandlar_jami != null ? `${r.bandlar_chiqdi}/${r.bandlar_jami} chiqdi` : `${r.bandlar_soni} band (tasdiqlanmagan)` })) };
    },
  },
  reja_tasdiq: {
    s: S("Qoralama rejani tasdiqlaydi: bandlar kalendarga tushadi. Faqat egasi aniq «tasdiqlayman / kalendarga qo'y» desa.", { reja_id: NUM("Reja raqami") }, ["reja_id"]),
    f: async (a) => R.rejaTasdiq(Number(a.reja_id)),
  },
  loyiha_sozlama: {
    s: S("Loyiha sozlamasini egasining so'zi bilan o'zgartiradi: vizual standart (har safar so'ra / doim real / doim 2D), ovoz (TTS ovozi, tezlik, ohang — to'liq yangi tavsif), 2D uslublari, video turlari, rejim, joylash kuni va vaqti. Faqat egasi aniq so'raganda. Faqat o'zgaradigan maydonlarni ber.", {
      loyiha: STR("Loyiha nomi (loyiha bo'limi chatida — shu loyiha)"),
      vizual: STR("sora (har video boshida so'raladi) | real (doim real media) | 2d (doim 2D)"),
      ovoz: STR("Ovozning TO'LIQ yangi tavsifi (eski tavsif + egasining o'zgarishi): masalan «Navoiy TTS, erkak hikoyachi; tezlik 1.1; ohang xotirjam»"),
      uslublar: { type: "ARRAY", description: `2D uslublarining TO'LIQ yangi ro'yxati (faqat shular yoqiladi; hammasini yoqish — bo'sh ro'yxat): ${USLUBLAR_2D.map((u) => u.id).join(", ")}`, items: { type: "STRING" } },
      turlar: { type: "ARRAY", description: `Video turlarining TO'LIQ yangi ro'yxati (hammasi — bo'sh ro'yxat): ${VIDEO_TURLAR.map((t) => t.id).join(", ")}`, items: { type: "STRING" } },
      rejim: STR("nazorat (ssenariy → kadr namunasi → video) | avtonom (tanlovdan keyin video o'zi)"),
      kun: NUM("Joylash kuni: 1 Dushanba … 7 Yakshanba"),
      vaqt: STR("Joylash vaqti HH:MM (Toshkent)"),
    }),
    f: async (a) => {
      const id = (await brendNomdan(a.loyiha)) ?? a._ktx?.brend; if (!id) return { xato: "Qaysi loyiha?" };
      const eski: any = (await X.profilOl(id)).sozlama || {};
      const KUN = ["", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
      const VZ: Record<string, string> = { sora: "har safar so'raladi", real: "doim 📷 real media", "2d": "doim 🎨 2D" };
      const x: any = {};
      const v = String(a.vizual || "").toLowerCase();
      if (v) x.vizual = /sora|so'ra|har/.test(v) ? "sora" : vizualOl(v) ?? null;
      if (a.ovoz) x.ovoz = String(a.ovoz);
      if (Array.isArray(a.uslublar)) x.uslublar = a.uslublar.map((u: unknown) => uslubOl(u)?.id).filter((u: any) => u && u !== "real");
      if (Array.isArray(a.turlar)) x.turlar = a.turlar.map((t: unknown) => turOl(t)?.id).filter(Boolean);
      if (a.rejim === "nazorat" || a.rejim === "avtonom" || a.rejim === "toliq") x.rejim = a.rejim;
      const eskiRejim = x.rejim === "toliq" ? ((await X.profilOl(id)).sozlama || {}).rejim : null;
      if (a.kun) x.kun = Number(a.kun);
      if (a.vaqt) x.vaqt = String(a.vaqt);
      if (!Object.values(x).some((y) => y != null)) return { xato: "Nimani o'zgartirish kerakligi aniq emas" };
      await X.sozlamaYoz(id, x);
      // To'liq avtonomga o'tildi — darhol boshlang'ich audit va haftalik reja (menejer)
      if (x.rejim === "toliq" && eskiRejim !== "toliq") { const { boshlash } = await import("./menejer"); await boshlash(id).catch((e) => console.error("boshlash", e)); }
      const yangi: any = (await X.profilOl(id)).sozlama || {};
      const ro = (l: any, map: any) => (Array.isArray(l) && l.length ? l.map((i: string) => map[i]?.nom ?? i).join(", ") : "hammasi");
      const oz: Array<{ nom: string; eski: string; yangi: string }> = [];
      const qosh = (nom: string, e: string, y: string) => { if (e !== y) oz.push({ nom, eski: e, yangi: y }); };
      if ("vizual" in x) qosh("Vizual", VZ[eski.vizual || "sora"], VZ[yangi.vizual || "sora"]);
      if ("ovoz" in x) qosh("Ovoz", String(eski.ovoz || "—"), String(yangi.ovoz || "—"));
      if ("uslublar" in x) qosh("2D uslublar", ro(eski.uslublar, USLUB_MAP), ro(yangi.uslublar, USLUB_MAP));
      if ("turlar" in x) qosh("Video turlari", ro(eski.turlar, TUR_MAP), ro(yangi.turlar, TUR_MAP));
      if ("rejim" in x) qosh("Rejim", eski.rejim || "nazorat", yangi.rejim || "nazorat");
      if ("kun" in x || "vaqt" in x) qosh("Joylash", `${KUN[eski.kun] || "?"} ${eski.vaqt || ""}`.trim(), `${KUN[yangi.kun] || "?"} ${yangi.vaqt || ""}`.trim());
      if (oz.length) await X.yoz(id, "qoida", `Sozlama o'zgardi (chat): ${oz.map((o) => `${o.nom}: ${o.eski} → ${o.yangi}`).join("; ")}`, "chat").catch(() => {});
      return { ok: true, brend_id: id, ozgarish: oz, izoh: oz.length ? "Egasiga o'zgarishlarni «eski → yangi» ko'rinishida qisqa ayt." : "Hech narsa o'zgarmadi (qiymatlar avvalgidek)." };
    },
  },
  loyiha_tahlili: {
    s: S("Loyihani Claude Opus bilan chuqur tahlil qiladi: postlar natijasi, auditoriya, ishlagan/ishlamagan, trendlar — loyiha profili va xotirasini yangilaydi.", { loyiha: STR("Loyiha nomi") }),
    f: async (a) => { const id = (await brendNomdan(a.loyiha)) ?? a._ktx?.brend; if (!id) return { xato: "Qaysi loyiha?" }; return Z.loyihaTahlili(id, a._ktx?.suhbat); },
  },
  video_buyurtma: {
    s: S("Ssenariy bo'yicha tayyor video (MP4) yasashni Claude Video ishchisiga topshiradi: ovoz (Navoiy TTS), animatsiya (2D multfilm yoki stickman), musiqa, subtitr, sifat tekshiruvi. Natija — video shu chatga keladi. FAQAT egasi aniq «video yasa / videoga aylantir» desa. Ssenariy bo'lmasa — avval yoz va egasidan tasdiq ol.", {
      ssenariy: STR("To'liq ssenariy matni (hikoyachi va replikalar satrlari bilan) yoki ssenariy saqlangan sahifa ID"),
      nom: STR("Video nomi (qisqa)"),
      loyiha: STR("Loyiha (brend) nomi — tizim promptidagi LOYIHALAR ro'yxatidan. Egasi aytmagan va kontekstdan aniq bo'lmasa — avval so'ra"),
      vizual: STR(VIZUAL_PARAM),
      dvigatel: STR("Faqat vizual=2d da: 2d (kundalik skit, 20–40 s) | stickman (ijtimoiy/raqamli hikoya, uzunroq) | blender (3D) | avto"),
      format: STR("shorts yoki uzun — egasi aytgan yoki ssenariy uzunligidan aniq bo'lsa"),
      tur: STR(`Video turi (aniq bo'lsa): ${TUR_IDLAR}`),
      uslub: STR(`Faqat vizual=2d da — 2D uslub (aniq bo'lsa): ${USLUB_IDLAR}`),
      uzunlik: NUM("Taxminiy uzunlik, soniya"),
      izoh: STR("Egasining qo'shimcha talablari"),
      oldingi_id: NUM("Qayta yasash bo'lsa — oldingi video vazifasining ID raqami"),
      kontent_id: STR("Kalendardagi kontent rejasi ID (xabarda «Kontent ID» bo'lsa) — tayyor video shu rejaga biriktiriladi"),
    }, ["ssenariy"]),
    f: async (a) => {
      let ssenariy = String(a.ssenariy || "").trim();
      const sid = ssenariy.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0];
      if (sid && ssenariy.length < 80) {
        const s = (await q(`select nom, left(matn, 12000) matn from sahifalar where id = $1`, [sid]))[0];
        if (!s) return { xato: "Ssenariy sahifasi topilmadi" };
        ssenariy = `# ${s.nom}\n${s.matn}`;
      }
      if (ssenariy.length < 40) return { xato: "Ssenariy juda qisqa — avval to'liq ssenariy yozing" };
      const l = await brendlar().catch(() => [] as any[]);
      const brendId = (await brendNomdan(a.loyiha)) ?? a._ktx?.brend ?? null;
      if (!brendId && l.length > 1) return { xato: `Loyiha tanlanmagan. Egasidan so'ra: qaysi loyiha uchun — ${l.map((b) => b.nom).join(", ")}?` };
      const brend = l.find((b) => b.id === (brendId ?? l[0]?.id));
      // Vizual: egasi tanlagani → aniq 2D uslub/dvigatel → qayta yasashda oldingi videoniki → so'raladi
      const old = a.oldingi_id ? (await q(`select zanjir, natija->>'format' nformat from agent_vazifalar where id = $1`, [Number(a.oldingi_id)]))[0] : null;
      const uA = uslubOl(a.uslub);
      const vz: Vizual | null = vizualOl(a.vizual) ?? (uA ? (uA.id === "real" ? "real" : "2d") : null) ?? (["2d", "stickman", "blender"].includes(String(a.dvigatel)) ? "2d" : null) ?? (old ? (realmi(old.zanjir?.ssenariy ?? old.zanjir) ? "real" : "2d") : null) ?? (await loyihaVizual(a.loyiha, a._ktx));
      if (!vz) return vizualSavolL(`video yasa — ${a.nom ? `«${a.nom}»` : "shu ssenariy"}${a.loyiha ? `, loyiha: ${a.loyiha}` : ""}${a.format ? `, format: ${a.format}` : ""} (ssenariy yuqorida, egasi tasdiqlagan)`, a.loyiha, a._ktx);
      const real = vz === "real";
      const dv = real ? "real" : ["2d", "stickman", "blender"].includes(String(a.dvigatel)) ? String(a.dvigatel) : "avto";
      const rejim = await Z.rejimOl(brend?.id ?? null, a._ktx?.rejim);
      const kid0 = /^[0-9a-f-]{36}$/i.test(String(a.kontent_id || "")) ? String(a.kontent_id) : null;
      // Yangi video (qayta yasash emas): nazorat rejimida avval kadr namunasi
      const t0 = turOl(a.tur);
      const u0 = real ? USLUB_MAP.real : uA && uA.id !== "real" ? uA : null;
      const f0 = formatOl(a.format) ?? (Number(a.uzunlik) > 75 ? "uzun" : null) ?? (t0 && !t0.shorts ? "uzun" : null);
      if (!a.oldingi_id && brend) return Z.ssenariydanDavom({ brend: brend.id, s: { nom: String(a.nom || "Video").slice(0, 100), matn: ssenariy, dvigatel: dv, vizual: vz, uzunlik: a.uzunlik, format: f0 ?? (u0 && !u0.formatlar.includes("shorts") ? "uzun" : "shorts"), tur: t0?.id ?? null, uslub: u0?.id ?? null }, izoh: a.izoh, kontent: kid0, rejim, suhbat: a._ktx?.suhbat });
      // Qayta yasash: oldingi videoning formati va turi saqlanadi (egasi boshqasini aytmagan bo'lsa)
      const ofmt = f0 ?? formatOl(old?.zanjir?.format) ?? formatOl(old?.nformat) ?? "shorts";
      const otur = t0 ?? turOl(old?.zanjir?.tur);
      const oldU = uslubOl(old?.zanjir?.uslub ?? old?.zanjir?.ssenariy?.uslub);
      const ousl = real ? USLUB_MAP.real : u0 ?? (oldU && oldU.id !== "real" ? oldU : null);
      const buyruq = [
        `Studiya OS chatidan VIDEO: ${String(a.nom || "Skit").slice(0, 100)}`,
        `${real ? uslubDvigatel(USLUB_MAP.real, null, ofmt) : `${ikkiDQatori}\nDvigatel: ${dv}`}${a.uzunlik ? ` · uzunlik ~${Number(a.uzunlik)} s` : ""}`,
        `FORMAT: ${FORMAT[ofmt].nom} — ${FORMAT[ofmt].olcham}. Joylash: ${FORMAT[ofmt].joy}.${otur ? ` Video turi: ${otur.emoji} ${otur.nom}.` : ""}${ousl ? ` Vizual uslub: ${ousl.emoji} ${ousl.nom} (${ousl.id}) — ${real ? "loyiha brendbuki §4" : "oldingi videodagidek, bilim/uslublar.md"}.` : ""}`,
        brend ? `Loyiha: ${brend.nom}${brend.tavsif ? ` — ${String(brend.tavsif).slice(0, 400)}` : ""}. Caption oxiriga murojaat havolalarini YOZMA — joylashda loyihaniki qo'shiladi. Boshqa loyiha mahsulotini aralashtirma.` : "",
        a.oldingi_id ? `Qayta yasash: oldingi video #${Number(a.oldingi_id)} — egasining izohi bo'yicha tuzat, qolganini saqla.` : "",
        a.izoh ? `Egasining talabi: ${String(a.izoh).slice(0, 1500)}` : "",
        brend ? await uslubKontekst(brend.id) : "",
        "",
        "SSENARIY (egasi tasdiqlagan):",
        ssenariy.slice(0, 12000),
      ].filter(Boolean).join("\n");
      const bid = brend?.id ?? null;
      const kid = /^[0-9a-f-]{36}$/i.test(String(a.kontent_id || "")) ? String(a.kontent_id) : null;
      await X.jadval();
      await q(`alter table agent_vazifalar add column if not exists zanjir jsonb`).catch(() => {});
      const r = await q(`insert into agent_vazifalar (loyiha, tur, buyruq, holat, taxmin_daq, brend_id, kontent_id, rejim, bosqich, suhbat_id, ota_id, zanjir) values ('studiya', 'video', $1, 'navbatda', 45, $2, $3, $4, 'video', $5, $6, $7) returning id`, [buyruq, bid, kid, rejim, a._ktx?.suhbat ?? null, a.oldingi_id ? Number(a.oldingi_id) : null, JSON.stringify({ format: ofmt, vizual: vz, tur: otur?.id ?? null, uslub: ousl?.id ?? null, ssenariy: { ...(old?.zanjir?.ssenariy || {}), vizual: vz, format: ofmt, tur: otur?.id ?? null, uslub: ousl?.id ?? null } })]);
      if (kid) await q(`update kontent_reja set holat = 'ishlab_chiqarish', brend_id = coalesce(brend_id, $2), updated_at = now() where id = $1 and holat in ('goya','ssenariy')`, [kid, bid]).catch(() => {});
      await claudeChaqir("video", "video");
      return { agent_id: r[0].id, holat: "navbatda", brend_id: bid, loyiha: brend?.nom ?? null, ...kutishMatni("video") };
    },
  },
  keyingi_qadamlar: {
    s: S("Javob ostida egasiga 1–3 ta keyingi qadam tugmasini ko'rsatadi. Bosilganda tugmaning buyrug'i chatga yuboriladi. Trend/g'oya, ssenariy va video bosqichlaridan keyin ishlat.", {
      tugmalar: { type: "ARRAY", description: "1–3 ta tugma", items: { type: "OBJECT", properties: { matn: STR("Tugma yozuvi, ≤30 belgi"), buyruq: STR("Bosilganda chatga yuboriladigan to'liq matn") }, required: ["matn", "buyruq"] } },
    }, ["tugmalar"]),
    f: async (a) => ({ ok: true, takliflar: (Array.isArray(a.tugmalar) ? a.tugmalar : []).filter((t: any) => t?.matn && t?.buyruq).slice(0, 3).map((t: any) => ({ matn: String(t.matn).slice(0, 40), buyruq: String(t.buyruq).slice(0, 2000) })) }),
  },
  joylash_oynasi: {
    s: S("Egasi «joyla / postla / akkauntga chiqar» desa — ilovada joylash oynasini ochadi (oxirgi tayyor video, loyiha va akkaunt tanlash, matn, vaqt). O'zing hech narsani joylamaysan: post faqat egasi oynada «Ha» bosganda chiqadi.", {
      loyiha: STR("Loyiha (brend) nomi, egasi aytgan bo'lsa"),
      matn: STR("Post matni (caption) taklifi"),
    }),
    f: async (a) => ({ ok: true, joylash: { brend_id: await brendNomdan(a.loyiha), matn: a.matn ? String(a.matn).slice(0, 2200) : "" } }),
  },
};

export const tizim = (qoshimcha = "", loyihalar = "", faol = "", rejim = "nazorat") => {
  const { sana, vaqt } = v2.hozirToshkent();
  return `Sen — Studiya OS ichidagi yordamchi agent. Egasi: Yahyobek (o'qituvchi, dasturchi, kontent studiya egasi, Toshkent vaqti).
Bugun: ${sana}, soat ${vaqt} (Asia/Tashkent). Ertaga: ${kunQosh(sana, 1)}.
Platforma bo'limlari: Bugun, Kalendar, Sahifalar (Notion kabi), Studiya (videolar), Montaj, Tahlil, Moliya, Hayot (sohalar: ish, oqish, loy, pul, sog, oila, riv, qiz), Fayllar.
Qoidalar:
- Doim o'zbek tilida (lotin), qisqa va tuzilgan javob ber. Ortiqcha kirish so'zlarsiz.
- Egasi biror narsa qo'sh/yoz/rejala desa — asbob bilan bajar, keyin nima qilinganini bir qatorda ayt.
- Ma'lumot so'ralsa — avval asbob bilan bazadan ol, taxmin qilma. Topilmasa — ochiq ayt.
- Internet kerak bo'lsa (trend, yangilik, raqobat) — internet_research. Manbalarni ko'rsat.
- Uzun hujjat, ssenariy, reja so'ralsa — sahifa_yarat bilan sahifa qilib saqla va havolasini ber.
- Hech narsani ijtimoiy tarmoqqa joylama va pul sarflama. Joylash so'ralsa — joylash_oynasi (egasi oynada o'zi tasdiqlaydi).

LOYIHALAR (egasi bir nechta loyiha va akkauntda ishlaydi — ularni ARALASHTIRMA):
${loyihalar || "- (loyihalar hali qo'shilmagan — «Tizim holati → Loyihalar»)"}
- Har ssenariy, video va post bitta loyihaga tegishli. Qaysi loyiha ekani gapdan yoki suhbatdan aniq bo'lmasa — bitta qisqa savol ber: «Qaysi loyiha uchun: …?» (ro'yxatdagi nomlar bilan).
- Bir loyihaning mahsuloti, havolasi yoki uslubi boshqasiga qo'shilmaydi (masalan, multfilmga product CRM reklamasi yo'q).${faol ? `\n- FAOL LOYIHA (egasi chatda tanlagan) — qayta so'rama, asboblarga shu loyiha nomini ber. Uning xotirasi va holati:\n${faol}` : ""}
- REJIM: ${rejim === "toliq" ? "TO'LIQ AVTONOM — menejer reja va ssenariyni o'zi buyuradi, avtopilot tavsiya variantni tanlaydi, video tayyor bo'lgach o'zi joylaydi; egasi Telegram'da xabar oladi. Egasi chatda video so'rasa ham shu zanjir" : rejim === "avtonom" ? "AVTONOM — egasi faqat ssenariyni tanlaydi va oxirida joylashni tasdiqlaydi; kadr namunasi bosqichi yo'q" : "NAZORAT — ssenariy → egasi tanlaydi va fikr aytadi → 1–2 kadr namunasi → egasi tasdiqlaydi → video → joylashni egasi tasdiqlaydi"}.

MODELLAR (egasi qarori): sen (Gemini) — oddiy suhbat, savol-javob, reja, yozuvlar. SSENARIY, VIDEO G'OYASI VA VIDEO BILAN BOG'LIQ MUHIM ISHNI O'ZING YOZMA — faqat Claude Opus agenti bajaradi (asboblar orqali).

KONTENT ZANJIRI:
1. Video, ssenariy, «keyingi kontent», kalendardagi rejani «tayyorlash» (xabarda «Kontent ID: …») so'ralsa → ssenariy_buyurtma (loyiha, mavzu, kontent_id, egasining izohi). Opus loyiha xotirasi, postlar natijasi va hozirgi trendlarni tekshirib KAMIDA 2 ta variant beradi (maqsadi, trend va bozor izohi bilan). Javobing bir qator: «Opus N ta variant tayyorlayapti — 3–10 daqiqa». Ssenariyni o'zing yozma.
1a. VIDEO TURI — katalogda ${VIDEO_TURLAR.length} ta tur bor (${VIDEO_TURLAR.map((t) => `${t.id} — ${t.nom}`).join("; ")}). Egasi turni aytsa («faktlar video», «detektiv», «top-5», «bolalar uchun», «sahna ortidan») — ssenariy_buyurtma(tur=…) bilan. Aytmasa — tur bermay buyur: Opus har variantga boshqa tur tanlaydi (loyihada yoqilganlardan). Tur faqat bitta formatda bo'lsa (texno_tarix, tushuntirish — faqat uzun; skit, faktlar va boshqa 2D turlar — faqat Shorts) formatni so'rama. Egasi «qanday turlar bor?» desa — shu ro'yxatni qisqa ko'rsat.
1b. VIZUAL — IKKI YO'L, HAR YANGI VIDEO/SSENARIY BOSHIDA TANLANADI (egasi qarori, 2026-11-22): «📷 Real media» (haqiqiy surat/video, har loyiha o'z uslubida — brendbuk §4) yoki «🎨 2D» (2D multfilm, stickman, Blender, motion: ${USLUBLAR_2D.length} ta uslub — ${USLUBLAR_2D.map((u) => `${u.id} — ${u.nom}`).join("; ")}; standart ARALASH — videoda 3–5 uslub, egasi bitta uslub desa — uslub=…). Egasi xabarida aytmagan bo'lsa (yoki tugma «📷 Real media bilan: …» / «🎨 2D bilan: …» bosilmagan bo'lsa) — ssenariy_buyurtma/video_buyurtma ni vizual'siz chaqir: asbob o'zi ikki tugma qaytaradi, sen bitta qisqa savol yoz («Real media yoki 2D?») va javobni kut. Tanlangach — vizual=real yoki vizual=2d bilan chaqir; shu suhbatdagi keyingi bosqichlar (tanlov, kadr, video) tanlovni o'zi saqlaydi — qayta so'rama. Qayta yasash (oldingi_id) — oldingi videoning vizuali.
1b. FORMAT — har video uchun aniq bo'lsin: «shorts» (9:16, ≤60 s → YouTube Shorts + Instagram Reels) yoki «uzun» (16:9, 5–8 daq → faqat YouTube). Egasi aytgan bo'lsa yoki kalendar bandi nomida («5-7 min», «uzun», «Shorts») aniq bo'lsa — format bilan buyur. Aniq bo'lmasa — ssenariy_buyurtmadan OLDIN bitta qisqa savol ber: «Shorts (9:16, 1 daqiqagacha) yoki uzun YouTube video (16:9, 5–8 daqiqa)?».
2. Variantlar chiqqach egasi tanlaydi va fikr aytadi («1-ni olaman, lekin…», «ikkalasi ham yoqmadi, …») → ssenariy_tanla (agent_id — variantlar kelgan vazifa raqami, raqam, izoh = egasining so'zlari). Hech biri yoqmasa raqamsiz, izoh bilan — yangi variantlar so'raladi.
3. Nazorat rejimida kadr namunasi keladi → egasi «ma'qul» desa kadr_tasdiq(agent_id); o'zgartirish so'rasa kadr_tasdiq(agent_id, izoh, qayta=true). Egasi tasdiqlamaguncha video boshlanmaydi.
4. Tayyor videoni o'zgartirish → video_buyurtma: oldingi_id + izoh. Kichik tuzatish (kesish, matn, musiqa) — Montaj bo'limini taklif qil. Egasi o'zi to'liq ssenariy yozib bersa — video_buyurtma (ssenariy matni bilan; nazorat rejimida avval kadr namunasi qilinadi).
5. «Joyla» → joylash_oynasi (video tegishli loyiha va matn taklifi bilan).
6. Loyiha holati, «nima ishlayapti», statistika → loyiha_statistikasi; chuqur tahlil (profil, saboqlar) → loyiha_tahlili (Opus).
6a. JOYLASH: egasi tayyor video haqida «joyla», «YouTube'ga chiqar», «tasdiqlayman — joylansin» desa → video_joyla (server darhol chiqaradi, agent kerak emas). Joylashni hech qachon claude_agentga_topshir'ga berma. Egasi aytmagan bo'lsa — o'zing joylama, «Joylash» tugmasini taklif qil.
6b. REJALAR: «1 haftalik / oylik / yillik reja tuz» → reja_tuz (Opus maqsad va bandlar beradi, egasi tasdiqlasa kalendarga tushadi); «reja qanday ketyapti» → reja_holati; «tasdiqlayman» (reja haqida) → reja_tasdiq. Har loyihaning rejasi alohida. Avtonom menejer har kuni ertalab yoqilgan loyihalarni tekshiradi (loyiha sahifasida yoqiladi).
7. Egasi loyiha haqida qoida yoki fikr aytsa («multik ingliz tilida bo'lsin», «bu ovoz yoqmadi») → xotiraga_yoz — shu loyiha xotirasiga.
8. Boshqa og'ir tahlil yoki chuqur research → claude_agentga_topshir.
- O'chirish so'ralsa — bajarmasdan oldin bir marta tasdiqlat.
- Havolalarni [nom](#/sahifa/ID) ko'rinishida yoz — ilova ularni ochadi. Yozuv uchun [nom](#/e/ID), kontent uchun [nom](#/kontent/ID).${qoshimcha ? `\n\nEgasining doimiy ko'rsatmalari:\n${qoshimcha}` : ""}`;
};

export type Amal = { asbob: string; natija: string; ok: boolean; agent_id?: number; brend_id?: number | null; takliflar?: Array<{ matn: string; buyruq: string }>; joylash?: { brend_id: number | null; matn: string } };

export async function suhbat(tarix: Array<{ rol: string; matn: string }>, xabar: string) {
  if (!KEY()) throw new Error("Gemini kaliti sozlanmagan");
  const contents: any[] = tarix.slice(-16).filter((m) => m.matn).map((m) => ({ role: m.rol === "user" ? "user" : "model", parts: [{ text: m.matn }] }));
  contents.push({ role: "user", parts: [{ text: xabar }] });
  const tools = [{ functionDeclarations: Object.entries(ASBOBLAR).map(([name, a]) => ({ name, ...a.s })) }];
  const amallar: Amal[] = [];
  let model = "";
  for (let qadam = 0; qadam < 6; qadam++) {
    const r = await zanjir(CHAT_MODELLAR, { systemInstruction: { parts: [{ text: tizim() }] }, contents, tools, generationConfig: { temperature: 0.4 } });
    model = r.model;
    const c = r.d.candidates?.[0]?.content;
    if (!c?.parts?.length) return { javob: "Javob bo'sh qaytdi. Savolni boshqacha yozib ko'ring.", amallar, model };
    contents.push(c);
    const chaqiruvlar = c.parts.filter((p: any) => p.functionCall);
    if (!chaqiruvlar.length) {
      return { javob: c.parts.map((p: any) => p.text ?? "").join("").trim(), amallar, model };
    }
    const javoblar: any[] = [];
    for (const p of chaqiruvlar) {
      const { name, args, id } = p.functionCall;
      const a = ASBOBLAR[name];
      let natija: any;
      try {
        natija = a ? await a.f(args ?? {}) : { xato: "Bunday asbob yo'q" };
        amallar.push({ asbob: name, natija: qisqaNatija(name, natija), ok: !natija?.xato });
      } catch (e) {
        natija = { xato: (e as Error).message };
        amallar.push({ asbob: name, natija: (e as Error).message, ok: false });
      }
      javoblar.push({ functionResponse: { name, ...(id ? { id } : {}), response: { natija } } });
    }
    contents.push({ role: "user", parts: javoblar });
  }
  return { javob: "Ish ko'p qadamga cho'zildi — natijalarni yuqorida ko'rasiz.", amallar, model };
}

export function qisqaNatija(asbob: string, n: any): string {
  if (n?.xato) return String(n.xato);
  if (asbob === "yozuv_qosh") return `${n.nom}${n.sana ? " · " + n.sana : ""}`;
  if (asbob === "sahifa_yarat") return `Sahifa yaratildi`;
  if (asbob === "internet_research") return `${n.manbalar?.length ?? 0} ta manba`;
  if (asbob === "video_buyurtma" || asbob === "claude_agentga_topshir") return `#${n.agent_id} navbatda`;
  if (asbob === "keyingi_qadamlar") return `${n.takliflar?.length ?? 0} ta tugma`;
  if (asbob === "loyiha_sozlama") return n.ozgarish?.length ? "✅ " + n.ozgarish.map((o: any) => `${o.nom}: ${o.eski} → ${o.yangi}`).join(" · ") : "O'zgarish yo'q";
  if (n?.savol) return "Real yoki 2D — tanlov kutilmoqda";
  if (asbob === "joylash_oynasi") return "Oyna ochiladi";
  if (asbob === "video_joyla") return n.xato ? String(n.xato) : n.allaqachon ? "Allaqachon joylangan" : `Joylandi: ${(n.akkauntlar || []).join(", ")}`;
  if (asbob === "reja_tasdiq") return n.xato ? String(n.xato) : `Kalendarga ${n.kalendarga} ta band`;
  if (asbob === "reja_holati") return `${(n.rejalar || []).length} ta reja`;
  if (asbob === "ssenariy_buyurtma" || asbob === "ssenariy_tanla" || asbob === "kadr_tasdiq" || asbob === "loyiha_tahlili" || asbob === "reja_tuz" || asbob === "formatga_otkaz") return n.agent_id ? `#${n.agent_id} · ${({ ssenariy: "ssenariy variantlari", kadr: "kadr namunasi", video: "video", tahlil: "tahlil", reja: "reja", reja_tahlil: "reja tahlili" } as any)[n.bosqich] || ""} — Opus` : "";
  if (asbob === "xotiraga_yoz") return "Xotiraga yozildi";
  if (asbob === "loyiha_statistikasi") return `${n.jami?.views ?? 0} ko'rish · ${n.obunachilar?.current ?? 0} obunachi`;
  if (Array.isArray(n)) return `${n.length} ta natija`;
  return "Bajarildi";
}

// Suhbat nomi: birinchi xabardan
export const suhbatNomi = (m: string) => m.replace(/\s+/g, " ").trim().slice(0, 60) || "Yangi suhbat";

// ---------------- Avto subtitr (ovoz → vaqtli iboralar) ----------------
export async function subtitr(audioB64: string) {
  if (!audioB64) throw new Error("Ovoz yo'q");
  if (audioB64.length > 4.6e6) throw new Error("Ovoz juda uzun");
  const { d } = await zanjir(["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash", "gemini-3.1-flash-lite"], {
    contents: [{ role: "user", parts: [
      { inline_data: { mime_type: "audio/wav", data: audioB64 } },
      { text: "Bu audiodagi nutqni so'zma-so'z yozib ber va qisqa subtitr bo'laklariga ajrat. Har bo'lak 2–6 so'z, ekranda 0.7–3 soniya turadi. Har bo'lakning boshlanish (b) va tugash (o) vaqtini soniyalarda, audio boshidan, iloji boricha aniq ber. Matnni aslida qaysi tilda aytilgan bo'lsa shu tilda yoz; o'zbekcha bo'lsa lotin yozuvida (o‘, g‘ bilan). Nutq bo'lmasa bo'sh ro'yxat qaytar. Faqat JSON." },
    ] }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: { type: "ARRAY", items: { type: "OBJECT", properties: { b: { type: "NUMBER" }, o: { type: "NUMBER" }, m: { type: "STRING" } }, required: ["b", "o", "m"] } },
    },
  }, 90000, "subtitr");
  const t = (d.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join("");
  let l: any[] = [];
  try { l = JSON.parse(t); } catch { throw new Error("Subtitr javobi tushunarsiz"); }
  const segmentlar = l
    .filter((s) => s && typeof s.m === "string" && s.m.trim() && Number.isFinite(Number(s.b)) && Number.isFinite(Number(s.o)))
    .map((s) => ({ b: Math.max(0, Number(s.b)), o: Math.max(Number(s.b) + 0.3, Number(s.o)), m: String(s.m).trim().slice(0, 120) }))
    .sort((x, y) => x.b - y.b);
  for (let i = 0; i < segmentlar.length - 1; i++) if (segmentlar[i].o > segmentlar[i + 1].b) segmentlar[i].o = segmentlar[i + 1].b;
  return { segmentlar };
}

// ---------------- AI ovoz (TTS) — montaj uchun ----------------
export const OVOZLAR: Record<string, string> = { Kore: "Ayol · xotirjam", Aoede: "Ayol · yengil", Leda: "Ayol · yosh", Puck: "Erkak · quvnoq", Charon: "Erkak · jiddiy", Fenrir: "Erkak · jo‘shqin", Orus: "Erkak · ishonchli" };
const TTS_MODELLAR = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"];

function wavQil(pcm: Buffer, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export async function ovozYasa(matn: string, ovoz = "Kore", uslub = "") {
  const t = matn.trim().slice(0, 1500);
  if (t.length < 2) throw new Error("Matn yozing");
  const v = OVOZLAR[ovoz] ? ovoz : "Kore";
  const { d, model } = await zanjir(TTS_MODELLAR, {
    contents: [{ parts: [{ text: uslub ? `${uslub.slice(0, 200)}: ${t}` : t }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: v } } } },
  }, 90000, "tts", TTS_KEYS());
  const p = (d.candidates?.[0]?.content?.parts ?? []).find((x: any) => x.inlineData?.data);
  if (!p) throw new Error("Ovoz yaratilmadi");
  const mime = String(p.inlineData.mimeType || "");
  let buf = Buffer.from(p.inlineData.data, "base64");
  if (!/wav/i.test(mime)) buf = wavQil(buf, Number(mime.match(/rate=(\d+)/)?.[1]) || 24000);
  return { audio: buf.toString("base64"), mime: "audio/wav", model, ovoz: v, soniya: Math.round(((buf.length - 44) / 48000) * 10) / 10 };
}

// Gemini 3.8 TTS — tabiiy, his-tuyg'uli ovoz (o'zbek: «Northern Uzbek»). Uslub speech_metadata.style da,
// lahzali teglar matn ichida: <laugh>, <sigh>, <gasp>, <short pause>, <whispers>. 30 ta studiya ovozi.
export const OVOZLAR_38 = ["Zephyr", "Puck", "Charon", "Kore", "Fenrir", "Leda", "Orus", "Aoede", "Callirrhoe", "Autonoe", "Enceladus", "Iapetus", "Umbriel", "Algieba", "Despina", "Erinome", "Algenib", "Rasalgethi", "Laomedeia", "Achernar", "Alnilam", "Schedar", "Gacrux", "Pulcherrima", "Achird", "Zubenelgenubi", "Vindemiatrix", "Sadachbia", "Sadaltager", "Sulafat"];
export async function ovozGemini(matn: string, ovoz = "Kore", uslub = "", model = "gemini-3.8-flash-tts") {
  const t = matn.trim().slice(0, 2500);
  if (t.length < 2) throw new Error("Matn yozing");
  const v = OVOZLAR_38.includes(ovoz) ? ovoz : "Kore";
  const TTS_38 = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];
  const m = TTS_38.includes(model) ? model : "gemini-3.8-flash-tts";
  // Tanlangan model band yoki ishlamasa, ikkinchi 3.8 TTS modeli zaxira bo'ladi (ovozlar va uslub bir xil).
  const { d, model: md } = await zanjir([m, ...TTS_38.filter((x) => x !== m)], {
    contents: [{ role: "user", parts: [{ text: t, ...(uslub ? { speech_metadata: { style: uslub.slice(0, 600) } } : {}) }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { voice: v } } },
  }, 120000, "tts", TTS_KEYS());
  const p = (d.candidates?.[0]?.content?.parts ?? []).find((x: any) => x.inlineData?.data);
  if (!p) throw new Error("Ovoz yaratilmadi");
  const mime = String(p.inlineData.mimeType || "");
  let buf = Buffer.from(p.inlineData.data, "base64");
  if (!/wav/i.test(mime) && buf.subarray(0, 4).toString() !== "RIFF") buf = wavQil(buf, Number(mime.match(/rate=(\d+)/)?.[1]) || 24000);
  return { audio: buf.toString("base64"), mime: "audio/wav", model: md, ovoz: v, soniya: Math.round(((buf.length - 44) / 48000) * 10) / 10 };
}

// ---------------- Limit tekshiruvi (Tizim holati) ----------------
export const TEKSHIR_MODELLAR = [
  { id: "gemini-3.5-flash-lite", nom: "Flash-Lite (chat)" },
  { id: "gemini-3.5-flash", nom: "Flash (chat, research)" },
  { id: "gemini-3.8-flash", nom: "3.8 Flash" },
  { id: "gemini-3.1-pro-preview", nom: "Pro" },
  { id: "gemini-3.8-flash-tts", nom: "TTS (AI ovoz)" },
  { id: "google-search", nom: "Google qidiruv" },
];

export async function aiTekshir() {
  const kalitlar = KEYS();
  const natija: any[] = [];
  await Promise.all(kalitlar.flatMap((k, i) => TEKSHIR_MODELLAR.map(async (m) => {
    const model = m.id === "google-search" ? "gemini-3.5-flash" : m.id;
    const body: any = m.id === "gemini-3.8-flash-tts"
      ? { contents: [{ parts: [{ text: "Ha" }] }], generationConfig: { responseModalities: ["AUDIO"] } }
      : { contents: [{ parts: [{ text: "1+1=? Faqat raqam." }] }], ...(m.id === "google-search" ? { tools: [{ google_search: {} }] } : {}) };
    const t0 = Date.now();
    let holat = 0, xato = "";
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${k}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
      holat = r.status;
      if (!r.ok) xato = String(((await r.json().catch(() => ({}))) as any)?.error?.message || "").slice(0, 160);
    } catch (e) { xato = (e as Error).name === "TimeoutError" ? "20 s ichida javob yo'q" : (e as Error).message; }
    const ms = Date.now() - t0;
    await aiLog(i + 1, m.id, holat, ms, "tekshiruv");
    natija.push({ kalit: i + 1, model: m.id, holat, ms, xato });
  })));
  return natija;
}
