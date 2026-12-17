// Avtonom menejer: har kuni ertalab yoqilgan loyihalarni ko'rib chiqadi va kerakli ishni o'zi boshlaydi.
//  - haftalik reja yo'q bo'lsa — Opus'ga reja buyuradi (avtonom rejimda o'zi tasdiqlaydi, kalendarga tushadi)
//  - reja muddati tugagan bo'lsa — reja vs natija tahlili (saboqlar xotiraga)
//  - kalendarda 2 kun ichida ssenariysiz band bo'lsa — Opus'dan ssenariy variantlari
//  - tayyor, lekin joylanmagan videolar va muddati o'tgan bandlar — eslatma
// Kuniga har loyiha uchun Opus chaqiruvlari soni cheklangan (sozlama.menejer_limit, standart 1).
// Post HECH QACHON o'zi joylanmaydi: joylash — egasining bir bosishi (Telegram/ilova).

import { q } from "./db";
import { tg, esc, ILOVA_URL, type Klaviatura } from "./telegram";
import * as X from "./xotira";
import * as R from "./reja";
import * as Z from "./zanjir";
import { agentEta } from "./oqim";
import { hozirToshkent } from "./v2";
import { notionYoz } from "./notionLoyiha";
import { KUN_NOMI, TAHLIL_KUNI } from "./loyihalar";
import * as zernio from "./zernio";
import { davom as avtopilot, videoTahlilBuyurtma, qulf } from "./avtopilot";
import { keyingiOyna, ritmMatn, oynaTolik } from "./ritm";
import { jadvalLoyihalar } from "./jadval";
import * as N from "./nazorat";

const egasi = () => String(process.env.ALLOWED_CHAT_ID || "");
const ilova = (ekran: string) => `${ILOVA_URL.replace(/#.*$/, "")}#${ekran}`;
const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const haftaKuni = (s: string) => ((new Date(s + "T00:00:00Z").getUTCDay() + 6) % 7) + 1; // Du=1 … Ya=7

async function jurnal(brend: number | null, amal: string, matn: string, agentId: number | null = null) {
  await q(`insert into menejer_jurnal (brend_id, sana, amal, matn, agent_id) values ($1, $2, $3, $4, $5)`, [brend, hozirToshkent().sana, amal, matn.slice(0, 1000), agentId]);
}

// Har loyihaning doimiy "Menejer" suhbati: menejer boshlagan ishlar natijasi shu yerga tushadi
export async function suhbat(b: { id: number; nom: string; sozlama: any }): Promise<string> {
  const bor = b.sozlama?.menejer_suhbat;
  if (bor && (await q(`select 1 from chat_suhbat where id = $1`, [bor]).catch(() => [])).length) return bor;
  const id = (await q(`insert into chat_suhbat (nom, brend_id) values ($1, $2) returning id`, [`🤖 Menejer · ${b.nom}`, b.id]))[0].id as string;
  await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('menejer_suhbat', $2::text) where id = $1`, [b.id, id]);
  return id;
}

// Chatga "kutilmoqda" xabari: natija kelganda chat o'zi kartaga aylantiradi (ssenariy tanlovi, reja tasdig'i)
export async function chatgaQoy(sid: string, matn: string, r: any) {
  await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, $3)`,
    [sid, matn, JSON.stringify({ model: "claude-agent", agent_id: r.agent_id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: r.brend_id ?? null, bosqich: r.bosqich, rejim: r.rejim ?? null, menejer: true })]);
  await q(`update chat_suhbat set updated_at = now() where id = $1`, [sid]);
}

export async function holat() {
  await X.jadval();
  const [l, j] = await Promise.all([
    q(`select id, nom, sozlama from brendlar where coalesce((sozlama->>'arxiv')::boolean, false) = false order by id`),
    q(`select j.id, j.brend_id, to_char(j.sana,'YYYY-MM-DD') sana, j.amal, j.matn, j.agent_id, j.created_at from menejer_jurnal j order by j.id desc limit 40`),
  ]);
  return {
    loyihalar: l.map((b: any) => ({ id: b.id, nom: b.nom, menejer: !!b.sozlama?.menejer, limit: b.sozlama?.menejer_limit ?? 1, rejim: b.sozlama?.rejim || "nazorat", suhbat: b.sozlama?.menejer_suhbat || null })),
    jurnal: j,
    vaqt: "har kuni 08:00 (Toshkent); Yakshanba — haftalik tahlil va keyingi hafta rejasi",
  };
}

const KUTILMOQDA = `holat not in ('bajarildi','joylandi','rad','bekor','xato','tasdiq','tasdiqlandi')`;

export async function ishla(o: { brend?: number | null; qolda?: boolean; sinov?: boolean; slot?: boolean } = {}) {
  await X.jadval();
  // To'liq avtonom zanjirlar: tayyor ssenariy/videolarni avval davom ettiramiz (agent chaqiruvi tushib qolgan bo'lsa ham)
  // (oyna ichidan chaqirilganda — avtopilot o'zi chaqirgan, qayta chaqirmaymiz)
  if (!o.sinov && !o.slot) await avtopilot({ majburiy: true }).catch((e) => console.error("avtopilot", e));
  const bugun = hozirToshkent().sana;
  const hk = haftaKuni(bugun);
  const hammasi = await q(`select id, nom, sozlama from brendlar where coalesce((sozlama->>'arxiv')::boolean, false) = false order by id`);
  const l = o.brend ? hammasi.filter((b: any) => b.id === o.brend) : hammasi.filter((b: any) => b.sozlama?.menejer === true);
  const bloklar: string[] = [];
  const kb: Klaviatura = [];
  const natija: any[] = [];

  for (const b of l) {
    const s = b.sozlama || {};
    const limit = Number(s.menejer_limit ?? 1);
    const ishlatilgan = Number((await q(`select count(*)::int n from menejer_jurnal where brend_id = $1 and sana = $2 and agent_id is not null`, [b.id, bugun]))[0]?.n ?? 0);
    // Yakshanba — tahlil kuni: tugagan hafta tahlili + keyingi hafta rejasi (limit +1)
    const yakshanba = hk === TAHLIL_KUNI;
    // To'liq avtonom: strategiya, video tahlili va qayta rejalash uchun kuniga kamida 3 ta Opus ishi
    const toliq = s.rejim === "toliq";
    // To'liq avtonom loyiha ishini faqat o'z ish oynasida qiladi (avtopilot chaqiradi); kundalik cron'da — faqat hisobot
    const oynada = !toliq || Boolean(o.slot) || Boolean(o.qolda && o.brend);
    let byudjet = o.sinov || !oynada ? 0 : Math.max(0, (toliq ? Math.max(limit, 3) : limit) + (yakshanba ? 1 : 0) - ishlatilgan);
    const qatorlar: string[] = [];
    const boshlandi: string[] = [];
    let sid: string | null = null;
    const sh = async () => (sid ??= await suhbat(b));

    // Navbatdagi Opus ishlari (takror buyurtma bo'lmasin)
    const kutilgan = await q(`select id, bosqich, kontent_id from agent_vazifalar where brend_id = $1 and ${KUTILMOQDA} and created_at > now() - interval '3 days'`, [b.id]);
    const kutBosqich = new Set(kutilgan.map((x: any) => x.bosqich));
    const kutKontent = new Set(kutilgan.map((x: any) => x.kontent_id).filter(Boolean));

    // 0) TO'LIQ AVTONOM: har video natijasi tahlili (2026-12-14: eng YANGI tahlilsiz video, joylangandan 24 soat keyin — halqa tez aylansin), yillik/oylik strategiya, maqsad orqada qolsa — qayta rejalash
    if (toliq && !o.sinov) {
      const tv = (await q(`select id from agent_vazifalar where brend_id = $1 and tur = 'video' and holat = 'joylandi' and coalesce(zanjir->>'tahlil', '') = ''
                           and coalesce(((natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (natija->'joylash'->>'sana')::timestamptz) < now() - interval '24 hours'
                           and (natija->'joylash'->>'sana')::timestamptz > now() - interval '21 days' order by id desc limit 1`, [b.id]).catch(() => []))[0];
      if (tv && byudjet > 0) {
        const r: any = await videoTahlilBuyurtma(tv.id, await sh());
        if (!r.xato) { await jurnal(b.id, "video_tahlil", `Video #${tv.id} natijasi tahlili`, r.agent_id); boshlandi.push(`📊 Video #${tv.id} tahlili (#${r.agent_id})`); byudjet--; }
      }
      // Nazoratchi: loyiha holati va RAQOBATCHILAR — HAR KUNI, loyiha oynasida (egasi qarori 2026-11-26; oldin 3 kunda bir)
      await N.jadval();
      const oxN = (await q(`select created_at > now() - interval '20 hours' yaqin from nazorat where brend_id = $1 and tur in ('holat','tekshiruv') order by id desc limit 1`, [b.id]).catch(() => []))[0];
      if (oxN && !oxN.yaqin && byudjet > 0 && !["pauza", "toxtat_taklifi"].includes(String(s.avto_holat || "")) && (await qulf(`nazorat_holat_${b.id}_${bugun}`, 30))) {
        const id = await N.holatBuyurtma(b.id, "holat").catch(() => null);
        if (id) { await jurnal(b.id, "nazorat", "Loyiha holati, raqobatchilar va auditoriya tahlili", id); boshlandi.push(`🔍 Nazoratchi: loyiha holati (#${id})`); byudjet--; }
      }
      if (!kutBosqich.has("reja") && byudjet > 0) {
        const rl0 = (await R.rejalar(b.id)).items;
        const faol = (d: string) => rl0.find((r: any) => r.holat === "faol" && r.davr === d && r.bosh <= bugun && r.oxir >= bugun);
        const oy = faol("oy");
        let st: { davr: string; izoh: string; nom: string } | null = null;
        if (!faol("yil")) st = { davr: "yil", nom: "Yillik strategiya", izoh: "Yillik strategiya: kanalning umumiy maqsadi (raqam bilan), auditoriya portreti, pozitsiya, uslub yo'nalishi, 12 oylik bosqich. Joriy holatdan real o'sish." };
        else if (!oy) st = { davr: "oy", nom: "Oylik reja", izoh: "Oylik reja: yillik maqsadga yo'l — 3–5 o'lchanadigan maqsad va har hafta uchun yo'nalish." };
        else if (oy.holati === "xavf" && Number(oy.vaqt_foiz) >= 30 && Number(oy.vaqt_foiz) <= 85) {
          const yaqin = await q(`select 1 from agent_vazifalar where brend_id = $1 and bosqich = 'reja' and zanjir->>'davr' = 'oy' and created_at > now() - interval '7 days' limit 1`, [b.id]);
          if (!yaqin.length) st = { davr: "oy", nom: "Oylik qayta reja", izoh: `Oylik reja #${oy.id} «${oy.nom}» orqada: vaqt ${oy.vaqt_foiz}%, natija ${oy.umumiy_foiz ?? "?"}%. Sababini top (tur, hook, mavzu, uslub, format, joylash vaqti) va qolgan davr uchun strategiyani o'zgartir — bu reja eskisini almashtiradi.` };
        }
        if (st && (await qulf(`avto_reja_${b.id}_${st.davr}`, 6))) {
          const r: any = await R.rejaBuyurtma({ loyiha: b.id, davr: st.davr, bosh: bugun, suhbat: await sh(), manba: "menejer", izoh: st.izoh });
          if (!r.xato) { await chatgaQoy(await sh(), `🧭 Menejer: ${st.nom.toLowerCase()} tuzilmoqda (#${r.agent_id}) — o'zi tasdiqlanadi.`, r); await jurnal(b.id, "reja", `${st.nom} ${r.bosh}…${r.oxir}`, r.agent_id); boshlandi.push(`🧭 ${st.nom} (#${r.agent_id})`); byudjet--; kutBosqich.add("reja"); }
        }
      }
    }

    // 1) Tugagan reja → tahlil
    const tugagan = (await q(`select id, nom from loyiha_reja where brend_id = $1 and holat = 'faol' and ${yakshanba ? "oxir <= $2" : "oxir < $2"} and tahlil is null order by oxir limit 1`, [b.id, bugun]))[0];
    if (tugagan && byudjet > 0 && !kutBosqich.has("reja_tahlil")) {
      const r: any = await R.rejaTahlil(tugagan.id, await sh());
      if (!r.xato) { await chatgaQoy(await sh(), `📊 Menejer: «${tugagan.nom}» rejasi tugadi — Opus natijani tahlil qilyapti (#${r.agent_id}).`, r); await jurnal(b.id, "tahlil", `Reja #${tugagan.id} tahlili`, r.agent_id); boshlandi.push(`📊 Reja #${tugagan.id} tahlili (#${r.agent_id})`); byudjet--; }
    }

    // 2) Haftalik reja
    const rl = (await R.rejalar(b.id)).items;
    const faolHafta = rl.find((r: any) => r.holat === "faol" && r.davr === "hafta" && r.bosh <= bugun && r.oxir >= bugun);
    let qoralama = rl.find((r: any) => r.holat === "qoralama");
    // To'liq avtonomda menejer rejalari o'zi tasdiqlanadi — qolib ketgan qoralama eskirgan: bekor (aks holda keyingi reja buyurilmaydi)
    if (toliq && qoralama) { await R.rejaHolat(qoralama.id, "bekor").catch(() => {}); qoralama = undefined; }
    const kelasi = rl.find((r: any) => r.davr === "hafta" && r.bosh > bugun && r.holat !== "bekor");
    // Loyiha kuni bor (v3): reja Du–Ya haftasiga tushadi; kun o'tib ketgan bo'lsa yoki Yakshanba — keyingi hafta
    const lk = Number(s.kun) || 0;
    const dushanba = kunQosh(bugun, 1 - hk);
    const kelasiDu = kunQosh(dushanba, 7);
    const kelasiBor = rl.some((r: any) => r.davr === "hafta" && r.bosh >= kelasiDu && r.holat !== "bekor");
    const kerak = lk
      ? (yakshanba ? !kelasiBor : !faolHafta && !kelasi)
      : !faolHafta || (faolHafta.oxir <= kunQosh(bugun, 1) && !kelasi);
    if (qoralama) qatorlar.push(`📝 Reja qoralamasi tasdiqni kutyapti: «${esc(qoralama.nom)}»`);
    else if (kerak && byudjet > 0 && !kutBosqich.has("reja")) {
      const bosh = lk ? (yakshanba || lk < hk ? kelasiDu : dushanba) : faolHafta ? kunQosh(faolHafta.oxir, 1) : bugun;
      const r: any = await R.rejaBuyurtma({ loyiha: b.id, davr: "hafta", bosh, suhbat: await sh(), manba: "menejer" });
      if (!r.xato) { await chatgaQoy(await sh(), `🗓 Menejer: haftalik reja yo'q edi — Opus ${r.bosh}…${r.oxir} rejasini tuzyapti (#${r.agent_id}).${s.rejim === "avtonom" || s.rejim === "toliq" ? " Avtonom rejim: tayyor bo'lgach kalendarga o'zi tushadi." : " Tayyor bo'lgach tasdiqlaysiz."}`, r); await jurnal(b.id, "reja", `Haftalik reja ${r.bosh}…${r.oxir}`, r.agent_id); boshlandi.push(`🗓 Haftalik reja (#${r.agent_id})`); byudjet--; }
    }
    for (const r of rl.filter((x: any) => x.holat === "faol")) {
      const belgi = r.holati === "yaxshi" ? "🟢" : r.holati === "orqada" ? "🟡" : r.holati === "xavf" ? "🔴" : "⚪";
      qatorlar.push(`${belgi} ${r.davr === "hafta" ? "Hafta" : r.davr === "oy" ? "Oy" : "Yil"} rejasi: ${r.umumiy_foiz ?? "?"}% (vaqt ${r.vaqt_foiz}%) · ${r.maqsadlar.slice(0, 3).map((m: any) => `${esc(m.nom)} ${m.hozir ?? "?"}/${m.maqsad}`).join(" · ")}`);
    }

    // 3) Yaqin 2 kundagi ssenariysiz band → Opus ssenariy variantlari
    const yaqin = await q(`select id, nom, to_char(sana,'YYYY-MM-DD') sana, video_turi, uslub, format from kontent_reja where brend_id = $1 and holat = 'goya' and sana between $2 and $3 order by sana limit 5`, [b.id, bugun, kunQosh(bugun, 2)]);
    const navbatdagi = yaqin.find((k: any) => !kutKontent.has(k.id));
    // To'liq avtonomda ssenariyni avtopilot oyna ichida buyuradi (ritm: RITM_MATN)
    if (navbatdagi && byudjet > 0 && !toliq) {
      const r: any = await Z.ssenariyBuyurtma({ loyiha: b.id, kontent_id: navbatdagi.id, mavzu: navbatdagi.nom, tur: navbatdagi.video_turi || null, uslub: navbatdagi.uslub || null, format: navbatdagi.format || null, suhbat: await sh() });
      if (!r.xato) { await chatgaQoy(await sh(), `📝 Menejer: «${navbatdagi.nom}» (${navbatdagi.sana}) uchun Opus ssenariy variantlarini yozyapti (#${r.agent_id}). Tanlaysiz — keyin video.`, r); await jurnal(b.id, "ssenariy", `${navbatdagi.sana} ${navbatdagi.nom}`, r.agent_id); boshlandi.push(`📝 Ssenariy: ${esc(navbatdagi.nom)} (#${r.agent_id})`); byudjet--; }
    }
    if (yaqin.length > (navbatdagi && boshlandi.some((x) => x.startsWith("📝")) ? 1 : 0)) qatorlar.push(`📅 2 kun ichida ${yaqin.length} ta band (ssenariysiz)`);

    // 4) Muddati o'tganlar va joylanmagan videolar
    const otgan = Number((await q(`select count(*)::int n from kontent_reja where brend_id = $1 and holat in ('goya','ssenariy','ishlab_chiqarish') and sana < $2`, [b.id, bugun]))[0]?.n ?? 0);
    if (otgan) qatorlar.push(`⚠️ Muddati o'tgan ${otgan} ta band — kalendarda ko'chiring yoki bekor qiling`);
    const tayyor = await q(`select id from agent_vazifalar where brend_id = $1 and tur = 'video' and holat = 'bajarildi' and created_at > now() - interval '14 days' order by id desc limit 5`, [b.id]);
    if (tayyor.length) qatorlar.push(`🎬 Joylashni kutayotgan video: ${tayyor.map((x: any) => "#" + x.id).join(", ")}`);
    const bugungi = await q(`select nom, holat from kontent_reja where brend_id = $1 and sana = $2 and holat <> 'bekor'`, [b.id, bugun]);
    if (bugungi.length) qatorlar.push(`☀️ Bugun: ${bugungi.map((x: any) => `${esc(x.nom)} (${x.holat})`).join("; ")}`);

    if (lk && lk === hk) qatorlar.unshift(`🎯 Bugun shu loyihaning kuni — video ${s.vaqt || "20:00"} da chiqishi kerak`);
    if (yakshanba && !o.sinov) {
      const st: any = await zernio.loyihaStat(b.id, 7).catch(() => null);
      const j = st?.jami || {};
      const p = st?.oldingi || {};
      const farq = (x: any, y: any) => (x != null && y ? ` (${x >= y ? "+" : ""}${Math.round(((x - y) / y) * 100)}%)` : "");
      if (st) qatorlar.unshift(`📈 7 kun: ${j.views ?? 0} ko'rish${farq(j.views, p.views)} · ${j.likes ?? 0} layk · ${j.comments ?? 0} izoh${st.obunachi?.current != null ? ` · obunachi ${st.obunachi.current}` : ""}`);
    }
    if (!boshlandi.length && !qatorlar.length) qatorlar.push("✅ Hammasi joyida — yangi ish kerak emas");
    if (!o.sinov && byudjet === 0 && limit > 0 && !boshlandi.length) qatorlar.push(`<i>Bugungi Opus limiti (${limit}) tugagan</i>`);
    if (!o.sinov) await jurnal(b.id, "tekshiruv", [...boshlandi, ...qatorlar].join(" | ").replace(/<[^>]+>/g, ""));
    bloklar.push(`📁 <b>${esc(b.nom)}</b>${s.rejim === "toliq" ? " · 🤖 to'liq avtonom" : s.rejim === "avtonom" ? " · avtonom" : ""}\n${[...boshlandi.map((x) => "▶️ " + x), ...qatorlar].join("\n")}`);
    const tug = [{ text: `📁 ${b.nom}`, web_app: { url: ilova(`/loyiha/${b.id}`) } }];
    if (sid || s.menejer_suhbat) tug.push({ text: "💬 Menejer chati", web_app: { url: ilova(`/chat/${sid || s.menejer_suhbat}`) } });
    kb.push(tug);
    // Notion ko'zgusi: loyiha sahifasi yangilanadi (xato bo'lsa — menejer to'xtamaydi)
    const nt = o.sinov ? null : await notionYoz(b.id).catch((e) => ({ xato: (e as Error).message }));
    natija.push({ brend_id: b.id, nom: b.nom, boshlandi, qatorlar, suhbat: sid || s.menejer_suhbat || null, notion: nt });
  }

  if (!l.length) return { ok: true, loyihalar: [], izoh: "Menejer hech bir loyihada yoqilmagan" };
  if (egasi() && !o.sinov) {
    const sarlavha = hk === TAHLIL_KUNI ? `📊 <b>Yakshanba — haftalik tahlil · ${bugun}</b>\nHar loyiha: hafta natijasi tahlili va keyingi hafta rejasi (tasdiqlaysiz).` : `🤖 <b>Menejer · ${bugun} · ${KUN_NOMI[hk]}</b>`;
    const toliq = l.some((b: any) => b.sozlama?.rejim === "toliq");
    const matn = `${sarlavha}\n\n${bloklar.join("\n\n")}\n\n<i>${toliq ? "🤖 To'liq avtonom loyihalarda video o'zi joylanadi; qolganlarida — siz bosganda." : "Post faqat siz bosganda chiqadi."}</i>`.slice(0, 4000);
    await tg("sendMessage", { chat_id: egasi(), text: matn, parse_mode: "HTML", reply_markup: { inline_keyboard: kb.slice(0, 8) } }).catch((e) => console.error("menejer tg", e));
  }
  return { ok: true, loyihalar: natija };
}

// To'liq avtonom yoqilganda (egasi qarori, 2026-11-23): darhol boshlang'ich audit — kanal holati, kelajagi va 1 haftalik reja.
// Reja o'zi tasdiqlanadi (toliq + manba menejer), bandlar kalendarga tushadi, avtopilot yaqin bandni darhol ishga tushiradi.
export async function boshlash(brendId: number, o: { yonalish?: string | null; majburiy?: boolean } = {}) {
  await X.jadval();
  const b = (await q(`select id, nom, sozlama from brendlar where id = $1`, [brendId]))[0];
  if (!b) return { xato: "Loyiha topilmadi" };
  // Qayta-qayta yoqib o'chirilsa — 12 soat ichida ikkinchi audit buyurilmaydi
  const bor = (await q(`select id from agent_vazifalar where brend_id = $1 and bosqich = 'reja' and zanjir->>'audit' = 'true' and created_at > now() - interval '12 hours' and holat <> 'xato' order by id desc limit 1`, [brendId]))[0];
  if (bor && !o.majburiy) return { agent_id: bor.id, allaqachon: true };
  const sid = await suhbat(b);
  const ko = keyingiOyna(brendId, await jadvalLoyihalar().catch(() => []));
  const oynaM = ko ? oynaTolik(ko) : "Boshqaruv → Jadval bo'yicha";
  const ritmM = ritmMatn(b.sozlama);
  const r: any = await R.rejaBuyurtma({ loyiha: brendId, davr: "hafta", bosh: hozirToshkent().sana, suhbat: sid, manba: "menejer", audit: true,
    ...(o.yonalish ? { izoh: `YANGI KONTENT YO'NALISHI (nazoratchi qarori, egasi akkauntni tayyorladi): ${o.yonalish}. Yillik, oylik va haftalik rejani shu yo'nalishda QAYTADAN tuz; eski yo'nalishdagi g'oyalarni davom ettirma.` } : {}) });
  if (r.xato) return r;
  await chatgaQoy(sid, `🤖 To'liq avtonom yoqildi. Opus avval kanal holati va kelajagini ko'rib chiqadi, keyin 1 haftalik reja tuzadi (#${r.agent_id}). Reja o'zi tasdiqlanib kalendarga tushadi va shu bo'yicha ish boshlanadi. Ritm: ${ritmM}, ish oynasi — ${oynaM}.`, r);
  await jurnal(brendId, "audit", `Boshlang'ich audit va haftalik reja ${r.bosh}…${r.oxir}`, r.agent_id);
  if (egasi()) await tg("sendMessage", { chat_id: egasi(), parse_mode: "HTML", text: `🤖 <b>${esc(b.nom)}</b> · to'liq avtonom yoqildi\nOpus kanal holati va kelajagini ko'rib chiqib, ${r.bosh}…${r.oxir} rejasini tuzyapti (#${r.agent_id}). Keyin shu reja bo'yicha o'zi ishlaydi: ${ritmM}, ish oynasi ${oynaM}.`, reply_markup: { inline_keyboard: [[{ text: "💬 Menejer chati", web_app: { url: ilova(`/chat/${sid}`) } }, { text: "⏸ O'chirish", web_app: { url: ilova(`/l/${brendId}`) } }]] } }).catch((e) => console.error("boshlash tg", e));
  return { agent_id: r.agent_id, suhbat: sid, bosh: r.bosh, oxir: r.oxir };
}

// Ilovadan (loyiha sahifasi) buyurilgan ish: natija loyihaning menejer chatiga tushadi
export async function loyihaChatiga(brendId: number, matn: string, r: any) {
  const b = (await q(`select id, nom, sozlama from brendlar where id = $1`, [brendId]))[0];
  if (!b || !r?.agent_id) return null;
  const sid = await suhbat(b);
  await chatgaQoy(sid, matn, r);
  await q(`update agent_vazifalar set suhbat_id = $2 where id = $1 and suhbat_id is null`, [r.agent_id, sid]).catch(() => {});
  return sid;
}
