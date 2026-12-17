// Chat API: suhbatlar, xabarlar, model tanlash, oqim (SSE) bilan javob, Claude agent navbati.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { q } from "../lib/db";
import { kim, agentmi } from "../lib/sessiya";
import { suhbatNomi } from "../lib/ai";
import { uuid } from "../lib/platforma";
import { claudeChaqir } from "../lib/chaqir";
import { arxivgaMedia } from "../lib/arxiv";
import { doimiyProksi } from "../lib/media";
import * as zernio from "../lib/zernio";
import * as X from "../lib/xotira";
import * as Z from "../lib/zanjir";
import * as R from "../lib/reja";
import { rejimOl } from "../lib/zanjir";
import type { Ktx } from "../lib/oqim";
import { turOl } from "../lib/turlar";
import { uslubOl, uslublarOl, aralashmi, mavzuOl } from "../lib/uslublar";
import { fonda } from "../lib/avtopilot";

// Chatning faol loyihasi va rejimi: tizim promptiga loyiha konteksti (qisqa, 10 daqiqa kesh) beriladi
const ktxKesh = new Map<number, { t: number; matn: string }>();
// qatiy=true — chat loyiha bo'limi ichida ochilgan: faqat shu loyiha (boshqa loyihaga o'tmaydi)
async function faolLoyiha(id: string | null, loyihaId: unknown, rejim?: unknown, qatiy = false): Promise<Ktx> {
  await X.jadval();
  let brend = loyihaId === null || loyihaId === undefined || loyihaId === "" ? null : Number(loyihaId) || null;
  if (id && loyihaId !== undefined) await q(`update chat_suhbat set brend_id = $2 where id = $1`, [id, brend]);
  else if (id) brend = (await q(`select brend_id from chat_suhbat where id = $1`, [id]))[0]?.brend_id ?? null;
  const rj = await rejimOl(brend, rejim);
  if (!brend) return { brend: null, matn: "", rejim: rj, suhbat: id };
  let k = ktxKesh.get(brend);
  if (!k || Date.now() - k.t > 600000) { k = { t: Date.now(), matn: await X.kontekst(brend, { qisqa: true }).catch(() => "") }; ktxKesh.set(brend, k); }
  const bq = qatiy ? (await zernio.brendlar()).find((x) => x.id === brend) : null;
  const sinov = bq?.toifasiz ? `SINOV MAYDONI (toifasiz bo'lim): bu yerda yangi vizual va ovoz uslublari, SFX va musiqa sinaladi. Video/kadr/ovoz namunalari yasaladi, lekin HECH QAYERGA JOYLANMAYDI. Har sinov natijasida nima sinalganini (TTS modeli, ovoz, hissiyot, tezlik, ishlov, SFX, musiqa darajasi) aniq yoz — egasi solishtiradi. Egasi «buni X loyihaga o'tkaz» desa — loyiha_sozlama bilan o'sha loyihaning ovoz/vizual sozlamasini yangila va xotiraga yoz.\n` : "";
  const qm = qatiy ? sinov + `LOYIHA BO'LIMI CHATI: bu suhbat FAQAT «${bq?.nom ?? "shu loyiha"}» loyihasi ichida. Loyiha nomini so'rama, asboblarga doim shu loyihani ber; boshqa loyiha haqida so'ralsa — umumiy Chat'ga yo'naltir. Sozlama o'zgartirish so'ralsa (vizual standart, ovoz, 2D uslublar, video turlari, rejim, joylash kuni/vaqti) — loyiha_sozlama asbobi.\n` : "";
  return { brend, matn: qm + k.matn, rejim: rj, suhbat: id };
}

// Tayyor videoni Telegram arxiviga ham saqlaydi (Zernio'dagi havola vaqtinchalik) — doimiy havola qaytaradi
async function videoArxiv(url: string, nom: string, host: string, brend: number | null = null): Promise<string | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!r.ok) return null;
    const b = await r.blob();
    if (b.size > 48 * 1024 * 1024) return null;
    const a = await arxivgaMedia(b, `${nom.replace(/[^\w\-]+/g, "_").slice(0, 40) || "video"}.mp4`, "video", `🎬 ${nom}`, brend);
    return a?.f ? `https://${host}${doimiyProksi(a.f)}` : null;
  } catch (e) { console.error("videoArxiv", e); return null; }
}
import { javobBer, modellar, agentgaYubor, agentHolati, agentEta, agentAmallari, anthropicSaqla, anthropicOchir, korsatmaSaqla, korsatmaOl, type Fayl } from "../lib/oqim";

const MAKS_FAYL = 3 * 1024 * 1024;

function fayllarOl(b: any): Fayl[] {
  const l: Fayl[] = (Array.isArray(b.fayllar) ? b.fayllar : []).slice(0, 4).map((f: any) => ({ nom: String(f.nom || "fayl").slice(0, 80), mime: String(f.mime || ""), b64: String(f.b64 || "") }));
  let jami = 0;
  for (const f of l) {
    if (!/^(image\/(png|jpe?g|webp|gif)|application\/pdf)$/.test(f.mime)) throw new Error(`«${f.nom}» turi qo'llanmaydi (rasm yoki PDF)`);
    jami += (f.b64.length * 3) / 4;
  }
  if (jami > MAKS_FAYL) throw new Error("Fayllar jami 3 MB dan oshmasin");
  return l;
}

async function oqim(res: VercelResponse, id: string, model: string, tarix: any[], matn: string, fayllar: Fayl[], ktx?: Ktx) {
  if (ktx) ktx = { ...ktx, oxirgi: matn }; // asboblar egasining shu xabarini tekshira olsin (masalan joylash buyrug'i)
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  const yoz = (e: Record<string, unknown>) => res.write(`data: ${JSON.stringify(e)}\n\n`);
  yoz({ t: "boshlandi", id });
  const ac = new AbortController();
  let r: { javob: string; amallar: any[]; model: string };
  try {
    r = await javobBer(model, tarix, matn, fayllar, yoz, ac.signal, ktx ? { ...ktx, suhbat: id } : undefined);
  } catch (e) {
    r = { javob: `⚠️ ${(e as Error).message}`, amallar: [], model };
  }
  const meta: Record<string, unknown> = { model: r.model };
  const ag = [...r.amallar].reverse().find((a: any) => a.agent_id);
  if (ag) { const vd = ag.bosqich === "video" || ag.asbob === "video_buyurtma"; Object.assign(meta, { agent_id: ag.agent_id, eta: agentEta(vd ? "video" : "tahlil"), ...(ag.brend_id ? { brend_id: ag.brend_id } : {}), agent_tur: vd ? "video" : "tahlil", ...(ag.bosqich ? { bosqich: ag.bosqich } : {}), ...(ag.rejim ? { rejim: ag.rejim } : {}) }); }
  const tk = r.amallar.flatMap((a: any) => a.takliflar || []);
  if (tk.length) meta.takliflar = tk.slice(0, 3);
  const jy = r.amallar.find((a: any) => a.joylash);
  if (jy) meta.joylash = jy.joylash;
  const x = (await q(`insert into chat_xabar (suhbat_id, rol, matn, amallar, meta) values ($1, 'model', $2, $3, $4) returning id, rol, matn, amallar, meta, created_at`, [id, r.javob || "…", JSON.stringify(r.amallar.map(({ takliflar, joylash, ...a }: any) => a)), JSON.stringify(meta)]))[0];
  await q(`update chat_suhbat set updated_at = now() where id = $1`, [id]);
  yoz({ t: "tugadi", xabar: x });
  res.end();
}

const tarixOl = async (id: string, gacha?: number) =>
  (await q(`select rol, matn from chat_xabar where suhbat_id = $1 and rol <> 'asbob' ${gacha ? "and id < $2" : ""} order by id desc limit 20`, gacha ? [id, gacha] : [id])).reverse().filter((m: any) => m.matn && !m.matn.startsWith("⏳"));

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST kerak" });
  if (!kim(req.headers)) return res.status(401).json({ error: "Kirish kerak", kirish: true });
  const b = req.body ?? {};
  try {
    switch (b.action) {
      case "boshHolat": {
        // Chat bosh sahifasi: faol loyiha bo'yicha navbatdagi videolar, joylashni kutayotganlar, ishlanayotganlar
        await zernio.jadval();
        const br = b.brend_id ? Number(b.brend_id) : null;
        const [navbat, kutmoqda, ishlanmoqda] = await Promise.all([
          X.jadval().then(() => q(`select id, nom, turi, holat, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt, brend_id, izoh, platformalar, format, video_turi, uslub from kontent_reja
             where holat in ('goya','ssenariy','ishlab_chiqarish') and (sana is null or sana >= current_date - 3) and ($1::int is null or brend_id = $1)
             order by sana nulls last, vaqt nulls last limit 6`, [br])),
          q(`select id, tur, brend_id, left(split_part(buyruq, E'\n', 1), 100) nom, holat, to_char(updated_at,'YYYY-MM-DD') sana from agent_vazifalar
             where holat in ('tasdiq','bajarildi','tasdiqlandi') and (natija ? 'media_url' or natija ? 'toliq_url' or natija ? 'tg_file_id') and updated_at > now() - interval '21 days' and ($1::int is null or brend_id = $1 or brend_id is null)
             and not exists (select 1 from brendlar br where br.id = agent_vazifalar.brend_id and br.sozlama->>'rejim' = 'toliq') -- to'liq avtonomda egasi hech narsani joylamaydi
             order by id desc limit 6`, [br]),
          q(`select id, tur, brend_id, left(split_part(buyruq, E'\n', 1), 100) nom, holat, reja, joriy from agent_vazifalar
             where holat in ('navbatda','ishlanmoqda','olindi') and ($1::int is null or brend_id = $1 or brend_id is null) order by id desc limit 5`, [br]),
        ]);
        return res.json({ navbat, kutmoqda: kutmoqda.map((x: any) => ({ ...x, nom: String(x.nom).replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, "") })), ishlanmoqda: ishlanmoqda.map((x: any) => ({ id: x.id, tur: x.tur, brend_id: x.brend_id, holat: x.holat, nom: String(x.nom).replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, ""), bosqich: Array.isArray(x.reja) && x.joriy != null ? x.reja[x.joriy] : null })) });
      }
      case "royxat": {
        const s = String(b.q || "").trim();
        // brend_id berilsa — faqat shu loyiha suhbatlari (loyiha bo'limi chati); umumiy=true — faqat loyihaga bog'lanmaganlar
        const br = b.brend_id ? Number(b.brend_id) : null, um = Boolean(b.umumiy);
        return res.json({ items: s ? await q(`select distinct c.id, c.nom, c.updated_at, c.brend_id from chat_suhbat c left join chat_xabar x on x.suhbat_id = c.id where (c.nom ilike $1 or x.matn ilike $1) and ($2::int is null or c.brend_id = $2) and (not $3::boolean or c.brend_id is null) order by c.updated_at desc limit 60`, [`%${s}%`, br, um]) : await q(`select id, nom, updated_at, brend_id from chat_suhbat where ($1::int is null or brend_id = $1) and (not $2::boolean or brend_id is null) order by updated_at desc limit 80`, [br, um]) });
      }
      case "xabarlar":
        return res.json({ items: await q(`select id, rol, matn, amallar, meta, created_at from chat_xabar where suhbat_id = $1 and rol <> 'asbob' order by id`, [uuid(b.id)]) });
      case "ochir":
        await q(`delete from chat_suhbat where id = $1`, [uuid(b.id)]);
        return res.json({ ok: true });
      case "nomla":
        await q(`update chat_suhbat set nom = $2 where id = $1`, [uuid(b.id), String(b.nom || "").slice(0, 80) || "Suhbat"]);
        return res.json({ ok: true });
      case "videoArxivla": {
        // shu suhbatdagi arxivlanmagan videolarni Telegram arxiviga saqlaydi
        const l = await q(`select id, matn, meta from chat_xabar where suhbat_id = $1 and meta ? 'video' and not (meta->'video' ? 'arxiv')`, [uuid(b.id)]);
        const out: any[] = [];
        for (const x of l) {
          const v = x.meta.video; const arxiv = await videoArxiv(v.kichik || v.url, String(x.matn.split("\n")[0] || "video").replace(/[🎬*#]/g, "").trim(), String(req.headers.host || (process.env.APP_URL || "https://personal-02.vercel.app").replace(/^https?:\/\//, "")), v.brend_id ?? x.meta.brend_id ?? null);
          if (arxiv) await q(`update chat_xabar set meta = jsonb_set(meta, '{video,arxiv}', to_jsonb($2::text)) where id = $1`, [x.id, arxiv]);
          out.push({ id: x.id, arxiv });
        }
        return res.json({ items: out });
      }
      case "claudeChaqir":
        return res.json(await claudeChaqir("qo'lda", b.tur === "video" ? "video" : "tahlil"));
      case "modellar":
        return res.json({ items: await modellar() });
      case "anthropicKalit":
        return res.json(await anthropicSaqla(String(b.kalit || "")));
      case "anthropicOchir":
        return res.json(await anthropicOchir());
      case "korsatma":
        return res.json(b.matn !== undefined ? await korsatmaSaqla(String(b.matn)) : await korsatmaOl());
      case "zanjir": {
        // Tugmalar: ssenariy tanlash / yangi variantlar / kadr tasdiq / kadrni qayta chizish
        if (agentmi(req.headers)) return res.status(403).json({ error: "Agentga ruxsat yo'q" });
        const sid = b.amal === "ssenariy" && !b.id ? "" : uuid(b.id), aid = Number(b.agent_id), izoh = String(b.izoh || "").trim().slice(0, 2000);
        let r: any, um = "";
        if (b.amal === "ssenariy") {
          // Video turi tanlagichidan to'g'ridan-to'g'ri buyurtma (Gemini'siz): loyiha + tur + format + mavzu
          let sid2 = b.id ? uuid(b.id) : null;
          const t = turOl(b.tur), us = aralashmi(b.uslub) ? null : uslubOl(b.uslub);
          const nomi = `${t ? `${t.emoji} ${t.nom}` : us ? `${us.emoji} ${us.nom}` : "Keyingi video"}${b.mavzu ? `: ${String(b.mavzu).slice(0, 60)}` : ""}`;
          if (!sid2) sid2 = (await q(`insert into chat_suhbat (nom, brend_id) values ($1, $2) returning id`, [nomi.slice(0, 60), b.brend_id ? Number(b.brend_id) : null]))[0].id as string;
          const r2: any = await Z.ssenariyBuyurtma({ loyiha: b.brend_id ? Number(b.brend_id) : null, tur: b.tur || null, uslub: b.uslub || null, vizual: b.vizual || null, format: b.format || null, mavzu: b.mavzu ? String(b.mavzu).slice(0, 300) : undefined, izoh: izoh || undefined, kontent_id: b.kontent_id || null, suhbat: sid2, soni: b.soni });
          if (r2?.xato) return res.status(400).json({ error: r2.xato });
          const fq = r2.format === "uzun" ? " · uzun 16:9" : r2.format === "shorts" ? " · Shorts 9:16" : "";
          const u = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'user', $2, '{}'::jsonb) returning id, rol, matn, amallar, meta, created_at`, [sid2, `🎬 ${r2.loyiha}: ${nomi}${fq}${us && t ? ` · ${us.emoji} ${us.nom}` : ""}${izoh ? `\n${izoh}` : ""}`]))[0];
          const m = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, $3) returning id, rol, matn, amallar, meta, created_at`, [sid2, `📝 Opus ssenariy variantlarini tayyorlayapti (#${r2.agent_id}) — ${r2.vizual ? `${r2.vizual}, ` : ""}tur: ${r2.tur}, uslub: ${r2.uslub}.${r2.ogoh ? `\n⚠️ ${r2.ogoh}` : ""}`, JSON.stringify({ model: "claude-agent", agent_id: r2.agent_id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: r2.brend_id ?? null, bosqich: "ssenariy", rejim: r2.rejim })]))[0];
          await q(`update chat_suhbat set updated_at = now(), brend_id = coalesce(brend_id, $2) where id = $1`, [sid2, r2.brend_id ?? null]);
          return res.json({ id: sid2, items: [u, m] });
        }
        if (b.amal === "reja") {
          // Reja tasdig'i: agent chaqirilmaydi — bandlar darhol kalendarga tushadi
          const t = await R.rejaTasdiq(Number(b.reja_id));
          if ((t as any).xato) return res.status(400).json({ error: (t as any).xato });
          await q(`update chat_xabar set meta = meta || $3::jsonb where suhbat_id = $1 and meta->>'agent_id' = $2`, [sid, String(aid), JSON.stringify({ tanlandi: { amal: "reja", reja_id: Number(b.reja_id) } })]);
          const u = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'user', $2, '{}'::jsonb) returning id, rol, matn, amallar, meta, created_at`, [sid, `✅ Rejani tasdiqlayman${izoh ? `\n${izoh}` : ""}`]))[0];
          const m = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, '{}'::jsonb) returning id, rol, matn, amallar, meta, created_at`, [sid, `🗓 Reja faol. Kalendarga **${(t as any).kalendarga} ta band** tushdi — [kalendarni ochish](#/kalendar) · [loyiha rejalari](#/loyiha/${(t as any).brend_id}).\nHar bandni kalendarda «Tayyorlash» bilan boshlaysiz; menejer yoqilgan bo'lsa — 2 kun oldin ssenariyni o'zi buyuradi.`]))[0];
          await q(`update chat_suhbat set updated_at = now() where id = $1`, [sid]);
          return res.json({ items: [u, m] });
        }
        if (b.amal === "rejaQayta") {
          const v = (await q(`select brend_id, zanjir from agent_vazifalar where id = $1`, [aid]))[0];
          if (!v) return res.status(400).json({ error: "Reja vazifasi topilmadi" });
          r = await R.rejaBuyurtma({ loyiha: v.brend_id, davr: v.zanjir?.davr, bosh: v.zanjir?.bosh, izoh: izoh || "Oldingi reja yoqmadi — boshqacha yondash", suhbat: sid });
          um = `🔄 Rejani qayta tuz${izoh ? `: ${izoh}` : ""}`;
          if (b.reja_id) await R.rejaHolat(Number(b.reja_id), "bekor").catch(() => {});
        }
        else if (b.amal === "tanla") { const fn = b.format === "uzun" ? "uzun YouTube video (16:9)" : b.format === "shorts" ? "Shorts / Reels (9:16)" : ""; r = await Z.ssenariyTanla({ agent_id: aid, raqam: Number(b.raqam), izoh, suhbat: sid, format: b.format }); um = `✅ ${Number(b.raqam)}-variantni tanlayman${fn ? ` — ${fn}` : ""}${izoh ? `\n${izoh}` : ""}`; }
        else if (b.amal === "yangi") { r = await Z.ssenariyTanla({ agent_id: aid, raqam: null, izoh: izoh || "Bu variantlar yoqmadi — boshqacha yondashuv bilan yangi variantlar ber", suhbat: sid }); um = `🔄 Boshqa variantlar${izoh ? `: ${izoh}` : ""}`; }
        else if (b.amal === "kadr") { r = await Z.kadrTasdiq({ agent_id: aid, izoh, suhbat: sid }); um = `✅ Kadrlar ma'qul — videoni boshla${izoh ? `\n${izoh}` : ""}`; }
        else if (b.amal === "kadrQayta") { r = await Z.kadrTasdiq({ agent_id: aid, izoh, qayta: true, suhbat: sid }); um = `✏️ Kadrlarni o'zgartir: ${izoh}`; }
        else if (b.amal !== "rejaQayta") return res.status(400).json({ error: "amal?" });
        if (r?.xato) return res.status(400).json({ error: r.xato });
        // Tanlov bir marta: manba xabarida belgi (tugmalar qayta bosilmasin)
        await q(`update chat_xabar set meta = meta || $3::jsonb where suhbat_id = $1 and meta->>'agent_id' = $2`, [sid, String(aid), JSON.stringify({ tanlandi: { amal: b.amal, raqam: b.raqam ?? null, format: b.format ?? null, keyingi: r.agent_id } })]);
        const vd = r.bosqich === "video";
        const mm = r.bosqich === "kadr" ? `🖼 Opus kadr namunasini chizyapti (#${r.agent_id}) — tasdiqlasangiz video shu ko'rinishda bo'ladi.` : vd ? `🎬 Video yasalmoqda (#${r.agent_id}, ${r.rejim === "toliq" ? "to'liq avtonom" : r.rejim === "avtonom" ? "avtonom" : "nazorat"} rejimi).` : r.bosqich === "reja" ? `🗓 Opus rejani qayta tuzyapti (#${r.agent_id}).` : `📝 Opus yangi ssenariy variantlarini tayyorlayapti (#${r.agent_id}).`;
        const u = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'user', $2, '{}'::jsonb) returning id, rol, matn, amallar, meta, created_at`, [sid, um]))[0];
        const m = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, $3) returning id, rol, matn, amallar, meta, created_at`, [sid, mm, JSON.stringify({ model: "claude-agent", agent_id: r.agent_id, agent_tur: vd ? "video" : "tahlil", eta: agentEta(vd ? "video" : "tahlil"), brend_id: r.brend_id ?? null, bosqich: r.bosqich, rejim: r.rejim })]))[0];
        await q(`update chat_suhbat set updated_at = now() where id = $1`, [sid]);
        return res.json({ items: [u, m] });
      }
      case "tezJoyla": {
        if (agentmi(req.headers)) return res.status(403).json({ error: "Agentga ruxsat yo'q" });
        const r = await Z.tezJoyla({ agent_id: Number(b.agent_id), majburiy: b.majburiy === true });
        if (b.xabar_id) await q(`update chat_xabar set meta = meta || $2::jsonb where id = $1`, [Number(b.xabar_id), JSON.stringify({ joylandi: { sana: new Date().toISOString(), akkauntlar: r.akkauntlar || [] } })]);
        return res.json(r);
      }
      case "agentHolat": {
        // kutilayotgan Claude agent javoblarini tekshiradi va tayyorlarini xabarga yozadi
        await fonda(String(req.headers.host || ""));
        const id = uuid(b.id);
        const kut = await q(`select id, (meta->>'agent_id')::int aid from chat_xabar where suhbat_id = $1 and meta->>'agent_id' is not null and coalesce(meta->>'tayyor','') = ''`, [id]);
        if (!kut.length) return res.json({ items: [] });
        const h = await agentHolati(kut.map((x: any) => x.aid));
        const out: any[] = [];
        for (const k of kut) {
          const a = h.find((x: any) => x.id === k.aid);
          if (!a) continue;
          if (["bajarildi", "joylandi", "tasdiq", "tasdiqlandi"].includes(a.holat) && (a.matn || a.qisqa || a.media_url || (Array.isArray(a.media_urls) && a.media_urls.length))) {
            // birinchi bo'lib "tayyor" belgisini qo'yamiz — amallar ikki marta bajarilmasin
            const ol = await q(`update chat_xabar set meta = meta || '{"tayyor":true}'::jsonb where id = $1 and coalesce(meta->>'tayyor','') = '' returning id`, [k.id]);
            if (!ol.length) continue;
            // amallar natija.amallar da yoki matn ichidagi ```studiya ... ``` blokida keladi
            let matn = String(a.matn || a.qisqa || "");
            let royxat: any[] = Array.isArray(a.amallar) ? a.amallar : [];
            const blok = matn.match(/```studiya\s*\n([\s\S]*?)```/);
            if (blok) { try { const j = JSON.parse(blok[1]); if (Array.isArray(j)) royxat = royxat.concat(j); } catch {} matn = matn.replace(blok[0], "").trim(); }
            const am = await agentAmallari(royxat);
            const url = a.toliq_url || a.media_url;
            const video: any = url && (a.tur === "video" || a.tur === "kunlik" || /\.(mp4|mov|webm)(\?|$)/i.test(url)) ? { url, kichik: a.media_url || url, caption: a.caption || "" } : null;
            if (video) video.arxiv = await videoArxiv(a.media_url || url, String(matn.split("\n")[0] || "video").replace(/[🎬*#]/g, "").trim(), String(req.headers.host || (process.env.APP_URL || "https://personal-02.vercel.app").replace(/^https?:\/\//, "")), a.brend_id ?? null);
            // Kalendardagi rejadan buyurtma qilingan bo'lsa — tayyor video o'sha rejaga biriktiriladi
            if (video && a.kontent_id) await q(`update kontent_reja set media_url = $2, holat = 'tayyor', brend_id = coalesce(brend_id, $3), updated_at = now() where id = $1 and holat <> 'chiqdi'`, [a.kontent_id, video.arxiv || url, a.brend_id ?? null]).catch(() => {});
            if (video && a.brend_id) video.brend_id = a.brend_id;
            const takliflar = a.bosqich === "ssenariy" || a.bosqich === "kadr" ? [] : (Array.isArray(a.takliflar) ? a.takliflar.slice(0, 3) : []).map((t: any) => ({ ...t, model: "claude-agent" }));
            // Zanjir bosqichlari: ssenariy variantlari, kadr namunalari, avtonom joylash + loyiha xotirasi
            const zm: any = { bosqich: a.bosqich || null, rejim: a.rejim || null };
            const sl: any[] = Array.isArray(a.ssenariylar) ? a.ssenariylar : [];
            if (a.bosqich === "ssenariy" && sl.length) {
              zm.ssenariylar = sl.slice(0, 4).map((x: any) => ({ nom: x.nom, tur: x.tur ?? a.zanjir?.tur ?? null, uslub: aralashmi(x.uslub) || uslublarOl(x.uslublar).length > 1 ? "aralash" : uslubOl(x.uslub ?? a.zanjir?.uslub)?.id ?? null, uslublar: uslublarOl(x.uslublar).map((u) => u.id), mavzu: mavzuOl(x.mavzu)?.id ?? null, format: x.format ?? a.zanjir?.format ?? null, soz: x.soz ?? null, maqsad: x.maqsad, trend: x.trend, hook: x.hook, uzunlik: x.uzunlik, dvigatel: x.dvigatel, ovoz: x.ovoz, til: x.til, xavf: x.xavf, matn: String(x.matn || "").slice(0, 8000) }));
              if (a.brend_id) await X.yoz(a.brend_id, "ssenariy", `Opus variantlari #${a.id}: ${sl.map((x: any, i: number) => `${i + 1}) ${x.nom}`).join("; ")}`, "agent", a.id).catch(() => {});
            }
            if (a.bosqich === "kadr" && Array.isArray(a.media_urls)) zm.rasmlar = a.media_urls.slice(0, 4);
            if (a.bosqich === "reja") {
              const rj = (await q(`select id, brend_id, davr, nom, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir, holat, maqsadlar, bandlar from loyiha_reja where agent_id = $1 order by id desc limit 1`, [a.id]).catch(() => []))[0];
              if (rj) zm.reja = { id: rj.id, brend_id: rj.brend_id, davr: rj.davr, nom: rj.nom, bosh: rj.bosh, oxir: rj.oxir, holat: rj.holat, maqsadlar: (rj.maqsadlar || []).slice(0, 6), bandlar: (rj.bandlar || []).slice(0, 40) };
            }
            if (video) { const f = a.zanjir?.format || a.zanjir?.ssenariy?.format || a.nformat; if (f) zm.format = f; if (a.sarlavha) zm.sarlavha = a.sarlavha; }
            if (video && a.brend_id) { await X.yoz(a.brend_id, "video", `#${a.id} ${a.zanjir?.ssenariy?.nom || String(matn.split("\n")[0]).replace(/[🎬*#]/g, "").trim().slice(0, 100)}${a.xotira ? ` — ${a.xotira}` : ""}`, "agent", a.id).catch(() => {}); if (a.rejim === "avtonom") zm.tezjoyla = true; if (a.rejim === "toliq") zm.avtopilot = true; }
            const x = (await q(`update chat_xabar set matn = $2, amallar = $4, meta = meta || $3::jsonb where id = $1 returning id, rol, matn, amallar, meta, created_at`, [k.id, matn || (video ? "🎬 Video tayyor." : zm.rasmlar ? "🖼 Kadr namunalari tayyor." : "Bajarildi."), JSON.stringify({ tayyor: true, model: a.model || "claude", takliflar, ...(video ? { video } : {}), ...zm }), JSON.stringify(am)]))[0];
            out.push(x);
          } else if (a.holat === "xato") {
            const x = (await q(`update chat_xabar set matn = $2, meta = meta || '{"tayyor":true}'::jsonb where id = $1 returning id, rol, matn, amallar, meta, created_at`, [k.id, `⚠️ Claude agent vazifani bajara olmadi${a.izoh ? `: ${String(a.izoh).slice(0, 300)}` : ""}. Qayta urinib ko‘ring.`]))[0];
            out.push(x);
          } else out.push({ id: k.id, holat: a.holat, model: a.model, bosqich: Array.isArray(a.reja) && a.joriy != null ? a.reja[a.joriy] : null, eta: agentEta(a.tur) });
        }
        return res.json({ items: out });
      }
      case "yoz":
      case "qayta": {
        const model = String(b.model || "gemini-3.5-flash-lite");
        let id = b.id ? uuid(b.id) : null;
        let matn = String(b.matn || "").trim().slice(0, 12000);
        const fayllar = fayllarOl(b);
        if (b.action === "qayta") {
          if (!id) throw new Error("Suhbat yo'q");
          const oxirgi = (await q(`select id, rol, matn from chat_xabar where suhbat_id = $1 order by id desc limit 2`, [id]));
          const u = oxirgi.find((x: any) => x.rol === "user");
          if (!u) throw new Error("Qayta yoziladigan savol topilmadi");
          if (oxirgi[0].rol === "model") await q(`delete from chat_xabar where id = $1`, [oxirgi[0].id]);
          matn = u.matn;
          const tarix = await tarixOl(id, Number(u.id));
          const f = await faolLoyiha(id, b.loyiha_id, b.rejim, Boolean(b.qatiy));
          if (model === "claude-agent") return res.json(await agentXabar(id, tarix, matn, f.matn, f.brend));
          return oqim(res, id, model, tarix, matn, [], f);
        }
        if (!matn && !fayllar.length) throw new Error("Xabar bo'sh");
        if (!id) id = (await q(`insert into chat_suhbat (nom) values ($1) returning id`, [suhbatNomi(matn || fayllar[0]?.nom || "Fayl")]))[0].id as string;
        const f = await faolLoyiha(id, b.loyiha_id, b.rejim, Boolean(b.qatiy));
        const tarix = await tarixOl(id);
        await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'user', $2, $3)`, [id, matn || "(fayl)", JSON.stringify(fayllar.length ? { fayllar: fayllar.map((f) => ({ nom: f.nom, mime: f.mime })) } : {})]);
        if (model === "claude-agent") return res.json(await agentXabar(id, tarix, matn, f.matn, f.brend));
        return oqim(res, id, model, tarix, matn || "Biriktirilgan faylni ko'rib chiq.", fayllar, f);
      }
      default:
        return res.status(400).json({ error: "Noma'lum amal" });
    }
  } catch (e) {
    console.error(e);
    if (res.headersSent) { try { res.write(`data: ${JSON.stringify({ t: "xato", xato: (e as Error).message })}\n\n`); res.end(); } catch {} return; }
    return res.status(500).json({ error: String((e as Error).message).slice(0, 300) });
  }
}

async function agentXabar(id: string, tarix: any[], matn: string, faol = "", brend: number | null = null) {
  const aid = await agentgaYubor(tarix, matn, faol, brend);
  const e = agentEta();
  const x = (await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, $3) returning id, rol, matn, amallar, meta, created_at`, [id, `⏳ Claude agentga yuborildi. ${e.matn}. Javob shu yerda chiqadi.`, JSON.stringify({ model: "claude-agent", agent_id: aid, eta: e })]))[0];
  await q(`update chat_suhbat set updated_at = now() where id = $1`, [id]);
  return { id, xabar: x };
}
