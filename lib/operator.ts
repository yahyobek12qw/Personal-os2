// OPERATOR (egasi qarori, 2026-11-24): to'liq avtonom zanjirni egasisiz sog'lom ushlab turadi.
// Har avtopilot tick'ida (har 10 daqiqada tashqi signal + Vercel cron zaxira):
//  1) Qotib qolgan ishlar: agent vazifani olib, 90 daqiqa hech narsa yozmagan bo'lsa — qayta navbatga
//     (3-urinishdan keyin «xato» → nazoratchi sababini tahlil qiladi va o'z huquqlari bilan tuzatadi).
//  2) Joylangan postlar: chiqqach — havolalari bilan hisobot (Telegram + jurnal); chiqmasa — Zernio'da bir marta
//     qayta urinish, keyin sabab bilan xabar.
// Nazoratchi huquqlari (egasi bergan, 2026-11-24) — API amallari: vazifaQayta, vazifaBekor, qaytaYasa, loyihaPostlar, kalendar.
// Har amal faqat o'sha loyihaga tegadi, «Avtonom agent» jurnaliga va egasining Telegram'iga yoziladi.
// O'chirish (post, video, kalendar bandi) bu yerda YO'Q — faqat egasi ruxsati bilan: lib/ochirish.ts (2026-11-25).
import { q } from "./db";
import { tg, tgFayl, esc, ILOVA_URL } from "./telegram";
import * as zernio from "./zernio";
import * as Z from "./zanjir";
import { claudeChaqir, agentTuri } from "./chaqir";
import { hozirToshkent } from "./v2";

const egasi = () => String(process.env.ALLOWED_CHAT_ID || "");
const ilova = (ekran: string) => `${ILOVA_URL.replace(/#.*$/, "")}#${ekran}`;

export async function xabar(matn: string, brend: number | null) {
  if (!egasi()) return;
  const kb = brend ? [[{ text: "📁 Loyiha", web_app: { url: ilova(`/l/${brend}`) } }, { text: "🤖 Avtonom agent", web_app: { url: ilova(`/agent`) } }]] : [];
  await tg("sendMessage", { chat_id: egasi(), text: matn.slice(0, 3900), parse_mode: "HTML", disable_web_page_preview: true, ...(kb.length ? { reply_markup: { inline_keyboard: kb } } : {}) })
    .catch((e) => console.error("operator tg", e));
}

// «Avtonom agent» panelidagi jurnal (menejer_jurnal, amal = operator)
export async function jurnal(brend: number | null, matn: string, agentId: number | null = null) {
  await q(`insert into menejer_jurnal (brend_id, sana, amal, matn, agent_id) values ($1, $2, 'operator', $3, $4)`, [brend, hozirToshkent().sana, matn.slice(0, 1000), agentId]).catch(() => {});
}

// Atomar kalit: bir nechta tick parallel ishlasa ham bitta ish bir marta bajariladi (soat — qayta ruxsatgacha)
export async function qulf(kalit: string, soat: number): Promise<boolean> {
  const t = Date.now();
  await q(`create table if not exists agent_sozlama (kalit text primary key, qiymat jsonb)`).catch(() => {});
  const r = await q(`insert into agent_sozlama (kalit, qiymat) values ($1, $2::jsonb)
                     on conflict (kalit) do update set qiymat = excluded.qiymat
                     where coalesce((agent_sozlama.qiymat->>'t')::bigint, 0) < $3 returning kalit`, [kalit, JSON.stringify({ t }), t - soat * 3600_000]);
  return r.length > 0;
}

export const nomi = (v: any) => String(v?.zanjir?.ssenariy?.nom || v?.natija?.sarlavha || String(v?.buyruq || "").split("\n")[0].replace(/^Studiya OS chatidan( [A-Z' ]+?)?:\s*/, "") || `#${v?.id}`).slice(0, 90);
const brendNom = async (id: number | null) => (id ? String((await q(`select nom from brendlar where id = $1`, [id]).catch(() => []))[0]?.nom || `#${id}`) : "Studiya");

// ---------------- 1) Qotib qolgan ishlar ----------------
export async function qotganlar(): Promise<string[]> {
  const out: string[] = [];
  // Bitta agent sessiyasi bir nechta ishni birga oladi («ol» deyarli bir vaqtda) va ularni ketma-ket bajaradi: keyingilari
  // 90 daqiqa «jim» turadi, lekin sessiya tirik. Shu sessiyaning boshqa ishi so'nggi 30 daqiqada yangilangan bo'lsa — kutamiz
  // (eng ko'pi 4 soat). 2026-11-27 audit: multik #414 va #415 bir sessiyada olingan; #415 tugaguncha #414 «qotgan» deb qayta
  // navbatga qo'yildi va ikkinchi sessiya ham yasay boshladi — birinchisi 21:51 da joylagach, takror nazoratchi bekor qildi.
  const l = await q(`select v.id, v.brend_id, v.tur, v.bosqich, v.urinish, v.buyruq, v.zanjir, v.natija, v.rejim from agent_vazifalar v
                     where v.holat = 'ishlanmoqda' and v.updated_at < now() - interval '90 minutes'
                       and not (v.updated_at > now() - interval '4 hours' and v.model is not null and v.boshlangan is not null and exists (
                         select 1 from agent_vazifalar w where w.id <> v.id and w.model = v.model and w.boshlangan is not null
                           and abs(extract(epoch from (w.boshlangan - v.boshlangan))) < 300 and w.updated_at > now() - interval '30 minutes'))
                     order by v.id limit 10`).catch(() => [] as any[]);
  for (const v of l) {
    const ur = Number(v.urinish || 0);
    if (ur >= 3) {
      const r = await q(`update agent_vazifalar set holat = 'xato', natija = coalesce(natija, '{}'::jsonb) || jsonb_build_object('izoh', $2::text), updated_at = now()
                         where id = $1 and holat = 'ishlanmoqda' returning id`, [v.id, `Agent ${ur} marta boshlab, oxiriga yetkazmadi (operator yopdi)`]);
      if (!r.length) continue;
      out.push(`#${v.id} ${ur} urinish — xato`);
      await jurnal(v.brend_id, `#${v.id} «${nomi(v)}»: agent ${ur} marta boshlab tugatmadi — xato deb yopildi${v.rejim === "toliq" ? ", nazoratchi sababini tahlil qiladi" : ""}`, v.id);
      // To'liq avtonomda xabar va tahlilni avtopilot beradi; qo'lda rejimdagi vazifa haqida egasi bilsin
      if (v.rejim !== "toliq") await xabar(`⚠️ <b>${esc(await brendNom(v.brend_id))}</b> · operator\n«${esc(nomi(v))}» (#${v.id}): agent ${ur} marta boshlab, tugatmadi. Vazifa yopildi.`, v.brend_id);
      continue;
    }
    const r = await q(`update agent_vazifalar set holat = 'navbatda', updated_at = now(), zanjir = coalesce(zanjir, '{}'::jsonb) - 'turtki' where id = $1 and holat = 'ishlanmoqda' returning id`, [v.id]);
    if (!r.length) continue;
    out.push(`#${v.id} qotgan → navbatga (${ur + 1}-urinish)`);
    await claudeChaqir("operator", v.tur, v.bosqich);
    await jurnal(v.brend_id, `#${v.id} «${nomi(v)}»: agent 90 daqiqa javob bermadi — qayta navbatga qo'yildi (${ur + 1}-urinish)`, v.id);
  }
  return out;
}

// ---------------- 1b) Navbat turtkisi ----------------
// Navbatda ish qolgan bo'lsa (yangi, qayta navbatga qo'yilgan yoki chaqiruv o'tkazib yuborilgan) — agentni chaqiramiz.
// Har agent turi alohida: uzun video yasalayotgani matn ishlarini (nazorat, ssenariy) ushlab turmaydi.
// Agent 6 ta chaqiruvda ham olmagan vazifa (unga tegishli emas yoki buyruq buzuq) — «xato» bo'ladi va sababi tahlil qilinadi:
// bekorga chaqiruvlar to'xtaydi.
const TURTKI_MAX = 6;
export async function navbatTurtki(): Promise<string[]> {
  const out: string[] = [];
  const kut = await q(`select id, tur, bosqich, brend_id, rejim, buyruq, zanjir, coalesce((zanjir->>'turtki')::int, 0) turtki from agent_vazifalar
                       where holat = 'navbatda' and updated_at < now() - interval '3 minutes' and tur <> 'rasmpost'
                         and (kun is null or kun <= (now() at time zone 'Asia/Tashkent')::date) order by id limit 30`).catch(() => [] as any[]);
  if (!kut.length) return out;
  for (const v of kut.filter((x: any) => x.turtki >= TURTKI_MAX)) {
    const r = await q(`update agent_vazifalar set holat = 'xato', updated_at = now(), natija = coalesce(natija, '{}'::jsonb) || jsonb_build_object('izoh', $2::text)
                       where id = $1 and holat = 'navbatda' returning id`, [v.id, `Agent ${TURTKI_MAX} marta chaqirilsa ham bu vazifani olmadi (operator yopdi)`]);
    if (!r.length) continue;
    out.push(`#${v.id} ${TURTKI_MAX} turtkidan keyin ham olinmadi — xato`);
    await jurnal(v.brend_id, `#${v.id} «${nomi(v)}»: agent ${TURTKI_MAX} marta chaqirilsa ham olmadi — xato deb yopildi${v.rejim === "toliq" ? ", nazoratchi sababini tahlil qiladi" : ""}`, v.id);
    if (v.rejim !== "toliq") await xabar(`⚠️ <b>${esc(await brendNom(v.brend_id))}</b> · operator\n«${esc(nomi(v))}» (#${v.id}): agent ${TURTKI_MAX} marta chaqirilsa ham olmadi. Vazifa yopildi.`, v.brend_id);
  }
  const faol = kut.filter((x: any) => x.turtki < TURTKI_MAX);
  if (!faol.length) return out;
  const ish = await q(`select tur, bosqich from agent_vazifalar where holat = 'ishlanmoqda' and updated_at > now() - interval '50 minutes'`).catch(() => [] as any[]);
  const band = new Set(ish.map((x: any) => agentTuri(x.tur, x.bosqich)));
  for (const a of new Set(faol.map((x: any) => agentTuri(x.tur, x.bosqich)))) {
    if (band.has(a)) continue;
    const c = await claudeChaqir("navbat", a === "video" ? "video" : "tahlil");
    if (!c.chaqirildi) { out.push(`navbat: ${a} agent chaqirilmadi (${c.sabab})`); continue; }
    const ids = faol.filter((x: any) => agentTuri(x.tur, x.bosqich) === a).map((x: any) => x.id);
    await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || jsonb_build_object('turtki', coalesce((zanjir->>'turtki')::int, 0) + 1) where id = any($1::int[]) and holat = 'navbatda'`, [ids]).catch(() => {});
    out.push(`navbat: ${a} agent chaqirildi (${ids.length} ta ish)`);
  }
  // Zaxira: Sonnet (matn) agenti kamida 2 marta chaqirilgan, lekin ish hali navbatda — Opus (video) agentini chaqiramiz.
  // Uning yo'riqnomasi 10 daqiqadan beri kutayotgan sonnet ishlarini Sonnet yordamchiga topshiradi yoki o'zi bajaradi.
  // 2026-11-27 audit: Sonnet rejali vazifasi chaqirilganda ~14 s ishlab hech narsa olmadi — #399 (nazorat) 1.5 soat kutdi,
  // faqat Opus agenti boshqa sabab bilan ishga tushgandagina olindi.
  const matnQotgan = faol.filter((x: any) => agentTuri(x.tur, x.bosqich) === "matn" && x.turtki >= 2);
  if (matnQotgan.length && !band.has("video") && (await qulf("matn_zaxira", 0.5))) {
    const c = await claudeChaqir("matn zaxira", "video");
    if (c.chaqirildi) {
      out.push(`navbat: matn agenti olmayapti — Opus zaxira chaqirildi (${matnQotgan.map((x: any) => "#" + x.id).join(", ")})`);
      for (const bid of new Set(matnQotgan.map((x: any) => x.brend_id).filter(Boolean))) {
        await jurnal(bid as number, `Sonnet agenti ishni olmayapti (${matnQotgan.filter((x: any) => x.brend_id === bid).map((x: any) => "#" + x.id).join(", ")}) — Opus agenti zaxira sifatida chaqirildi`);
      }
    }
  }
  return out;
}

// ---------------- 2) Joylangan postlar: havola bilan hisobot ----------------
export async function havolalar(): Promise<string[]> {
  const out: string[] = [];
  const l = await q(`select v.id, v.brend_id, v.suhbat_id, v.natija, v.zanjir, v.buyruq, b.nom bnom from agent_vazifalar v left join brendlar b on b.id = v.brend_id
                     where v.zanjir->>'avto' = 'joylandi' and v.natija->'joylash'->>'post_id' is not null
                       and coalesce((v.natija->'joylash'->>'hisobot')::boolean, false) = false
                       and coalesce((v.natija->'joylash'->>'ochirildi')::boolean, false) = false
                       and coalesce(((v.natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (v.natija->'joylash'->>'sana')::timestamptz) < now() - interval '3 minutes'
                       and v.updated_at > now() - interval '7 days'
                     order by v.id limit 6`).catch(() => [] as any[]);
  for (const v of l) {
    const j = v.natija?.joylash || {};
    const h = await zernio.postHolati(v.brend_id, String(j.post_id)).catch((e) => ({ xato: (e as Error).message }) as any);
    if (h?.xato) {
      // Post Zernio'da topilmadi (o'chirilgan yoki kalit almashgan) — bir marta yozamiz va kuzatishni to'xtatamiz
      if (/404|not found|topilmadi/i.test(String(h.xato))) {
        await belgila(v.id, { hisobot: true, holat_zernio: "topilmadi" });
        await jurnal(v.brend_id, `#${v.id} «${nomi(v)}»: Zernio'da post topilmadi (${String(h.xato).slice(0, 120)})`, v.id);
      }
      continue;
    }
    if (["scheduled", "publishing", "pending", "draft", "pending_approval"].includes(h.holat)) continue;
    // Keyin ulangan akkauntlarga qo'shimcha postlar (Z.qoshimchaJoyla) — hisobot hammasi chiqqach, bitta xabarda
    const qosh: Array<{ id: string; h: any }> = [];
    for (const x of Array.isArray(j.qoshimcha) ? j.qoshimcha : []) {
      const hx = await zernio.postHolati(v.brend_id, String(x.post_id)).catch(() => null);
      if (hx) qosh.push({ id: String(x.post_id), h: hx });
    }
    if (qosh.some((x) => ["scheduled", "publishing", "pending", "draft", "pending_approval"].includes(x.h.holat))) continue;
    const vaqt = j.vaqt ? `${String(j.vaqt).slice(8, 10)}.${String(j.vaqt).slice(5, 7)} ${String(j.vaqt).slice(11, 16)}` : "hozir";
    const barcha = [...h.platformalar, ...qosh.flatMap((x) => x.h.platformalar)];
    const chiqqan = barcha.filter((p: any) => p.havola);
    const yiqilgan = barcha.filter((p: any) => p.holat === "failed");
    if ((h.holat === "failed" || yiqilgan.length) && !j.qayta_urinish) {
      for (const x of qosh) if (x.h.holat === "failed" || x.h.platformalar.some((p: any) => p.holat === "failed")) await zernio.postQaytaUrin(v.brend_id, x.id).catch(() => null);
      const r = h.holat === "failed" || h.platformalar.some((p: any) => p.holat === "failed")
        ? await zernio.postQaytaUrin(v.brend_id, String(j.post_id)).catch((e) => ({ xato: (e as Error).message }) as any) : null;
      await belgila(v.id, { qayta_urinish: true });
      await jurnal(v.brend_id, `#${v.id} «${nomi(v)}»: ${yiqilgan.map((p: any) => p.platforma).join(", ") || "post"} chiqmadi (${yiqilgan.map((p: any) => p.xato).filter(Boolean).join("; ").slice(0, 200) || "sabab yo'q"}) — Zernio'da qayta urinildi${r?.xato ? `, lekin: ${String(r.xato).slice(0, 120)}` : ""}`, v.id);
      out.push(`#${v.id} chiqmadi — qayta urinish`);
      continue;
    }
    await belgila(v.id, { hisobot: true, chiqdi: chiqqan.length > 0, havolalar: chiqqan.map((p: any) => ({ platforma: p.platforma, havola: p.havola })), holat_zernio: h.holat });
    const qator = chiqqan.map((p: any) => `• ${esc(p.platforma)}: ${esc(p.havola)}`).join("\n");
    const xatolar = yiqilgan.map((p: any) => `• ${esc(p.platforma)}: chiqmadi — ${esc(String(p.xato || "sabab noma'lum").slice(0, 160))}`).join("\n");
    await xabar(`${chiqqan.length ? "✅" : "⚠️"} <b>${esc(String(v.bnom || ""))}</b> · ${chiqqan.length ? "chiqdi" : "chiqmadi"}\n🎬 «${esc(nomi(v))}» · ${vaqt}\n${[qator, xatolar].filter(Boolean).join("\n") || "Havola hali yo'q"}`, v.brend_id);
    await jurnal(v.brend_id, `#${v.id} «${nomi(v)}» ${chiqqan.length ? "chiqdi" : "chiqmadi"} (${vaqt}): ${chiqqan.map((p: any) => `${p.platforma} ${p.havola}`).join(" · ") || yiqilgan.map((p: any) => `${p.platforma}: ${p.xato || "?"}`).join(" · ")}`, v.id);
    if (v.suhbat_id) await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, '{}'::jsonb)`, [v.suhbat_id, `${chiqqan.length ? "✅ Chiqdi" : "⚠️ Chiqmadi"}: «${nomi(v)}» · ${vaqt}\n${chiqqan.map((p: any) => `${p.platforma}: ${p.havola}`).join("\n")}`]).catch(() => {});
    out.push(`#${v.id} ${chiqqan.length ? "chiqdi" : "chiqmadi"}`);
  }
  return out;
}
// ---------------- 2b) Keyin ulangan akkauntlar: rejalangan postlarni to'ldirish (2026-11-25) ----------------
// Avtopilot videolarni oldindan keyingi bo'sh kunlarga rejalaydi. Rejalangandan keyin loyihaga yangi akkaunt ulansa
// (Ingliz tili: Instagram 24.11 da ulandi — 25.11 ga avval rejalangan post faqat YouTube'ga chiqdi), shu vaqtga yangi
// akkauntga ham post qo'shiladi. Faqat avtopilot joylagan, hali chiqmagan postlar; har vazifa 6 soatda bir tekshiriladi.
export async function rejaliToldir(): Promise<string[]> {
  const out: string[] = [];
  const l = await q(`select v.id, v.brend_id, v.natija, v.zanjir, v.buyruq, b.nom bnom from agent_vazifalar v join brendlar b on b.id = v.brend_id
                     where v.zanjir->>'avto' = 'joylandi' and v.holat = 'joylandi' and v.natija->'joylash'->>'post_id' is not null
                       and v.natija->'joylash'->>'vaqt' is not null
                       and ((v.natija->'joylash'->>'vaqt') || '+05:00')::timestamptz > now() + interval '20 minutes'
                       and coalesce((v.natija->'joylash'->>'ochirildi')::boolean, false) = false
                     order by (v.natija->'joylash'->>'vaqt') limit 20`).catch(() => [] as any[]);
  const akkKesh = new Map<number, any[]>();
  const xabarlar = new Map<number, { nom: string; qator: string[] }>();
  for (const v of l) {
    if (!(await qulf(`toldir_${v.id}`, 6))) continue;
    try {
      if (!akkKesh.has(v.brend_id)) akkKesh.set(v.brend_id, await zernio.akkauntlar(v.brend_id));
      const r: any = await Z.qoshimchaJoyla({ agent_id: v.id, vaqt: v.natija.joylash.vaqt, manba: "avto", akkKesh: akkKesh.get(v.brend_id) });
      if (!r?.post_id) continue;
      const j = v.natija.joylash;
      const vaqt = `${String(j.vaqt).slice(8, 10)}.${String(j.vaqt).slice(5, 7)} ${String(j.vaqt).slice(11, 16)}`;
      await jurnal(v.brend_id, `#${v.id} «${nomi(v)}» (${vaqt}): keyin ulangan akkauntga ham rejalandi → ${r.akkauntlar.join(", ")} (Zernio post ${r.post_id})`, v.id);
      const x = xabarlar.get(v.brend_id) || { nom: String(v.bnom || ""), qator: [] };
      x.qator.push(`• ${vaqt} «${esc(nomi(v).slice(0, 70))}» → ${esc(r.akkauntlar.join(", "))}`);
      xabarlar.set(v.brend_id, x);
      out.push(`#${v.id} → ${r.akkauntlar.join(", ")} qo'shildi`);
    } catch (e) { out.push(`#${v.id} to'ldirish xatosi: ${(e as Error).message.slice(0, 120)}`); }
  }
  for (const [bid, x] of xabarlar) await xabar(`📎 <b>${esc(x.nom)}</b> · yangi ulangan akkaunt rejalangan videolarga ham qo'shildi\n${x.qator.join("\n")}`, bid);
  return out;
}

async function belgila(id: number, x: Record<string, unknown>) {
  await q(`update agent_vazifalar set natija = jsonb_set(coalesce(natija, '{}'::jsonb), '{joylash}', coalesce(natija->'joylash', '{}'::jsonb) || $2::jsonb) where id = $1`, [id, JSON.stringify(x)]);
}

// ---------------- Yangi yo'l: ish o'tmadi — shu kalendar bandi uchun boshqa yondashuvda qayta boshlash ----------------
// Kuniga bitta (bitta band uchun 20 soatda bir marta): cheksiz aylanib qolmasin.
export async function yangiYol(v: { id: number; brend_id: number; kontent_id?: string | null; suhbat_id?: string | null; zanjir?: any }, sabab: string): Promise<{ agent_id?: number; xato?: string }> {
  if (!v.kontent_id) return { xato: "kalendar bandi yo'q" };
  if (!(await qulf(`yangi_yol_${v.kontent_id}`, 20))) return { xato: "bu band uchun bugun yangi yo'l allaqachon boshlangan" };
  const r: any = await Z.ssenariyBuyurtma({
    loyiha: v.brend_id, kontent_id: v.kontent_id, rejim: "toliq", suhbat: v.suhbat_id ?? null, soni: 2,
    format: v.zanjir?.format, tur: v.zanjir?.tur, vizual: v.zanjir?.vizual,
    talab: `OLDINGI URINISH O'TMADI (#${v.id}): ${sabab}`.slice(0, 1200) + `\nShu kalendar bandi uchun BOSHQA yondashuv: boshqa hook, boshqa vizual yechim; mavzuning o'zi ishlamasa — rejadagi boshqa mavzu. Oldingi xatoni takrorlama.`,
  }).catch((e) => ({ xato: (e as Error).message }));
  if (r?.agent_id) await jurnal(v.brend_id, `#${v.id} o'tmadi — shu band uchun yangi yondashuvda ssenariy boshlandi (#${r.agent_id})`, r.agent_id);
  return r?.agent_id ? { agent_id: r.agent_id } : { xato: r?.xato || "ssenariy buyurtma bo'lmadi" };
}

// ---------------- Nazoratchi huquqlari (API amallari) ----------------
async function vazifaOl(id: number, brend: number) {
  const v = (await q(`select v.*, b.nom bnom from agent_vazifalar v left join brendlar b on b.id = v.brend_id where v.id = $1`, [id]))[0];
  if (!v) throw new Error("Vazifa topilmadi");
  if (!Number.isFinite(brend) || Number(v.brend_id) !== brend) throw new Error("Vazifa boshqa loyihaniki (brend_id ni tekshiring)");
  return v;
}

// Vazifani qayta ishga tushirish (xato, qotgan, bekor yoki tugagan ishni tuzatish bilan qayta bajarish)
export async function vazifaQayta(b: any) {
  const v = await vazifaOl(Number(b.id), Number(b.brend_id));
  if (v.holat === "joylandi") return { xato: "Joylangan vazifa qayta ishga tushirilmaydi — yangi video uchun qaytaYasa" };
  if (v.holat === "ishlanmoqda" && Date.parse(v.updated_at) > Date.now() - 20 * 60_000) return { xato: "Agent hozir shu vazifada ishlayapti (20 daqiqa ichida yangilangan)" };
  const izoh = String(b.izoh || "").trim().slice(0, 1500);
  await q(`update agent_vazifalar set holat = 'navbatda', updated_at = now(), zanjir = coalesce(zanjir, '{}'::jsonb) - 'avto' - 'urinish_xato' - 'turtki',
             buyruq = case when $2 = '' then buyruq else buyruq || E'\\n\\nNAZORATCHI (qayta ishga tushirildi, ' || to_char(now() at time zone 'Asia/Tashkent', 'DD.MM HH24:MI') || '): ' || $2 end
           where id = $1`, [v.id, izoh]);
  const c = await claudeChaqir("operator", v.tur, v.bosqich);
  await jurnal(v.brend_id, `Nazoratchi #${v.id} «${nomi(v)}» ni qayta ishga tushirdi${izoh ? `: ${izoh.slice(0, 300)}` : ""}`, v.id);
  await xabar(`🔁 <b>${esc(String(v.bnom || ""))}</b> · nazoratchi\n«${esc(nomi(v))}» (#${v.id}) qayta ishga tushirildi${izoh ? `\n${esc(izoh.slice(0, 400))}` : ""}`, v.brend_id);
  return { ok: true, id: v.id, agent_chaqirildi: c.chaqirildi };
}

// Vazifani bekor qilish; yangi=true bo'lsa — shu kalendar bandi uchun boshqa yondashuvda yangi ssenariy
export async function vazifaBekor(b: any) {
  const v = await vazifaOl(Number(b.id), Number(b.brend_id));
  if (v.holat === "joylandi") return { xato: "Joylangan vazifa bekor qilinmaydi — postni olib tashlash kerak bo'lsa ochirishSorov (egasi ruxsati bilan)" };
  const sabab = String(b.sabab || "").trim().slice(0, 800) || "sabab yozilmagan";
  await q(`update agent_vazifalar set holat = 'bekor', updated_at = now(), zanjir = coalesce(zanjir, '{}'::jsonb) || jsonb_build_object('avto', 'bekor', 'bekor_sabab', $2::text) where id = $1`, [v.id, sabab]);
  const y = b.yangi ? await yangiYol(v, sabab) : null;
  await jurnal(v.brend_id, `Nazoratchi #${v.id} «${nomi(v)}» ni bekor qildi: ${sabab.slice(0, 300)}${y?.agent_id ? ` → yangi ssenariy #${y.agent_id}` : ""}`, v.id);
  await xabar(`⏹ <b>${esc(String(v.bnom || ""))}</b> · nazoratchi\n«${esc(nomi(v))}» (#${v.id}) bekor qilindi: ${esc(sabab.slice(0, 400))}${y?.agent_id ? `\nO'rniga yangi yondashuvda ssenariy yozilmoqda (#${y.agent_id}).` : ""}`, v.brend_id);
  return { ok: true, id: v.id, yangi: y };
}

// Tayyor video yoki namunani talab bilan qayta yasatish (kadr, uslub, ovoz yoki butun video)
export async function qaytaYasa(b: any) {
  const v = await vazifaOl(Number(b.id ?? b.video_id), Number(b.brend_id));
  const talab = String(b.talab || "").trim().slice(0, 2000);
  if (!talab) return { xato: "talab: nimani o'zgartirish kerak — aniq yozing" };
  const qism = Array.isArray(b.qism) ? b.qism.map(String).filter((x: string) => ["uslub", "kadr", "ovoz", "video"].includes(x)) : [];
  const n = v.natija || {};
  let r: any;
  if (v.bosqich === "namuna") {
    r = await Z.namunaBuyurtma({ ota: { id: v.id, brend_id: v.brend_id, kontent_id: v.kontent_id }, s: v.zanjir?.ssenariy || {}, tuzatish: talab, suhbat: v.suhbat_id,
      oldingi: { karta: n.uslub_karta, urls: n.media_urls, ovoz_url: n.ovoz_url, qism: qism.length ? qism : ["uslub", "kadr"] }, qayta_soni: 1 });
  } else if (v.tur === "video" && (n.toliq_url || n.media_url)) {
    // Videoning o'z sahna arxivi bo'lsa (natija.sahna_url) — qayta yasash shu sahnani ochib faqat talablarni tuzatadi,
    // noldan yasamaydi (avtopilot «qayta» yo'lidagi PR #31 bilan bir xil; 2026-11-28: #416 → #459 «SAHNA ARXIVI YO'Q» bilan ketgan)
    const nm0 = v.zanjir?.namuna || null;
    const oldSahna = /^(sahna:\d+|https:\/\/)/.test(String(n.sahna_url || "")) ? String(n.sahna_url) : null;
    const namuna = nm0 && oldSahna ? { ...nm0, sahna_url: oldSahna, qayta_sahna: true } : nm0;
    r = await Z.videoNavbat({ brend: v.brend_id, s: v.zanjir?.ssenariy || {}, kontent: v.kontent_id, rejim: (["nazorat", "avtonom", "toliq"].includes(v.rejim) ? v.rejim : "toliq") as Z.Rejim, suhbat: v.suhbat_id, ota: v.ota_id ?? null, namuna,
      izoh: `NAZORATCHI TALABI (video #${v.id} qayta yasaladi${qism.length ? `; qayta: ${qism.join(", ")}` : ""}; ssenariy matni${qism.includes("ovoz") ? "" : " va tasdiqlangan ovoz"} o'zgarmaydi): ${talab}`.slice(0, 2500) });
  } else return { xato: "Faqat tayyor video yoki namuna qayta yasaladi" };
  if (!r?.agent_id) return { xato: r?.xato || "Buyurtma bo'lmadi" };
  // Nazoratchi o'zi qayta yasatganda ham urinishlar soni va talablar tarixi saqlanadi (MAKS_VIDEO_QAYTA chegarasi nolga tushmasin)
  if (v.bosqich !== "namuna") {
    const oldingi: string[] = Array.isArray(v.zanjir?.talablar) ? v.zanjir.talablar.map(String) : [];
    await q(`update agent_vazifalar set zanjir = coalesce(zanjir,'{}'::jsonb) || jsonb_build_object('qayta_soni', $2::int, 'talablar', $3::jsonb) where id = $1`,
      [r.agent_id, Number(v.zanjir?.qayta_soni || 0) + 1, JSON.stringify([...oldingi, `#${v.id}: ${talab}`.slice(0, 1500)].slice(-3))]).catch(() => {});
  }
  if (v.zanjir?.avto !== "joylandi") await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || jsonb_build_object('avto', $2::text) where id = $1`, [v.id, `almashtirildi:${r.agent_id}`]);
  await jurnal(v.brend_id, `Nazoratchi #${v.id} ni qayta yasatdi → #${r.agent_id}: ${talab.slice(0, 300)}`, r.agent_id);
  await xabar(`🎨 <b>${esc(String(v.bnom || ""))}</b> · nazoratchi\n«${esc(nomi(v))}» qayta yasalmoqda (#${v.id} → #${r.agent_id})\n${esc(talab.slice(0, 400))}`, v.brend_id);
  return { ok: true, agent_id: r.agent_id };
}

// Loyihaning so'nggi postlari (nazoratchi demo/eski postlarni topishi uchun): Zernio post_id, havola, natija
export async function loyihaPostlar(b: any) {
  const bid = Number(b.brend_id);
  const d = await zernio.postlarTahlil(bid, Math.min(365, Math.max(7, Number(b.kun) || 120)));
  return { items: (d.yangi || []).map((p: any) => ({ post_id: p.post_id, platforma: p.platforma, sana: p.sana, havola: p.havola, korish: p.korish, layk: p.layk, izoh: p.izoh, matn: String(p.matn || "").slice(0, 160) })) };
}

// ---------------- Kalendar (nazoratchi to'liq boshqaradi, egasi qarori 2026-11-24) ----------------
const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const sanaOl = (s: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s ?? "")) ? String(s) : null);
const soatOl = (s: unknown) => (/^\d{2}:\d{2}$/.test(String(s ?? "")) ? String(s) : null);
const uuidmi = (s: unknown) => /^[0-9a-f-]{36}$/i.test(String(s ?? ""));
const FORMATLAR = new Set(["shorts", "uzun"]);

async function bandOl(id: unknown, bid: number) {
  if (!uuidmi(id)) throw new Error("Band id noto'g'ri");
  const k = (await q(`select id, nom, holat, brend_id, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt, zernio_post_id from kontent_reja where id = $1`, [String(id)]))[0];
  if (!k) throw new Error("Kalendar bandi topilmadi");
  if (Number(k.brend_id) !== bid) throw new Error("Band boshqa loyihaniki (brend_id ni tekshiring)");
  return k;
}

// Kalendar: bandlar va har birining zanjirdagi oxirgi holati (video bormi, joylandimi, havolasi)
export async function kalendarRoyxat(b: any) {
  const bid = Number(b.brend_id);
  const bugun = hozirToshkent().sana;
  const bosh = sanaOl(b.bosh) || kunQosh(bugun, -7), oxir = sanaOl(b.oxir) || kunQosh(bugun, 21);
  const items = await q(`select k.id, k.nom, k.holat, to_char(k.sana,'YYYY-MM-DD') sana, to_char(k.vaqt,'HH24:MI') vaqt, k.format, k.video_turi,
       (select json_build_object('id', v.id, 'bosqich', v.bosqich, 'holat', v.holat, 'avto', v.zanjir->>'avto', 'joylash', v.natija->'joylash',
                                   'nom', coalesce(v.natija->>'sarlavha', v.zanjir->'ssenariy'->>'nom'))
          from agent_vazifalar v where v.kontent_id::text = k.id::text and v.holat <> 'bekor' order by (v.natija ? 'joylash') desc, v.id desc limit 1) oxirgi
     from kontent_reja k where k.brend_id = $1 and k.sana between $2 and $3 and k.holat <> 'bekor' and coalesce(k.turi, 'video') = 'video'
     order by k.sana, k.vaqt nulls last`, [bid, bosh, oxir]);
  return { bugun, bosh, oxir, items };
}

export async function kalendarQosh(b: any) {
  const bid = Number(b.brend_id);
  const sana = sanaOl(b.sana), nom = String(b.nom || "").trim().slice(0, 300);
  if (!Number.isFinite(bid) || !sana || !nom) return { xato: "brend_id, sana (YYYY-MM-DD) va nom kerak" };
  if (sana < hozirToshkent().sana) return { xato: "O'tgan kunga band qo'shilmaydi" };
  const fmt = FORMATLAR.has(String(b.format)) ? String(b.format) : null;
  const r = (await q(`insert into kontent_reja (nom, turi, holat, sana, vaqt, brend_id, izoh, format) values ($1, 'video', 'goya', $2, $3, $4, $5, $6) returning id`,
    [nom, sana, soatOl(b.vaqt), bid, `[nazoratchi] ${String(b.izoh || "").slice(0, 1000)}`, fmt]))[0];
  await jurnal(bid, `Kalendarga qo'shildi: ${sana}${soatOl(b.vaqt) ? " " + b.vaqt : ""} «${nom}»`);
  return { ok: true, id: r.id };
}

export async function kalendarKochir(b: any) {
  const bid = Number(b.brend_id);
  const k = await bandOl(b.id, bid);
  const sana = sanaOl(b.sana);
  if (!sana || sana < hozirToshkent().sana) return { xato: "sana (bugun yoki keyin, YYYY-MM-DD) kerak" };
  if (["chiqdi", "bekor"].includes(k.holat)) return { xato: `Band «${k.holat}» — ko'chirilmaydi (olib tashlash kerak bo'lsa ochirishSorov — egasi ruxsati bilan)` };
  await q(`update kontent_reja set sana = $2, vaqt = coalesce($3::time, vaqt), updated_at = now() where id = $1`, [k.id, sana, soatOl(b.vaqt)]);
  await jurnal(bid, `Kalendarda ko'chirildi: «${k.nom}» ${k.sana} → ${sana}${soatOl(b.vaqt) ? " " + b.vaqt : ""}${b.sabab ? ` (${String(b.sabab).slice(0, 200)})` : ""}`);
  return { ok: true };
}

// Boshlanmagan bandning mavzusini (nom, izoh, format) o'zgartirish — yo'nalishga mos kelmagan bandni o'chirmasdan tuzatish
// (egasi 2026-11-26: Texnika yo'nalishi «uy jihozlari va ro'zg'or buyumlarini tanlash» ga o'tganda). Ishi boshlangan band o'zgarmaydi.
export async function kalendarYangila(b: any) {
  const bid = Number(b.brend_id);
  const k = await bandOl(b.id, bid);
  if (k.holat !== "goya") return { xato: `Band «${k.holat}» — faqat boshlanmagan («goya») band o'zgartiriladi` };
  const ish = await q(`select id from agent_vazifalar where kontent_id::text = $1 and holat not in ('bekor','rad','xato') limit 1`, [String(k.id)]);
  if (ish.length) return { xato: `Bandda ish bor (#${ish[0].id}) — o'zgartirilmaydi` };
  const nom = String(b.nom || "").trim().slice(0, 300) || null, izoh = String(b.izoh || "").trim().slice(0, 1000);
  const fmt = FORMATLAR.has(String(b.format)) ? String(b.format) : null;
  if (!nom && !izoh && !fmt) return { xato: "nom, izoh yoki format kerak" };
  await q(`update kontent_reja set nom = coalesce($2, nom), format = coalesce($3, format),
             izoh = case when $4 = '' then izoh else coalesce(izoh, '') || E'\n[nazoratchi ' || to_char(now() at time zone 'Asia/Tashkent', 'DD.MM') || '] ' || $4 end,
             updated_at = now() where id = $1`, [k.id, nom, fmt, izoh]);
  await jurnal(bid, `Kalendar bandi yangilandi: ${k.sana} «${k.nom}»${nom ? ` → «${nom}»` : ""}${b.sabab ? ` (${String(b.sabab).slice(0, 200)})` : ""}`);
  return { ok: true, id: k.id };
}

// ---------------- Zanjirni darhol boshlash (egasi 2026-11-28: «06:00 gacha har loyihadan 2 tadan video») ----------------
// Kalendardagi boshlanmagan («goya») band uchun ssenariy → kadr → video → joylash zanjiri oynani kutmasdan boshlanadi.
// Himoya: band shu loyihaniki va «goya», unda ish yo'q; bir band uchun 6 soatda bir marta; loyihada kuniga 4 tagacha qo'lda boshlash.
export async function zanjirBoshla(b: any) {
  const bid = Number(b.brend_id);
  if (!Number.isFinite(bid) || bid <= 0) return { xato: "brend_id kerak" };
  const k = await bandOl(b.id, bid);
  if (k.holat !== "goya") return { xato: `Band «${k.holat}» — faqat boshlanmagan («goya») band uchun zanjir boshlanadi` };
  const ish = await q(`select id from agent_vazifalar where kontent_id::text = $1 and holat not in ('bekor','rad','xato') limit 1`, [String(k.id)]);
  if (ish.length) return { xato: `Bandda ish bor (#${ish[0].id}) — ikkinchi zanjir boshlanmaydi` };
  const bugun = hozirToshkent().sana;
  const soni = Number((await q(`select count(*)::int n from menejer_jurnal where brend_id = $1 and sana = $2 and amal = 'zanjir_qolda'`, [bid, bugun]).catch(() => [{ n: 0 }]))[0]?.n ?? 0);
  if (soni >= 4) return { xato: "Bu loyihada bugun 4 ta zanjir qo'lda boshlangan — qolganini avtopilot oynasida boshlaydi" };
  if (!(await qulf(`zanjir_qolda_${k.id}`, 6))) return { xato: "Bu band uchun 6 soat ichida zanjir boshlangan" };
  const br = (await q(`select sozlama from brendlar where id = $1`, [bid]))[0];
  const r: any = await Z.ssenariyBuyurtma({ loyiha: bid, kontent_id: k.id, mavzu: k.nom, rejim: "toliq", suhbat: br?.sozlama?.menejer_suhbat || null,
    talab: b.talab ? String(b.talab).slice(0, 1200) : undefined }).catch((e) => ({ xato: (e as Error).message }));
  if (r?.xato || !r?.agent_id) return { xato: r?.xato || "ssenariy buyurtma bo'lmadi" };
  await q(`insert into menejer_jurnal (brend_id, sana, amal, matn, agent_id) values ($1, $2, 'zanjir_qolda', $3, $4)`,
    [bid, bugun, `${k.sana} «${String(k.nom).slice(0, 120)}» — zanjir darhol boshlandi${b.sabab ? ` (${String(b.sabab).slice(0, 200)})` : ""}`, r.agent_id]).catch(() => {});
  return { ok: true, agent_id: r.agent_id, band: { id: k.id, sana: k.sana, nom: k.nom } };
}

// ---------------- Egasiga xabar (nazoratchi hisoboti) ----------------
// To'liq avtonom natijalar botga bormaydi — nazoratchi kunlik hisobotni shu bilan yuboradi (loyiha boshiga 30 daqiqada bitta)
export async function egasigaXabar(b: any) {
  const bid = Number(b.brend_id);
  const matn = String(b.matn || "").trim().slice(0, 3500);
  if (!Number.isFinite(bid) || !matn) return { xato: "brend_id va matn kerak" };
  if (!(await qulf(`egasiga_${bid}`, 0.5))) return { xato: "Bu loyiha bo'yicha 30 daqiqa ichida xabar yuborilgan — hammasini bitta xabarga jamla" };
  await xabar(`🔍 <b>${esc(await brendNom(bid))}</b> · nazoratchi\n${esc(matn)}`, bid);
  await jurnal(bid, `Egasiga hisobot: ${matn.slice(0, 300)}`);
  return { ok: true };
}

// ---------------- Telegram kanal (nom, tavsif, rasm) ----------------
// Kanal loyihaga bir marta bog'lanadi (brendlar.sozlama.tg_kanal). Bot kanalda admin va «ma'lumotni o'zgartirish» huquqiga ega bo'lishi shart.
export async function tgKanal(b: any) {
  const bid = Number(b.brend_id);
  const br = (await q(`select id, nom, sozlama from brendlar where id = $1`, [bid]))[0];
  if (!br) return { xato: "Loyiha topilmadi" };
  let kanal = String(br.sozlama?.tg_kanal || "");
  const yangiBog = !kanal;
  if (!kanal) {
    kanal = String(b.kanal || "").trim();
    if (!/^@[A-Za-z0-9_]{4,}$|^-100\d{6,}$/.test(kanal)) return { xato: "Loyihaga Telegram kanal bog'lanmagan: kanal (@username yoki -100…) bering" };
    const band = await q(`select nom from brendlar where id <> $1 and lower(sozlama->>'tg_kanal') = lower($2)`, [bid, kanal]);
    if (band.length) return { xato: `Bu kanal «${band[0].nom}» loyihasiga bog'langan` };
    const umumiy = (await q(`select qiymat from agent_sozlama where kalit = 'tg_kanal'`).catch(() => []))[0]?.qiymat;
    if (umumiy && [String(umumiy.id || ""), String(umumiy.username ? "@" + String(umumiy.username).replace(/^@/, "") : "")].map((x) => x.toLowerCase()).includes(kanal.toLowerCase()))
      return { xato: "Bu product CRM'ning umumiy kanali — boshqa loyihaga bog'lanmaydi" };
  }
  const men = await tg("getMe", {});
  const a: any = await tg("getChatMember", { chat_id: kanal, user_id: men.id }).catch((e) => ({ xato: (e as Error).message }));
  if (a?.xato || a?.status !== "administrator" || !a?.can_change_info)
    return { xato: `Bot (@${men.username}) bu kanalda admin emas yoki «Kanal ma'lumotini o'zgartirish» huquqi yo'q — egasidan so'ra (xotiraga tur "kerak")${a?.xato ? `: ${a.xato}` : ""}` };
  if (yangiBog) await q(`update brendlar set sozlama = coalesce(sozlama, '{}'::jsonb) || jsonb_build_object('tg_kanal', $2::text) where id = $1`, [bid, kanal]);
  const qilindi: string[] = [];
  if (b.nom) { await tg("setChatTitle", { chat_id: kanal, title: String(b.nom).slice(0, 128) }); qilindi.push(`nom: «${String(b.nom).slice(0, 128)}»`); }
  if (b.tavsif != null) { await tg("setChatDescription", { chat_id: kanal, description: String(b.tavsif).slice(0, 255) }); qilindi.push("tavsif yangilandi"); }
  if (b.rasm_url) {
    const r = await fetch(String(b.rasm_url), { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return { xato: `Rasm yuklanmadi: ${r.status}`, qilindi };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 10 * 1024 * 1024) return { xato: "Rasm 10 MB dan katta", qilindi };
    await tgFayl("setChatPhoto", { chat_id: kanal }, "photo", buf, "kanal.jpg", r.headers.get("content-type") || "image/jpeg");
    qilindi.push("rasm yangilandi");
  }
  if (qilindi.length) {
    await jurnal(bid, `Telegram kanal ${kanal}: ${qilindi.join(", ")}${b.sabab ? ` (${String(b.sabab).slice(0, 200)})` : ""}`);
    await xabar(`📣 <b>${esc(String(br.nom))}</b> · nazoratchi Telegram kanalni yangiladi (${esc(kanal)})\n${esc(qilindi.join("\n"))}`, bid);
  }
  return { ok: true, kanal, bog_landi: yangiBog, qilindi };
}
