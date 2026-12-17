import { APP_URL } from "./url";
// Loyiha rejalari: haftalik / oylik / yillik maqsadlar → kalendar → progress → tahlil.
// Rejani Opus tuzadi (xotira + statistika + trendlar asosida), egasi tasdiqlasa bandlar kalendarga tushadi.

import { q } from "./db";
import * as X from "./xotira";
import * as zernio from "./zernio";
import { navbat, brendTop, rejimOl } from "./zanjir";
import { kutishMatni } from "./chaqir";
import { hozirToshkent } from "./v2";
import { formatOl, formatTaxmin } from "./format";
import { turOl, turlarRoyxati, yoqilganTurlar, USTUNLAR, TUR_MAP } from "./turlar";
import { uslubOl, USLUB_MAP, yoqilganUslublar, uslublarRoyxati } from "./uslublar";
import { KUN_NOMI, pasportQator } from "./loyihalar";
import { davrIshlari, jlDan, chastotaMatn, chastotaHafta } from "./ritm";
import { OCHIRISH_HUQUQ } from "./ochirish";

export type Davr = "hafta" | "oy" | "yil";
const DAVR_NOMI: Record<Davr, string> = { hafta: "haftalik", oy: "oylik", yil: "yillik" };
const API = `${APP_URL}/api/os`;
const agentApi = (misol: string) => `curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" -d '${misol}'`;

const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const sanami = (s: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));

export function davrOraliq(davr: Davr, bosh?: string | null) {
  const b = sanami(bosh) ? String(bosh) : hozirToshkent().sana;
  const n = davr === "hafta" ? 6 : davr === "oy" ? 29 : 364;
  return { bosh: b, oxir: kunQosh(b, n) };
}

// ---------- 1. Opus'ga reja buyurtmasi ----------
export async function rejaBuyurtma(a: { loyiha?: unknown; davr?: unknown; bosh?: string | null; izoh?: string; suhbat?: string | null; manba?: string; audit?: boolean; almashtir?: boolean }) {
  const b = await brendTop(a.loyiha as any);
  if (!b) { const l = await zernio.brendlar(); return { xato: `Qaysi loyiha uchun reja? ${l.map((x) => x.nom).join(", ")}` }; }
  const davr: Davr = (["hafta", "oy", "yil"] as const).includes(a.davr as any) ? (a.davr as Davr) : "hafta";
  const { bosh, oxir } = davrOraliq(davr, a.bosh);
  const rejim = await rejimOl(b.id);
  if (a.izoh && a.manba !== "menejer") await X.yoz(b.id, "fikr", `Reja so'rovi (${DAVR_NOMI[davr]}): ${a.izoh}`, "chat");
  const soz = (await X.profilOl(b.id)).sozlama;
  const yoqilgan = yoqilganTurlar(soz), yoqilganU = yoqilganUslublar(soz);
  const [kontekst, oldingi] = await Promise.all([
    X.kontekst(b.id),
    q(`select id, davr, nom, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir, holat, maqsadlar, left(coalesce(tahlil,''), 800) tahlil from loyiha_reja where brend_id = $1 and holat in ('faol','tugadi') order by bosh desc limit 3`, [b.id]),
  ]);
  const old = oldingi.length ? oldingi.map((r: any) => `- #${r.id} ${r.davr} ${r.bosh}…${r.oxir} (${r.holat}) «${r.nom}»: ${(r.maqsadlar || []).map((m: any) => `${m.nom} ${m.maqsad}${m.birlik || ""}`).join("; ")}${r.tahlil ? `\n  Tahlil: ${r.tahlil}` : ""}`).join("\n") : "(oldingi reja yo'q)";
  // v3: haftasiga 1 video loyiha kunida (Du–Sha), Yakshanba — tahlil
  const kun = Number(soz?.kun) || 0;
  const kunSana = kun >= 1 && kun <= 6 ? Array.from({ length: davr === "hafta" ? 7 : 0 }, (_, i) => kunQosh(bosh, i)).find((d) => ((new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7) + 1 === kun) ?? null : null;
  const plat: string[] = Array.isArray(soz?.platformalar) && soz.platformalar.length ? soz.platformalar.map(String) : ["youtube", "instagram"];
  // To'liq avtonom ritm (RITM_MATN) — loyiha oynasi kunlarida
  // Jadval v6: kunlar va vaqtlar egasining «Boshqaruv → Jadval» sozlamasidan (chastota, joylash vaqti)
  const jl = jlDan({ id: b.id, nom: b.nom, sozlama: soz }, bosh);
  const ritmIsh = rejim === "toliq" && davr === "hafta" ? davrIshlari(bosh, oxir, jl) : null;
  const ritmKunlar = ritmIsh ? ritmIsh.flatMap((x) => x.vaqtlar.map((v) => `${x.sana} ${v}`)) : null;
  const bandSoni = ritmKunlar ? `AYNAN ${ritmKunlar.length} ta video — sana va joylash vaqti (Toshkent): ${ritmKunlar.join(", ") || "bu haftada yo'q"} (ritm: ${chastotaMatn(jl.chastota)} — egasi «Boshqaruv → Jadval» da belgilagan); mavzu, tur va formatlar xilma-xil` : davr === "hafta"
    ? (kunSana ? `AYNAN 1 ta video — sana ${kunSana} (${KUN_NOMI[kun]}), joylash ${soz.vaqt || "20:00"} Toshkent vaqti (egasi qarori: har loyihaga haftasiga 1 video, Yakshanba — tahlil kuni)` : kun ? `0 ta (bu haftada ${KUN_NOMI[kun]} oraliqqa tushmadi) — faqat maqsadlar` : "3–7 ta (har biri aniq sana bilan)")
    : davr === "oy" ? (rejim === "toliq" ? "4–5 ta HAFTALIK YO'NALISH (har hafta dushanbasi sanasi bilan, turi \"yonalish\"; kalendarga tushmaydi — haftalik rejalar shundan tuziladi)" : kun ? `har haftaga 1 ta — har ${KUN_NOMI[kun]}, aniq sanalar bilan` : "8–20 ta (haftasiga 2–5 ta, aniq sanalar bilan)") : "12 ta oylik bosqich (turi \"bosqich\", sana = oy boshi)";
  let manbaQ = "";
  if (soz?.tarjima_manba) {
    const m = (await q(`select id, nom from brendlar where sozlama->>'bilim' = $1 limit 1`, [soz.tarjima_manba]))[0];
    if (m) manbaQ = `\nTARJIMA LOYIHASI: «${b.nom}» — «${m.nom}» (brend_id ${m.id}) videolarining o'zbekcha versiyasi. Har band = «${m.nom}»ning shu yoki oldingi haftadagi videosi mavzusi (o'sha loyihaning kalendari/rejasidan ol), nomi o'zbekcha; izohda "manba: <inglizcha nom>". Yangi mavzu o'ylab topma — mahalliy misollar (so'm, ShNK/QMQ, iqlim, grunt) ssenariyda qo'shiladi.`;
  }
  // Boshlang'ich audit (to'liq avtonom yoqilganda): avval kanal holati va kelajagi, keyin reja; shu haftadagi eski bandlar o'rniga
  let auditQ = "";
  if (a.almashtir && !a.audit) {
    const mavjud = await q(`select to_char(sana,'YYYY-MM-DD') sana, nom, holat from kontent_reja where brend_id = $1 and holat <> 'bekor' and coalesce(turi,'video') = 'video' and sana between $2 and $3 order by sana`, [b.id, bosh, oxir]).catch(() => []);
    auditQ = `
QAYTA REJALASH (shu haftani almashtiradi). KALENDARDAGI MAVJUD BANDLAR (${bosh} … ${oxir}): ${mavjud.length ? mavjud.map((x: any) => `${x.sana} «${x.nom}» (${x.holat})`).join("; ") : "yo'q"}.
- holati "chiqdi" yoki "tayyor" bo'lganlar — allaqachon yasalgan/rejalangan: o'sha sanaga YANGI video qo'yma (bandlar ro'yxatidan shu sanani chiqar).
- holati "goya" bo'lganlar bekor qilinadi — yaxshilarini yangi rejaga qayta kirit.`;
  }
  if (a.audit) {
    const mavjud = await q(`select to_char(sana,'YYYY-MM-DD') sana, nom, format, video_turi from kontent_reja where brend_id = $1 and holat = 'goya' and sana between $2 and $3 order by sana`, [b.id, bosh, oxir]).catch(() => []);
    auditQ = `
BOSHLANG'ICH AUDIT — egasi «To'liq avtonom» rejimni yoqdi: bundan keyin bu loyiha egasisiz ishlaydi (variant tanlash va joylash ham avtomatik). Shuning uchun rejadan OLDIN kanalni to'liq ko'rib chiq:
A. KANAL HOLATI — Zernio (shu loyiha akkauntlari): obunachilar va o'zgarishi, 28 kunlik ko'rishlar, eng yaxshi va eng yomon 3 tadan post va SABABI (mavzu, hook, uzunlik, tur, vaqt), qaysi platforma yaxshiroq, eng yaxshi joylash vaqti. Ma'lumot bo'lmasa — «ma'lumot yo'q» de, raqam to'qima.
B. KELAJAK (1–3 oy) — kanal qayerga ketishi kerak: nimani ko'paytirish, nimani to'xtatish, qaysi turlar va mavzular o'sish beradi, real o'sish maqsadi (raqam bilan). Raqobatchi va trendlarni WebSearch bilan tekshir.
C. Shu ikkisidan kelib chiqib ${DAVR_NOMI[davr]} reja (pastdagi VAZIFA). Reja audit xulosasiga bog'langan bo'lsin.
D. Audit xulosasini xotiraga yoz (tur "saboq" — nima ishlaydi/ishlamaydi; tur "trend"; tur "qoida" — kelajak yo'nalishi 1–2 qator).
E. SHU VAZIFADA UCH REJA SAQLA (har biri alohida rejaYoz, bir xil agent_id; hammasi o'zi tasdiqlanadi):
   1) davr "yil" (bosh ${bosh}, oxir ${kunQosh(bosh, 364)}): kanalning UMUMIY MAQSADI (raqam bilan), auditoriya portreti (kim, yoshi, qayerda, nimani qidiradi), pozitsiya (nimasi bilan boshqalardan farq qiladi), uslub yo'nalishi; maqsadlar 3–5 ta; bandlar — 12 ta oylik bosqich (turi "bosqich", sana = oy boshi).
   2) davr "oy" (bosh ${bosh}, oxir ${kunQosh(bosh, 29)}): oylik maqsadlar 3–5 ta (yillik maqsadga yo'l); bandlar — 4–5 ta haftalik yo'nalish (turi "yonalish", sana = hafta boshi).
   3) davr "hafta" — pastdagi VAZIFA.
   Oylik va yillik rejalar kalendarga tushmaydi — ular strategiya; kalendarga faqat haftalik video bandlari tushadi.
F. Loyiha profilini yangila: ${agentApi(`{"action":"profilYoz","brend_id":${b.id},"profil":{"auditoriya":"<portret>","maqsad":"<yillik maqsad>","uslub":"<asosiy uslub>","ishlagan":"<...>","ishlamagan":"<...>","chastota":"<haftasiga N>"}}`)}
KALENDARDAGI MAVJUD BANDLAR (${bosh} … ${oxir}): ${mavjud.length ? mavjud.map((x: any) => `${x.sana} «${x.nom}»${x.format ? ` (${x.format})` : ""}`).join("; ") : "yo'q"} — reja tasdiqlanganda ular BEKOR qilinadi; yaxshilarini yangi rejaga qayta kirit (haftalik bandlar soni qoidasi baribir amal qiladi).
NATIJA "matn" tartibi: "### Kanal holati" → "### Kelajak (1–3 oy)" → "### Maqsadlar" → "### Reja" → "### Xavflar".`;
  }
  // To'liq avtonom: agent loyiha boshqaruvchisi — maqsadga yetilmasa strategiyani o'zi o'zgartiradi, uslubni tasdiqlangan kutubxonadan almashtiradi
  const toliqQ = rejim === "toliq" ? `
TO'LIQ AVTONOM — egasi aralashmaydi, sen shu kanalning boshqaruvchisisan:
- OLDINGI REJALAR maqsadiga yetilmagan bo'lsa — aniq sababini top (mavzu, hook, video turi, uslub, uzunlik, joylash vaqti) va bu rejada strategiyani O'ZGARTIR; ishlamagan narsani takrorlama. Bu rejaning "matn"ida «Oldingi rejadan saboq» bo'limi bo'lsin.
- Faol yillik va oylik reja (LOYIHA KONTEKSTI → Faol rejalar) bo'lsa — bu reja ularga bo'ysunsin va maqsadga yaqinlashtirsin.
- RITM (egasi «Boshqaruv → Jadval» da belgilaydi): ${chastotaMatn(jlDan({ id: b.id, sozlama: soz }, bosh).chastota)} (${chastotaHafta(jlDan({ id: b.id, sozlama: soz }, bosh).chastota)}) — maqsadlarni shu hajmga mos qo'y; ritmni o'zing o'zgartirma.
- VIZUAL USLUB va OVOZ (egasi qarori, 2026-11-24): loyihaning TASDIQLANGAN uslubi (bilim/uslub-v3.md) — palitra, shrift, grafik tili va ovoz o'zgarmaydi; boshqa uslubga o'tishni rejalashtirma. Rejada — shu uslub ichidagi YO'NALISH: qaysi kompozitsiya, kamera va montaj texnikalari sinaladi (saboqlarga qarab).
- Auditoriya yig'ilmayapti (2+ hafta o'sish yo'q yoki ko'rishlar kanal o'rtachasidan past) bo'lsa — video turi, format yoki mavzu yo'nalishini BOSQICHMA-BOSQICH almashtir (vizual uslub va ovoz — faqat egasi qarori bilan; o'rniga «kerak» yoz): bir haftada bitta katta o'zgarish, keyin natijani o'lcha.
- Egasi «Avtonom agent» panelida sening niyatlaringni ko'radi: shu davrda nimani o'zgartirmoqchisan — tur "niyat" (teg bilan: [vizual] [ovoz] [uslub] [hook] [mavzu] [format] [vaqt]; nimani, qachon, nega), yetishmayotgan narsa — tur "kerak": ${agentApi(`{"action":"xotiraYoz","brend_id":${b.id},"yozuvlar":[{"tur":"niyat","matn":"[uslub] ..."},{"tur":"kerak","matn":"..."}]}`)}
- Yangi strategiya kalendardagi eski bandlarni (takror, eskirgan, yangi yo'nalishga mos kelmaydigan) yoki eski demo videolarni ortiqcha qilsa — o'zing o'chirmaysan, egasidan so'raysan:
${OCHIRISH_HUQUQ(b.id, "avtonom")}` : "";
  const buyruq = `Studiya OS chatidan REJA: «${b.nom}» uchun ${DAVR_NOMI[davr]} reja (${bosh} … ${oxir})${a.audit ? " — boshlang'ich audit bilan" : ""}
Loyiha: ${b.nom} (brend_id ${b.id}) · Davr: ${davr} · Rejim: ${rejim}${a.izoh ? `\n${a.manba === "menejer" ? "Menejer vazifasi" : "Egasining talabi"}: ${a.izoh}` : ""}${manbaQ}
${pasportQator(soz)}${toliqQ}${auditQ}

VAZIFA (faqat Opus): shu loyihaning ${DAVR_NOMI[davr]} kontent va o'sish rejasini tuz. Boshqa loyihalarning uslubi/auditoriyasini ARALASHTIRMA — faqat shu loyiha.
1. Pastdagi LOYIHA KONTEKSTI va OLDINGI REJALARni o'qi: nima ishlagan, nima ishlamagan, joriy ko'rsatkichlar (28 kun), auditoriya, til.
1a. Loyiha brendbukini o'qi (yo'nalish, AUDITORIYA savollari, kontent ustunlari, mavzular banki): curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=loyihalar/${soz.bilim || "<loyiha>"}/brendbuk.md" — har band mavzusi shu auditoriya o'zi izlaydigan aniq savol bo'lsin (ssenariy-v3 8-qoida).
1b. TALAB KARTALARI (ssenariy-v3 §0, 2026-11-30): curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=loyihalar/talab-kartalari.md" — to'liq video bandlari FAQAT shu loyiha kartalaridan (band izohiga karta raqami: «T-1 · …») yoki kamida 2 ta mustaqil dalil bilan (izohga havola va raqam). Kartadagi «faqat hook sinovi» mavzulari to'liq video bandi bo'lmaydi. Kuchsiz turlar (mashhur bino tarixi, xorij qiziqishi, quruq ogohlantirish, alohida qoida/ball fakti, «mif va haqiqat») — band bo'lmaydi. Uzunlik va tur — ssenariy-v3 §6. Yo'nalishdan tashqari mavzu (masalan Texnika — buyum tanlash o'rniga ta'mir smetasi, rozetka, plitka) — band bo'lmaydi.
2. WebSearch bilan shu nisha bo'yicha hozirgi trend va raqobatchilarni tekshir (oxirgi 2–4 hafta). Raqam to'qima.
3. 3–5 ta O'LCHANADIGAN maqsad qo'y — real, joriy ko'rsatkichdan kelib chiqib (masalan 28 kunda 33k ko'rish bo'lsa, haftaga 12k real; 100k emas). kpi turlari:
   "post" — chiqqan postlar soni; "korish" — davrdagi postlar ko'rishlari yig'indisi; "video" — tayyorlangan videolar; "obunachi" — yangi obunachilar; "boshqa" — qo'lda kuzatiladi.
4. Bandlar — kalendarga tushadigan ishlar: ${bandSoni}. Har band: aniq mavzu (umumiy «video» emas), video turi ("tur" — pastdagi VIDEO TURLARIdan id), format — "shorts" (9:16, ≤60 s → YouTube Shorts + Instagram) yoki "uzun" (16:9, 5–8 daq → faqat YouTube; faqat uzunni qo'llaydigan turlar), platformalar — FAQAT shu loyihaniki: ${plat.join(", ")}; hook/burchak g'oyasi.
   Turlarni ARALASHTIR: bitta turdan ketma-ket 2 tadan ko'p qo'yma; «Turlar bo'yicha natija»da yaxshi ishlagan turlarga ko'proq, sinalmagan 1 turga 1 ta sinov bandi. Ustunlar: ${Object.values(USTUNLAR).join(", ")}.
   VIDEO TURLARI${yoqilgan.length ? " (egasi shu loyihada yoqqanlari)" : ""}:
${turlarRoyxati(yoqilgan)}
   Vizual ("uslub"): "real" — real media (haqiqiy surat/video, brendbuk §4) — STANDART; egasi 2D so'ragan bo'lsa — "aralash" (2D, videoda 3–5 uslub) yoki bitta 2D uslub id. 2D da: standart "aralash" — video ichida 3–5 uslub (sahnaga mos, Opus ssenariyda tanlaydi); faqat aniq sabab bo'lsa bitta uslub id. Uslub formatni qo'llashi shart. VIZUAL USLUBLAR${yoqilganU.length ? " (egasi yoqqanlari)" : ""}:
${uslublarRoyxati(yoqilganU)}
5. Rejani saqla (shart):
   ${agentApi(`{"action":"rejaYoz","brend_id":${b.id},"agent_id":<shu vazifa id>,"davr":"${davr}","bosh":"${bosh}","oxir":"${oxir}","nom":"<qisqa nom>","matn":"<markdown: strategiya, nega shunday, haftalar bo'yicha yo'nalish, xavflar>","maqsadlar":[{"nom":"Haftalik ko'rish","kpi":"korish","maqsad":12000,"birlik":" ko'rish","izoh":"nega"}],"bandlar":[{"sana":"${kunSana || bosh}","nom":"<mavzu>","turi":"video","tur":"<video turi id>","uslub":"<uslub id>","format":"shorts|uzun","platformalar":${JSON.stringify(plat)},"izoh":"hook / burchak"}]}`)}
   Javobida {"id":..} keladi — reja ID.
6. Xotiraga trend va xulosalarni yoz: ${agentApi(`{"action":"xotiraYoz","brend_id":${b.id},"yozuvlar":[{"tur":"trend","matn":"<sana> — <trend, manba>"}]}`)}

${rejim === "toliq" ? `TO'LIQ AVTONOM: rejaYoz rejani o'zi tasdiqlaydi; natija yuborilgandan KEYIN ishni boshlat: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)\n` : ""}NATIJA — {"amal":"natija","id":<shu vazifa>, "matn": markdown ("### Holat" 2–4 qator raqamlar bilan → "### Maqsadlar" ro'yxat → "### Reja" bandlar qisqa → "### Xavflar"), "qisqa": 2 qator, "reja_id": <rejaYoz qaytargan id>, "takliflar": []}.
Ssenariy yoki video BOSHLAMA — reja egasi tasdiqlagandan keyin bandlar kalendarga tushadi va har biri alohida ishlanadi.

--- OLDINGI REJALAR ---
${old}

--- LOYIHA KONTEKSTI (${hozirToshkent().sana}) ---
${kontekst}`;
  const id = await navbat({ tur: "tahlil", bosqich: "reja", buyruq, brend: b.id, rejim, suhbat: a.suhbat, taxmin: 15, zanjir: { davr, bosh, oxir, manba: a.manba || "chat", ...(a.audit ? { audit: true } : {}), ...(a.almashtir ? { almashtir: true } : {}) } });
  return { agent_id: id, brend_id: b.id, loyiha: b.nom, davr, bosh, oxir, bosqich: "reja", ...kutishMatni("matn") };
}

// ---------- 2. Agent rejani yozadi ----------
const KPI = ["post", "korish", "video", "obunachi", "boshqa"];
export async function rejaYoz(x: any) {
  await X.jadval();
  const brend = Number(x.brend_id);
  if (!brend) throw new Error("brend_id kerak");
  const davr: Davr = (["hafta", "oy", "yil"] as const).includes(x.davr) ? x.davr : "hafta";
  const o = davrOraliq(davr, x.bosh);
  const bosh = sanami(x.bosh) ? String(x.bosh) : o.bosh;
  const oxir = sanami(x.oxir) ? String(x.oxir) : o.oxir;
  const maqsadlar = (Array.isArray(x.maqsadlar) ? x.maqsadlar : []).slice(0, 8).map((m: any) => ({
    nom: String(m.nom || "").slice(0, 120), kpi: KPI.includes(m.kpi) ? m.kpi : "boshqa", maqsad: Number(m.maqsad) || 0,
    birlik: String(m.birlik || "").slice(0, 30), izoh: String(m.izoh || "").slice(0, 300), hozir: m.hozir != null ? Number(m.hozir) : undefined,
  })).filter((m: any) => m.nom);
  const bandlar = (Array.isArray(x.bandlar) ? x.bandlar : []).slice(0, 60).map((b: any) => ({
    sana: sanami(b.sana) ? b.sana : null, nom: String(b.nom || "").slice(0, 200), turi: String(b.turi || "video").slice(0, 30),
    platformalar: (Array.isArray(b.platformalar) ? b.platformalar : []).map(String).slice(0, 6), izoh: String(b.izoh || "").slice(0, 600),
    format: formatOl(b.format) ?? formatTaxmin(b.nom, b.izoh),
    tur: turOl(b.tur ?? b.video_turi)?.id ?? null,
    uslub: String(b.uslub) === "aralash" ? "aralash" : uslubOl(b.uslub)?.id ?? null,
  })).filter((b: any) => b.nom);
  const nom = String(x.nom || `${DAVR_NOMI[davr]} reja`).slice(0, 160);
  const matn = String(x.matn || "").slice(0, 20000);
  if (x.id) {
    const r = await q(`update loyiha_reja set nom = $2, matn = $3, maqsadlar = $4, bandlar = $5, bosh = $6, oxir = $7, updated_at = now() where id = $1 and brend_id = $8 and holat = 'qoralama' returning id`, [Number(x.id), nom, matn, JSON.stringify(maqsadlar), JSON.stringify(bandlar), bosh, oxir, brend]);
    if (!r.length) throw new Error("Faqat qoralama rejani o'zgartirish mumkin");
    return { id: r[0].id };
  }
  const aid = x.agent_id ? Number(x.agent_id) : null;
  // Bir vazifa — bitta reja: agent qayta yozsa, qoralamasi yangilanadi
  if (aid) {
    // Bitta vazifa bir nechta davr rejasini yozishi mumkin (to'liq avtonom auditi: yil + oy + hafta)
    const bor = (await q(`select id from loyiha_reja where agent_id = $1 and holat = 'qoralama' and davr = $2 limit 1`, [aid, davr]))[0];
    if (bor) return rejaYoz({ ...x, id: bor.id, agent_id: null });
  }
  const r = await q(`insert into loyiha_reja (brend_id, davr, bosh, oxir, nom, matn, maqsadlar, bandlar, agent_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
    [brend, davr, bosh, oxir, nom, matn, JSON.stringify(maqsadlar), JSON.stringify(bandlar), aid]);
  const id = r[0].id as number;
  // Menejer avtonom rejimda buyurtma qilgan reja — o'zi tasdiqlanadi (kalendarga tushadi). Post baribir egasining bosishi bilan.
  let avto = false;
  if (aid) {
    const v = (await q(`select rejim, zanjir from agent_vazifalar where id = $1`, [aid]))[0];
    if ((v?.rejim === "avtonom" || v?.rejim === "toliq") && v?.zanjir?.manba === "menejer") { await rejaTasdiq(id); avto = true; }
  }
  return { id, bandlar: bandlar.length, maqsadlar: maqsadlar.length, avto_tasdiq: avto };
}

// ---------- 3. Progress ----------
export async function progress(r: any) {
  const bugun = hozirToshkent().sana;
  const bosh = String(r.bosh), oxir = String(r.oxir);
  const tugash = bugun < oxir ? bugun : oxir;
  const [post, video, bandlar] = await Promise.all([
    zernio.davrPostlari(r.brend_id, bosh, tugash).catch(() => null),
    q(`select count(*)::int n from agent_vazifalar where brend_id = $1 and tur = 'video' and holat in ('bajarildi','joylandi','tasdiq','tasdiqlandi') and created_at::date between $2 and $3`, [r.brend_id, bosh, tugash]).then((x) => x[0]?.n ?? 0).catch(() => 0),
    q(`select id, nom, turi, holat, to_char(sana,'YYYY-MM-DD') sana, media_url, platformalar from kontent_reja where reja_id = $1 order by sana nulls last`, [r.id]),
  ]);
  const chiqqanBand = bandlar.filter((x: any) => x.holat === "chiqdi").length;
  const maqsadlar = (r.maqsadlar || []).map((m: any) => {
    let hozir: number | null = m.hozir ?? null;
    if (m.kpi === "post") hozir = post ? post.soni : chiqqanBand;
    else if (m.kpi === "korish") hozir = post ? post.korish : null;
    else if (m.kpi === "video") hozir = video;
    const foiz = m.maqsad > 0 && hozir != null ? Math.min(100, Math.round((hozir / m.maqsad) * 100)) : null;
    return { ...m, hozir, foiz, avto: ["post", "korish", "video"].includes(m.kpi) && hozir != null };
  });
  const jami = Math.max(1, (Date.parse(oxir) - Date.parse(bosh)) / 864e5 + 1);
  const otdi = Math.min(jami, Math.max(0, (Date.parse(tugash) - Date.parse(bosh)) / 864e5 + 1));
  const vaqt = Math.round((otdi / jami) * 100);
  const f = maqsadlar.filter((m: any) => m.foiz != null);
  const umumiy = f.length ? Math.round(f.reduce((a: number, m: any) => a + m.foiz, 0) / f.length) : null;
  const holati = umumiy == null ? "nomalum" : umumiy >= vaqt - 10 ? "yaxshi" : umumiy >= vaqt - 30 ? "orqada" : "xavf";
  return { maqsadlar, kalendar: bandlar, bandlar_jami: bandlar.length, bandlar_chiqdi: chiqqanBand, vaqt_foiz: vaqt, umumiy_foiz: umumiy, holati, postlar: post };
}

export async function rejalar(brendId: number, toliq = false) {
  await X.jadval();
  const l = await q(`select id, brend_id, davr, nom, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir, holat, maqsadlar, bandlar, agent_id, ${toliq ? "matn, tahlil," : ""} created_at, updated_at
                     from loyiha_reja where brend_id = $1 and holat <> 'bekor' order by case holat when 'faol' then 0 when 'qoralama' then 1 else 2 end, bosh desc limit 20`, [brendId]);
  const out = [];
  for (const r of l) out.push({ ...r, bandlar_soni: (r.bandlar || []).length, bandlar: toliq ? r.bandlar : undefined, ...(r.holat === "faol" || r.holat === "tugadi" ? await progress(r) : {}) });
  return { items: out };
}

export async function reja(id: number) {
  await X.jadval();
  const r = (await q(`select id, brend_id, davr, nom, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir, holat, matn, maqsadlar, bandlar, tahlil, agent_id, created_at from loyiha_reja where id = $1`, [id]))[0];
  if (!r) throw new Error("Reja topilmadi");
  return { ...r, ...(await progress(r)) };
}

// ---------- 4. Tasdiq → kalendar ----------
export async function rejaTasdiq(id: number, o: { bandlar?: number[] | null } = {}) {
  const r = (await q(`select * from loyiha_reja where id = $1`, [id]))[0];
  if (!r) return { xato: "Reja topilmadi" };
  if (r.holat !== "qoralama") return { xato: `Reja allaqachon «${r.holat}»` };
  const tanlangan = Array.isArray(o.bandlar) && o.bandlar.length ? new Set(o.bandlar.map(Number)) : null;
  const bl: any[] = (r.bandlar || []).filter((_: any, i: number) => !tanlangan || tanlangan.has(i));
  let n = 0;
  const ls = (await q(`select sozlama from brendlar where id = $1`, [r.brend_id]))[0]?.sozlama || {};
  // Boshlang'ich audit rejasi: shu oraliqdagi eski (boshlanmagan) bandlar va boshqa faol haftalik rejalar o'rniga keladi
  const az = r.agent_id ? (await q(`select zanjir from agent_vazifalar where id = $1`, [r.agent_id]).catch(() => []))[0]?.zanjir : null;
  // To'liq avtonomda oylik/yillik reja kalendarga band qo'shmaydi — shuning uchun haftalik reja bandlarini ham bekor qilmaydi
  const strategikOldin = ls.rejim === "toliq" && r.davr !== "hafta";
  if ((az?.audit || az?.almashtir) && !strategikOldin) {
    await q(`update kontent_reja set holat = 'bekor', updated_at = now() where brend_id = $1 and holat = 'goya' and sana between $2 and $3 and coalesce(reja_id, 0) <> $4`, [r.brend_id, r.bosh, r.oxir, r.id]).catch(() => {});
    if (r.davr === "hafta") await q(`update loyiha_reja set holat = 'tugadi', updated_at = now() where brend_id = $1 and davr = 'hafta' and holat = 'faol' and id <> $2`, [r.brend_id, r.id]).catch(() => {});
  }
  const lp: string[] = Array.isArray(ls.platformalar) ? ls.platformalar.map(String) : [];
  // To'liq avtonom: oylik va yillik reja — strategiya (maqsad, yo'nalish); kalendarga faqat haftalik reja bandlari tushadi
  const strategik = ls.rejim === "toliq" && r.davr !== "hafta";
  for (const b of strategik ? [] : bl) {
    const t = b.tur && TUR_MAP[b.tur] ? TUR_MAP[b.tur] : null;
    const fmt = formatOl(b.format) ?? (t && !(t.shorts && t.uzun) ? (t.shorts ? "shorts" : "uzun") : null);
    const plat = fmt === "uzun" ? ["youtube"] : b.platformalar?.length ? b.platformalar : lp.length ? lp : fmt === "shorts" ? ["youtube", "instagram"] : [];
    await q(`insert into kontent_reja (nom, turi, holat, sana, platformalar, izoh, brend_id, reja_id, format, video_turi, uslub) values ($1, $2, 'goya', $3, $4, $5, $6, $7, $8, $9, $10)`,
      [b.nom, b.turi || "video", b.sana || null, plat, b.izoh || null, r.brend_id, r.id, fmt, t?.id ?? null, b.uslub === "aralash" ? "aralash" : b.uslub && USLUB_MAP[b.uslub] && (!fmt || USLUB_MAP[b.uslub].formatlar.includes(fmt)) ? b.uslub : null]);
    n++;
  }
  // Shu davrdagi eski faol reja (bir xil davr turi) — almashtiriladi
  await q(`update loyiha_reja set holat = 'tugadi', updated_at = now() where brend_id = $1 and davr = $2 and holat = 'faol' and id <> $3 and oxir < $4`, [r.brend_id, r.davr, r.id, r.oxir]).catch(() => {});
  await q(`update loyiha_reja set holat = 'faol', updated_at = now() where id = $1`, [id]);
  await X.yoz(r.brend_id, "tanlov", `Reja tasdiqlandi #${id} (${r.davr}, ${String(r.bosh).slice(0, 10)}…): ${(r.maqsadlar || []).map((m: any) => `${m.nom} ${m.maqsad}${m.birlik || ""}`).join("; ")}`, "chat").catch(() => {});
  return { ok: true, reja_id: id, kalendarga: n, brend_id: r.brend_id };
}

export async function rejaHolat(id: number, holat: string) {
  if (!["bekor", "tugadi", "faol"].includes(holat)) throw new Error("holat?");
  await q(`update loyiha_reja set holat = $2, updated_at = now() where id = $1`, [id, holat]);
  if (holat === "bekor") await q(`update kontent_reja set holat = 'bekor', updated_at = now() where reja_id = $1 and holat = 'goya'`, [id]);
  return { ok: true };
}

export async function maqsadYangila(id: number, i: number, hozir: number) {
  const r = (await q(`select maqsadlar from loyiha_reja where id = $1`, [id]))[0];
  if (!r) throw new Error("Reja topilmadi");
  const m = r.maqsadlar || [];
  if (!m[i]) throw new Error("Maqsad topilmadi");
  m[i].hozir = Number(hozir) || 0;
  await q(`update loyiha_reja set maqsadlar = $2, updated_at = now() where id = $1`, [id, JSON.stringify(m)]);
  return { ok: true };
}

// ---------- 5. Davr oxirida tahlil (reja vs natija) ----------
export async function rejaTahlil(id: number, suhbat?: string | null) {
  const r = await reja(id);
  const b = await brendTop(r.brend_id);
  if (!b) return { xato: "Loyiha topilmadi" };
  const kontekst = await X.kontekst(b.id, { qisqa: true });
  const natija = [
    `Reja #${r.id} «${r.nom}» (${r.davr}, ${r.bosh} … ${r.oxir}), vaqt o'tdi: ${r.vaqt_foiz}%, umumiy bajarilish: ${r.umumiy_foiz ?? "?"}%`,
    ...r.maqsadlar.map((m: any) => `- ${m.nom}: maqsad ${m.maqsad}${m.birlik || ""}, hozir ${m.hozir ?? "?"} (${m.foiz ?? "?"}%)`),
    `Kalendar bandlari: ${r.bandlar_chiqdi}/${r.bandlar_jami} chiqdi`,
    ...r.kalendar.map((k: any) => `  · ${k.sana || "—"} ${k.nom} — ${k.holat}`),
  ].join("\n");
  const buyruq = `Studiya OS chatidan TAHLIL: «${b.nom}» rejasi natijasi (#${r.id})
Loyiha: ${b.nom} (brend_id ${b.id})

VAZIFA (Opus): reja va haqiqiy natijani solishtir. Nima ishladi, nima ishlamadi, nega (postlar ko'rsatkichlari bilan). 3–5 ta aniq saboq va keyingi davr uchun tavsiya.
- Saboqlarni yoz: ${agentApi(`{"action":"xotiraYoz","brend_id":${b.id},"yozuvlar":[{"tur":"saboq","matn":"<xulosa>"},{"tur":"natija","matn":"Reja #${r.id}: <qisqa natija>"}]}`)}
- Tahlilni rejaga yoz: ${agentApi(`{"action":"rejaTahlilYoz","id":${r.id},"tahlil":"<markdown tahlil>"}`)}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Natija\\n...\\n### Nima ishladi\\n...\\n### Saboqlar\\n...\\n### Keyingi davrga tavsiya","qisqa":"2 qator","takliflar":[]}

--- REJA VA NATIJA ---
${natija}

--- REJA MATNI ---
${String(r.matn || "").slice(0, 4000)}

--- LOYIHA KONTEKSTI ---
${kontekst}`;
  const aid = await navbat({ tur: "tahlil", bosqich: "reja_tahlil", buyruq, brend: b.id, rejim: await rejimOl(b.id), suhbat, taxmin: 10, zanjir: { reja_id: r.id } });
  return { agent_id: aid, brend_id: b.id, reja_id: r.id, bosqich: "reja_tahlil", ...kutishMatni("matn") };
}

export async function rejaTahlilYoz(id: number, tahlil: string) {
  await q(`update loyiha_reja set tahlil = $2, holat = case when oxir < current_date then 'tugadi' else holat end, updated_at = now() where id = $1`, [id, String(tahlil || "").slice(0, 20000)]);
  return { ok: true };
}

// Chat va menejer uchun qisqa ko'rinish
export async function faolRejalarMatni(brendId: number) {
  const l = (await rejalar(brendId)).items.filter((r: any) => r.holat === "faol");
  if (!l.length) return "";
  return l.map((r: any) => `Reja #${r.id} ${r.davr} «${r.nom}» ${r.bosh}…${r.oxir}: vaqt ${r.vaqt_foiz}%, bajarildi ${r.umumiy_foiz ?? "?"}% (${r.holati}). ${r.maqsadlar.map((m: any) => `${m.nom} ${m.hozir ?? "?"}/${m.maqsad}${m.birlik || ""}`).join("; ")}. Kalendar ${r.bandlar_chiqdi}/${r.bandlar_jami}.`).join("\n");
}
