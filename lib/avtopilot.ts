// Avtopilot — «To'liq avtonom» rejimdagi loyihalar zanjirini egasisiz davom ettiradi (egasi qarori, 2026-11-23):
//  - ssenariy variantlari tayyor → agent tavsiya qilgan variant tanlanadi → video navbatga (kadr namunasisiz)
//  - video tayyor → kalendardagi kun/vaqtga (o'tib ketgan bo'lsa — hozir) shu loyihaning o'z akkauntlariga joylanadi
//  - xato → egasiga Telegram xabari; menejer keyingi tekshiruvda qayta urinadi
// Chaqiriladi: agent natijasidan keyin, ilova so'rovlaridan (fon), har kungi menejer cron'idan va tashqi tick'dan.
// Idempotent: har vazifa zanjir.avto belgisi bilan bir marta ishlanadi. Egasi rejimni o'chirsa — ishlanmagan
// vazifalar «qolda» bo'lib qoladi (egasi o'zi tanlaydi va joylaydi).
import { q } from "./db";
import { tg, esc, ILOVA_URL } from "./telegram";
import * as Z from "./zanjir";
import * as zernio from "./zernio";
import * as R from "./reja";
import * as N from "./nazorat";
import { joriyOyna, oynaBoshISO, davrIshlari, kunSoni, kunOynalari, hozirTosh, jlDan, chastotaMatn, kunQosh as kunQ, type JL } from "./ritm";
import { agentEta } from "./oqim";
import { claudeChaqir } from "./chaqir";
import { hozirToshkent } from "./v2";
import * as OP from "./operator";
import { qulf } from "./operator";
export { qulf };

// Video nazoratdan qaytsa: ssenariy va ovoz saqlanib, video shuncha martagacha qayta yasaladi; keyin — yangi yondashuv
export const MAKS_VIDEO_QAYTA = 2;
// Kadr darvozasidagi alohida «KADR TUZATISH» Opus ishlari soni (2026-12-12: 2 → 1, limit tejash)
export const KADR_TUR_MAKS = 1;

const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

const egasi = () => String(process.env.ALLOWED_CHAT_ID || "");
const ilova = (ekran: string) => `${ILOVA_URL.replace(/#.*$/, "")}#${ekran}`;
const KUTISH_MS = 45_000;

export async function xabarOchiq(matn: string, brend: number | null) { return xabar(esc(matn), brend); }
async function xabar(matn: string, brend: number | null) {
  if (!egasi()) return;
  const kb = brend ? [[{ text: "📁 Loyiha", web_app: { url: ilova(`/l/${brend}`) } }, { text: "⏸ Avtonomni o'chirish", web_app: { url: ilova(`/l/${brend}/sozlamalar`) } }]] : [];
  await tg("sendMessage", { chat_id: egasi(), text: matn.slice(0, 3900), parse_mode: "HTML", disable_web_page_preview: true, ...(kb.length ? { reply_markup: { inline_keyboard: kb } } : {}) }).catch((e) => console.error("avtopilot tg", e));
}

// Vazifani bir marta olish: belgi faqat kutilgan holatdan o'zgaradi (ikki parallel chaqiruv bir ishni ikki marta qilmaydi)
async function belgi(id: number, avto: string, eski = ""): Promise<boolean> {
  const r = await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || jsonb_build_object('avto', $2::text, 'avto_sana', now()::text)
                     where id = $1 and coalesce(zanjir->>'avto', '') = $3 returning id`, [id, avto, eski]);
  return r.length > 0;
}

async function chatga(sid: string | null, matn: string, meta: Record<string, unknown> = {}) {
  if (!sid) return;
  await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, $3)`, [sid, matn, JSON.stringify(meta)]).catch(() => {});
  await q(`update chat_suhbat set updated_at = now() where id = $1`, [sid]).catch(() => {});
}

// Agent tavsiya qilgan variant: natija.tavsiya → «Tavsiyam» bo'limidagi raqam → 1
export function tavsiyaRaqam(n: any, soni: number): number {
  const t = Number(n?.tavsiya);
  if (Number.isInteger(t) && t >= 1 && t <= soni) return t;
  const m = String(n?.matn || "").split(/#+\s*Tavsiya/i)[1]?.match(/(\d)/);
  const r = m ? Number(m[1]) : 1;
  return r >= 1 && r <= soni ? r : 1;
}

// Joylash sloti (ritm: bir loyihada bir kunda ko'pi bilan chastota bo'yicha N ta avto post; 24 soat va undan uzun — 1 ta). Avval 20 soatlik cheklov tayyor videoni
// jim ushlab turardi (panelda «nazoratchi tekshiryapti» bo'lib ko'rinardi). Endi kutilmaydi: kun band bo'lsa —
// keyingi bo'sh kunning loyiha vaqtiga rejalanadi, egasi aniq sana va vaqtni ko'radi.
async function joylashSlot(v: any): Promise<string | null> {
  const soat = /^\d\d:\d\d$/.test(String(v.bsoz?.vaqt || "")) ? v.bsoz.vaqt : "20:00";
  const { sana: bugun, vaqt: hozir } = hozirToshkent();
  let vaqt = await joylashVaqti(v.kontent_id, v.bsoz);
  // Kalendar vaqti o'tib ketgan bo'lsa ham — bugungi loyiha vaqti hali oldinda bo'lsa, o'shanga
  if (!vaqt && soat > hozir && Date.parse(`${bugun}T${soat}:00+05:00`) > Date.now() + 15 * 60_000) vaqt = `${bugun}T${soat}:00`;
  const band = new Map<string, number>(); (await q(`select coalesce(left(natija->'joylash'->>'vaqt', 10), to_char((natija->'joylash'->>'sana')::timestamptz at time zone 'Asia/Tashkent', 'YYYY-MM-DD')) kun
                                 from agent_vazifalar where brend_id = $1 and id <> $2 and zanjir->>'avto' = 'joylandi'
                                   and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false and updated_at > now() - interval '14 days'`, [v.brend_id, v.id]))
    .forEach((r: any) => band.set(String(r.kun), (band.get(String(r.kun)) || 0) + 1));
  // Jadval v6: kuniga ruxsat — loyiha chastotasi bo'yicha (6 soatda 1 → 4 ta); band kun to'lgan bo'lsa — keyingi navbatdagi kun
  const l = jlDan({ id: v.brend_id, sozlama: v.bsoz }, bugun);
  const sig = (d: string) => Math.max(1, kunSoni(l, d));
  const kun = vaqt ? vaqt.slice(0, 10) : bugun;
  if ((band.get(kun) || 0) < sig(kun)) return vaqt;
  for (let i = 1; i <= 30; i++) { const d = kunQosh(kun, i); if (kunSoni(l, d) > 0 && (band.get(d) || 0) < kunSoni(l, d)) return `${d}T${soat}:00`; }
  return `${kunQosh(kun, 31)}T${soat}:00`;
}

// Yaratish yoki joylash xato bersa — ish yo'qolmaydi: belgi oldingi holatiga qaytadi va keyingi tick'da qayta urinadi.
// 3-marta ham chiqmasa — egasiga bitta xabar va nazoratchi sababini tahlil qilib, o'z huquqlari bilan tuzatadi.
// Xato bo'lgan to'liq avtonom video ishini o'sha ssenariy va namuna bilan QAYTA buyurish (bir marta; zanjirQayta amali ham shuni chaqiradi)
export async function videoQaytaBuyurtma(id: number) {
  const v = (await q(`select v.*, b.sozlama bsoz from agent_vazifalar v join brendlar b on b.id = v.brend_id where v.id = $1`, [id]))[0];
  if (!v) return { xato: "topilmadi" };
  if (v.bosqich !== "video" || !v.zanjir?.namuna) return { xato: "faqat namunadan keyingi to'liq avtonom video" };
  if (v.holat !== "xato") return { xato: `holat ${v.holat} — faqat xato video qayta buyuriladi` };
  if (v.zanjir?.xato_qayta || String(v.zanjir?.avto || "").startsWith("almashtirildi:")) return { xato: "bir marta qayta buyurilgan" };
  // Shu band uchun boshqa video ishi allaqachon navbatda yoki ishda bo'lsa — takror yaratilmaydi
  const band = v.kontent_id ? await q(`select id from agent_vazifalar where kontent_id::text = $1::text and id <> $2 and bosqich = 'video' and holat in ('navbatda','ishlanmoqda') limit 1`, [String(v.kontent_id), v.id]) : [];
  if (band.length) return { xato: `shu video ustida #${band[0].id} ishlayapti` };
  // Avval belgi (atomik): bir vaqtda ikki chaqiruv ikki vazifa yaratmasin
  const ol = await q(`update agent_vazifalar set zanjir = coalesce(zanjir,'{}'::jsonb) || jsonb_build_object('xato_qayta', true) where id = $1 and coalesce((zanjir->>'xato_qayta')::boolean, false) = false returning id`, [v.id]);
  if (!ol.length) return { xato: "bir marta qayta buyurilgan" };
  const r: any = await Z.videoNavbat({ brend: v.brend_id, s: v.zanjir?.ssenariy || {}, kontent: v.kontent_id, rejim: "toliq", suhbat: v.suhbat_id, ota: v.ota_id ?? null, namuna: v.zanjir.namuna,
    izoh: `OLDINGI URINISH #${v.id} XATO: ${String(v.natija?.izoh || "").slice(0, 400)} — shu sababni hisobga ol.` } as any);
  if (!r?.agent_id) return { xato: r?.xato || "buyurtma bo'lmadi" };
  await q(`update agent_vazifalar set zanjir = coalesce(zanjir,'{}'::jsonb) || jsonb_build_object('xato_qayta', true, 'qayta_soni', $2::int) where id = $1`, [r.agent_id, Number(v.zanjir?.qayta_soni || 0)]).catch(() => {});
  await q(`update agent_vazifalar set zanjir = coalesce(zanjir,'{}'::jsonb) || jsonb_build_object('avto', $2::text) where id = $1`, [v.id, `almashtirildi:${r.agent_id}`]).catch(() => {});
  return { ok: true, agent_id: r.agent_id };
}

// Vazifa emas, muhit aybdor bo'lgan xatolar (bir marta qayta urinish yetarli)
const MUHIT_XATO = /ruxsat (berilmadi|etilmadi|so'ral)|permission|denied|not allowed|proksi|proxy|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up|tarmoq|network|vaqt tugadi|timed? ?out|rate.?limit|\b429\b|\b50[234]\b/i;

async function qaytaUrin(v: any, oldingi: string, joriy: string, nima: string, sabab: string, ishlar: string[]) {
  const n = Number(v.zanjir?.urinish_xato || 0) + 1;
  if (n >= 3) {
    await belgi(v.id, "xato", joriy);
    await q(`update agent_vazifalar set natija = coalesce(natija, '{}'::jsonb) || jsonb_build_object('izoh', $2::text) where id = $1`, [v.id, `${nima}: ${sabab}`.slice(0, 500)]);
    await xabar(`⚠️ <b>${esc(String(v.nom))}</b> · avtopilot\n${esc(nima)} (#${v.id}) 3 marta chiqmadi: ${esc(sabab.slice(0, 300))}\nNazoratchi sababini tahlil qilib, o'zi tuzatadi.`, v.brend_id);
    await xatoTahlil(v, `${nima}: ${sabab}`);
    ishlar.push(`#${v.id} ${nima} — 3 urinish, nazoratchiga`);
    return;
  }
  await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || jsonb_build_object('avto', $2::text, 'urinish_xato', $3::int) where id = $1 and coalesce(zanjir->>'avto', '') = $4`, [v.id, oldingi, n, joriy]);
  await OP.jurnal(v.brend_id, `#${v.id} ${nima} chiqmadi (${n}/3) — keyingi tick'da qayta: ${sabab.slice(0, 200)}`, v.id);
  ishlar.push(`#${v.id} ${nima} chiqmadi (${n}/3): ${sabab.slice(0, 120)}`);
}
async function xatoTahlil(v: any, sabab: string) {
  if (!(await qulf(`xato_tahlil_${v.id}`, 24 * 7))) return null;
  return N.xatoTahlilBuyurtma(v.id, sabab, v.suhbat_id).catch((e) => { console.error("xato tahlil", e); return null; });
}

// Joylash vaqti: kalendar bandi kelajakda bo'lsa — o'sha kun va vaqt (Toshkent); aks holda hozir
async function joylashVaqti(kontentId: string | null, soz: any): Promise<string | null> {
  if (!kontentId) return null;
  const k = (await q(`select to_char(sana, 'YYYY-MM-DD') sana, to_char(vaqt, 'HH24:MI') vaqt from kontent_reja where id = $1`, [kontentId]).catch(() => []))[0];
  if (!k?.sana) return null;
  const soat = /^\d\d:\d\d$/.test(String(k.vaqt || "")) ? k.vaqt : /^\d\d:\d\d$/.test(String(soz?.vaqt || "")) ? soz.vaqt : "20:00";
  const t = Date.parse(`${k.sana}T${soat}:00+05:00`);
  return t > Date.now() + 15 * 60_000 ? `${k.sana}T${soat}:00` : null;
}

// Nazoratchi hukmi: javob bormi, hali kutamizmi, yoki javobsiz tugadimi (40 daqiqa / 3 soat navbatda qolgan).
// Hukm avval nazorat vazifasi raqami bo'yicha, topilmasa — tekshirilgan ish raqami (video_id) bo'yicha qidiriladi:
// agent agent_id ga xato raqam yozsa ham «qayta» yoki «rad» hukmi yo'qolmaydi.
async function hukm(av: string, vid: number, tur: string): Promise<{ nz: any | null; kutish: boolean; javobsiz?: boolean }> {
  const qid = Number(av.split(":")[1]);
  const nz = (await q(`select qaror, baho, xulosa, tafsilot from nazorat
                       where agent_id = $1 or (video_id = $2 and tur = $3 and created_at >= coalesce((select created_at from agent_vazifalar where id = $1), now() - interval '1 day'))
                       order by coalesce(agent_id = $1, false) desc, id desc limit 1`, [qid, vid, tur]).catch(() => []))[0];
  if (nz) return { nz, kutish: false };
  const qt = (await q(`select holat, updated_at < now() - interval '40 minutes' eski, created_at < now() - interval '3 hours' juda from agent_vazifalar where id = $1`, [qid]))[0];
  if (!qt || qt.holat === "xato" || (["bajarildi", "tasdiq"].includes(qt.holat) && qt.eski) || qt.juda) return { nz: null, kutish: false, javobsiz: true };
  return { nz: null, kutish: true };
}
const royxat = (l: unknown, zaxira: unknown) => (Array.isArray(l) && l.length ? l.map((x) => String(x)).join("; ") : String(zaxira || "")).slice(0, 2000);

export async function davom(o: { majburiy?: boolean } = {}) {
  if (!o.majburiy) {
    const t = Date.now();
    await q(`create table if not exists agent_sozlama (kalit text primary key, qiymat jsonb)`);
    const ol = await q(`insert into agent_sozlama (kalit, qiymat) values ('avtopilot_t', $1::jsonb)
                        on conflict (kalit) do update set qiymat = excluded.qiymat
                        where coalesce((agent_sozlama.qiymat->>'t')::bigint, 0) < $2 returning kalit`, [JSON.stringify({ t }), t - KUTISH_MS]);
    if (!ol.length) return { ok: true, otkazildi: true, ishlar: [] };
  }
  const l = await q(`select v.id, v.bosqich, v.holat, v.brend_id, v.suhbat_id, v.kontent_id, v.ota_id, v.natija, v.zanjir, b.nom,
                       coalesce(b.sozlama->>'rejim', 'nazorat') brejim, b.sozlama bsoz
                     from agent_vazifalar v join brendlar b on b.id = v.brend_id
                     where v.rejim = 'toliq' and v.updated_at > now() - interval '10 days'
                       and (coalesce(v.zanjir->>'avto', '') = '' or (v.bosqich in ('ssenariy', 'namuna', 'video') and v.zanjir->>'avto' like 'tekshiruvda:%'))
                       and ((v.bosqich in ('ssenariy', 'namuna', 'video') and v.holat in ('bajarildi', 'tasdiq')) or (v.holat = 'xato' and v.bosqich not like 'nazorat%'))
                     order by v.id limit 8`);
  const ishlar: string[] = [];
  for (const v of l) {
   // Bitta vazifadagi kutilmagan xato butun tick'ni (boshqa loyihalar, nazorat, ritm, navbat) to'xtatmasin
   try {
    const nom = esc(String(v.nom));
    // Egasi rejimni o'chirgan — qolganini o'zi hal qiladi
    if (v.brejim !== "toliq") { await belgi(v.id, "qolda"); ishlar.push(`#${v.id} qolda`); continue; }
    if (v.holat === "xato") {
      // Video xato (render/asbob/sahna): BIR MARTA yangi buyruq bilan qayta buyuriladi — nazoratchi tahlilidan arzon
      if (v.bosqich === "video" && v.zanjir?.namuna && !v.zanjir?.xato_qayta && (await belgi(v.id, "xato"))) {
        const r: any = await videoQaytaBuyurtma(v.id).catch((e) => ({ xato: (e as Error).message }));
        if (r?.agent_id) { await OP.jurnal(v.brend_id, `#${v.id} video xato (${String(v.natija?.izoh || "").slice(0, 200)}) — bir marta qayta buyurildi → #${r.agent_id}`, r.agent_id); ishlar.push(`#${v.id} xato → qayta #${r.agent_id}`); continue; }
      }
      // Muhit xatosi (bulut sessiyasida buyruqqa ruxsat berilmadi, proksi/tarmoq, vaqt tugadi, limit) — vazifaning o'zi to'g'ri:
      // shu vazifa BIR MARTA qayta navbatga qo'yiladi, nazoratchi tahlili va egasi aralashuvi kerak emas.
      // (2026-11-28: #518 KADR TUZATISH «sahna.sh och buyrug'iga ruxsat berilmadi» — qayta urinishda 7 daqiqada bajarildi)
      { const iz = String(v.natija?.izoh || v.natija?.xato || v.natija?.matn || "");
        if (!v.zanjir?.muhit_qayta && MUHIT_XATO.test(iz)) {
          const r: any = await OP.vazifaQayta({ id: v.id, brend_id: v.brend_id,
            izoh: `Oldingi sessiya muhit xatosi bilan to'xtadi («${iz.slice(0, 200)}»). Vazifa o'zgarmaydi — xuddi shu buyruqlar bilan qayta urin.` }).catch((e: Error) => ({ xato: e.message }));
          if (r?.ok) {
            await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || '{"muhit_qayta": true}'::jsonb where id = $1`, [v.id]).catch(() => {});
            await OP.jurnal(v.brend_id, `#${v.id} muhit xatosi (${iz.slice(0, 160)}) — bir marta qayta navbatga qo'yildi`, v.id);
            ishlar.push(`#${v.id} muhit xatosi → qayta navbat`); continue;
          }
        }
      }
      if (await belgi(v.id, "xato")) {
        const sabab = String(v.natija?.izoh || "sabab yozilmagan");
        // Egasi tuzatmaydi: nazoratchi sababini topadi va o'z huquqlari bilan tuzatadi (qayta ishga tushirish, boshqa yo'l, bekor + yangi)
        const t = await xatoTahlil(v, sabab);
        await xabar(`⚠️ <b>${nom}</b> · avtopilot\n${({ video: "Video", namuna: "Namuna (uslub, kadr, ovoz)", reja: "Reja", video_tahlil: "Video tahlili", ssenariy: "Ssenariy" } as Record<string, string>)[v.bosqich] || "Vazifa"} #${v.id} chiqmadi: ${esc(sabab.slice(0, 300))}\n${t ? `Nazoratchi sababini tahlil qilib, o'zi tuzatadi (#${t}).` : "Menejer keyingi oynada qayta urinadi."}`, v.brend_id);
        ishlar.push(`#${v.id} xato → ${t ? `nazoratchi #${t}` : "xabar"}`);
      }
      continue;
    }
    // Loyiha pauzada (yo'nalish o'zgaryapti) — eski yo'nalishdagi ish davom etmaydi
    if (["pauza", "toxtat_taklifi", "toxtatildi"].includes(String(v.bsoz?.avto_holat || ""))) { await belgi(v.id, "pauza", String(v.zanjir?.avto || "")); ishlar.push(`#${v.id} pauza`); continue; }
    const n = v.natija || {};
    const av = String(v.zanjir?.avto || "");
    const qayta = Number(v.zanjir?.qayta_soni || 0);

    // ---- 1. SSENARIY → nazoratchi tanlaydi (yoki qaytaradi) → namuna ----
    if (v.bosqich === "ssenariy") {
      const sl = Array.isArray(n.ssenariylar) ? n.ssenariylar : [];
      if (!sl.length) { await belgi(v.id, "bosh"); continue; }
      if (!av) {
        if (!(await belgi(v.id, "jarayon"))) continue;
        try {
          const qid = await N.ssenariyTekshiruvBuyurtma(v.id, v.suhbat_id);
          await belgi(v.id, `tekshiruvda:${qid}`, "jarayon");
          await chatga(v.suhbat_id, `🔍 Nazoratchi ${sl.length} ta variantni tomoshabin ko'zi bilan baholamoqda (#${qid}).`, { model: "claude-agent", agent_id: qid, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: v.brend_id, bosqich: "nazorat", rejim: "toliq", menejer: true });
          ishlar.push(`#${v.id} → ssenariy nazorati #${qid}`);
        } catch (e) { await belgi(v.id, "", "jarayon"); ishlar.push(`#${v.id} ssenariy nazorati xato: ${(e as Error).message}`); }
        continue;
      }
      const g = await hukm(av, v.id, "ssenariy");
      if (g.kutish) continue;
      const tz = royxat(g.nz?.tafsilot?.tuzatish, g.nz?.xulosa);
      if (g.nz?.qaror === "rad") {
        await belgi(v.id, "rad", av);
        const y = await OP.yangiYol(v, `ssenariy variantlari rad etildi: ${String(g.nz.xulosa || "")}`);
        await xabar(`🔍 <b>${nom}</b> · nazoratchi ssenariy variantlarini rad etdi: ${esc(String(g.nz.xulosa || "").slice(0, 300))}\n${y.agent_id ? `Boshqa mavzu va yondashuvda yangi ssenariy yozilmoqda (#${y.agent_id}).` : "Menejer keyingi oynada yangi mavzu bilan boshlaydi."}`, v.brend_id);
        ishlar.push(`#${v.id} ssenariy rad${y.agent_id ? ` → yangi #${y.agent_id}` : ""}`); continue;
      }
      if (g.nz?.qaror === "qayta" && qayta < 1) {
        if (!(await belgi(v.id, "qayta", av))) continue;
        const r: any = await Z.ssenariyBuyurtma({ loyiha: v.brend_id, kontent_id: v.kontent_id, rejim: "toliq", suhbat: v.suhbat_id, talab: tz, oldingi_id: v.id, mavzu: v.zanjir?.mavzu, format: v.zanjir?.format, tur: v.zanjir?.tur, vizual: v.zanjir?.vizual, soni: 3 }).catch((e) => ({ xato: (e as Error).message }));
        if (!r?.agent_id) { await qaytaUrin(v, av, "qayta", "Yangi ssenariy variantlari", String(r?.xato || "buyurtma bo'lmadi"), ishlar); continue; }
        if (r?.agent_id) await q(`update agent_vazifalar set zanjir = coalesce(zanjir,'{}'::jsonb) || '{"qayta_soni":1}'::jsonb where id = $1`, [r.agent_id]);
        await chatga(v.suhbat_id, `↩️ Nazoratchi variantlarni qaytardi — yangi ssenariylar yozilmoqda (#${r?.agent_id ?? "?"}): ${tz.slice(0, 300)}`, r?.agent_id ? { model: "claude-agent", agent_id: r.agent_id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: v.brend_id, bosqich: "ssenariy", rejim: "toliq" } : {});
        ishlar.push(`#${v.id} ssenariy qayta → #${r?.agent_id}`); continue;
      }
      // ok, javobsiz yoki ikkinchi qaytarish — eng yaxshi variant nazoratchi izohlari bilan namunaga ketadi
      const tr = Number(g.nz?.tafsilot?.raqam);
      const raqam = Number.isInteger(tr) && tr >= 1 && tr <= sl.length ? tr : tavsiyaRaqam(n, sl.length);
      if (!(await belgi(v.id, "jarayon", av))) continue;
      try {
        const r: any = await Z.toliqTanla({ agent_id: v.id, raqam, tuzatish: tz, suhbat: v.suhbat_id });
        if (r?.xato) throw new Error(r.xato);
        await belgi(v.id, `tanlandi:${raqam}`, "jarayon");
        const sNom = String(sl[raqam - 1]?.nom || `${raqam}-variant`);
        if (v.suhbat_id) await q(`update chat_xabar set meta = meta || $3::jsonb where suhbat_id = $1 and meta->>'agent_id' = $2`, [v.suhbat_id, String(v.id), JSON.stringify({ tanlandi: { amal: "tanla", raqam, format: null, keyingi: r.agent_id, avto: true } })]);
        await chatga(v.suhbat_id, `🔍 Nazoratchi ${raqam}-variant «${sNom}» ni tanladi${g.nz?.baho ? ` (${g.nz.baho}/10)` : g.javobsiz ? " (nazoratchi javob bermadi — tavsiya)" : ""}${tz ? `; talab: ${tz.slice(0, 200)}` : ""}. Endi namuna: yangi uslub kartasi, 2 kadr va ovoz (#${r.agent_id}).`, { model: "claude-agent", agent_id: r.agent_id, agent_tur: "video", eta: agentEta("video"), brend_id: v.brend_id, bosqich: "namuna", rejim: "toliq" });
        ishlar.push(`#${v.id} → ${raqam}-variant → namuna #${r.agent_id}`);
      } catch (e) { await qaytaUrin(v, av, "jarayon", "Ssenariyni namunaga yuborish", (e as Error).message, ishlar); }
      continue;
    }

    // ---- 2. NAMUNA (uslub kartasi + 2 kadr + ovoz) → nazoratchi ko'radi va eshitadi → video ----
    if (v.bosqich === "namuna") {
      if (!(Array.isArray(n.media_urls) && n.media_urls.length)) { if (await belgi(v.id, "mediasiz")) await xabar(`⚠️ <b>${nom}</b> · avtopilot\nNamuna #${v.id} da kadr yo'q — video yig'ilmadi.`, v.brend_id); continue; }
      if (!av) {
        if (!(await belgi(v.id, "jarayon"))) continue;
        try {
          const qid = await N.namunaTekshiruvBuyurtma(v.id, v.suhbat_id);
          await belgi(v.id, `tekshiruvda:${qid}`, "jarayon");
          await chatga(v.suhbat_id, `🔍 Nazoratchi namunani tekshirmoqda (#${qid}): kadrlar — matn, rang, emotsiya, nisha; ovoz — eshit.py bilan.`, { model: "claude-agent", agent_id: qid, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: v.brend_id, bosqich: "nazorat", rejim: "toliq", menejer: true });
          ishlar.push(`#${v.id} → namuna nazorati #${qid}`);
        } catch (e) { await belgi(v.id, "", "jarayon"); ishlar.push(`#${v.id} namuna nazorati xato: ${(e as Error).message}`); }
        continue;
      }
      const g = await hukm(av, v.id, "namuna");
      if (g.kutish) continue;
      const tz = royxat(g.nz?.tafsilot?.tuzatish, g.nz?.xulosa);
      const kadrRejim = Boolean(v.zanjir?.kadr_rejim);
      const kTur = Number(v.zanjir?.kadr_tur || 0);
      // Kadrlar ro'yxati: oldingi turlardagi to'liq ro'yxat + shu turda qayta render qilinganlar (raqam bo'yicha almashtiriladi)
      const kadrlarBirlash = (): Z.KadrT[] => {
        const asos: Z.KadrT[] = Array.isArray(v.zanjir?.oldingi_kadrlar) && v.zanjir.oldingi_kadrlar.length ? v.zanjir.oldingi_kadrlar : [];
        const yangi: Z.KadrT[] = Array.isArray(n.kadrlar) ? n.kadrlar : [];
        const m = new Map<number, Z.KadrT>(); for (const k of asos) m.set(Number(k.n), k); for (const k of yangi) m.set(Number(k.n), k);
        return [...m.values()].sort((x, y) => Number(x.n) - Number(y.n));
      };
      if (g.nz?.qaror === "rad" && kadrRejim) {
        // Token tejash (egasi 2026-11-26): kadrlar rad bo'lsa yangi ssenariy zanjiri o'zi boshlanmaydi — egasiga xabar
        await belgi(v.id, "rad", av);
        await OP.jurnal(v.brend_id, `#${v.id} kadrlar rad etildi (${g.nz.baho ?? "?"}/10): ${String(g.nz.xulosa || "").slice(0, 300)} — yangi zanjir boshlanmadi (token tejash), egasi qaror qiladi`, v.id);
        await xabar(`🔍 <b>${nom}</b> · nazoratchi kadrlarni rad etdi (${g.nz.baho ?? "?"}/10): ${esc(String(g.nz.xulosa || "").slice(0, 300))}\nToken tejash uchun yangi ssenariy o'zi boshlanmadi — kerak bo'lsa loyiha chatida «qayta yasa» deng.`, v.brend_id);
        ishlar.push(`#${v.id} kadrlar rad — to'xtadi`); continue;
      }
      if (g.nz?.qaror === "rad") {
        await belgi(v.id, "rad", av);
        const y = await OP.yangiYol(v, `namuna rad etildi (${g.nz.baho ?? "?"}/10): ${String(g.nz.xulosa || "")}`);
        await xabar(`🔍 <b>${nom}</b> · nazoratchi namunani rad etdi (${g.nz.baho ?? "?"}/10): ${esc(String(g.nz.xulosa || "").slice(0, 300))}\n${y.agent_id ? `Shu kun uchun boshqa yondashuvda yangi ssenariy yozilmoqda (#${y.agent_id}).` : "Bu video yig'ilmaydi."}`, v.brend_id);
        ishlar.push(`#${v.id} namuna rad${y.agent_id ? ` → yangi #${y.agent_id}` : ""}`); continue;
      }
      const ss = v.zanjir?.ssenariy || {};
      // Limit tejash (egasi 2026-12-12): kadr tuzatish — ko'pi bilan 1 alohida Opus ishi. 2-tekshiruvdan keyin qolgan kadr talablari
      // alohida ish emas, VIDEO ishining o'ziga beriladi (pastda «KADR TUZATISHLARI»). Avval 2 tur edi: 1 video ≈ 4–5 Opus ishi.
      if (kadrRejim && g.nz?.qaror === "qayta" && kTur < KADR_TUR_MAKS) {
        const tuzat: Z.Tuzat[] = (Array.isArray(g.nz.tafsilot?.kadrlar) ? g.nz.tafsilot.kadrlar : []).filter((x: any) => Number(x?.n) > 0).map((x: any) => ({ n: Number(x.n), t: Number(x.t) || Number(x.n) - 0.5, muammo: String(x.muammo || ""), tuzatish: String(x.tuzatish || "") }));
        const qism = Array.isArray(g.nz.tafsilot?.qism) ? g.nz.tafsilot.qism.map(String) : [];
        if (tuzat.length || qism.includes("ovoz")) {
          if (!(await belgi(v.id, "qayta", av))) continue;
          const sahna = String(n.sahna_url || v.zanjir?.oldingi_sahna || "");
          const r: any = await Z.namunaBuyurtma({ ota: { id: v.id, brend_id: v.brend_id, kontent_id: v.kontent_id }, s: ss, suhbat: v.suhbat_id, kadr_tur: kTur + 1,
            tuzatish: [qism.includes("ovoz") ? `OVOZ: ${royxat(g.nz.tafsilot?.ovoz_tuzatish, "")}` : ""].filter(Boolean).join("\n"),
            oldingi: { kadrlar: kadrlarBirlash(), sahna_url: sahna, ovoz_url: n.ovoz_url || v.zanjir?.oldingi_ovoz || null, vaqt: Array.isArray(n.vaqt) ? n.vaqt : v.zanjir?.oldingi_vaqt || null, davomiylik: Number(n.davomiylik || v.zanjir?.davomiylik) || null, tuzat, qism } }).catch((e) => ({ xato: (e as Error).message }));
          if (!r?.agent_id) { await qaytaUrin(v, av, "qayta", "Kadrlarni tuzatish", String(r?.xato || "buyurtma bo'lmadi"), ishlar); continue; }
          await chatga(v.suhbat_id, `↩️ Nazoratchi ${tuzat.length} ta kadrni qaytardi (${tuzat.map((t) => "#" + t.n).join(", ")}) — faqat shular tuzatilmoqda (#${r.agent_id}, ${kTur + 1}-tur); qolgan kadrlar va sahna saqlanadi.`, { model: "claude-agent", agent_id: r.agent_id, agent_tur: "video", eta: agentEta("video"), brend_id: v.brend_id, bosqich: "namuna", rejim: "toliq" });
          ishlar.push(`#${v.id} ${tuzat.length} kadr qayta → #${r.agent_id}`); continue;
        }
      }
      if (!kadrRejim && g.nz?.qaror === "qayta" && qayta < 1) {
        if (!(await belgi(v.id, "qayta", av))) continue;
        const qism = Array.isArray(g.nz.tafsilot?.qism) ? g.nz.tafsilot.qism.map(String) : ["uslub", "kadr", "ovoz"];
        const r: any = await Z.namunaBuyurtma({ ota: { id: v.id, brend_id: v.brend_id, kontent_id: v.kontent_id }, s: ss, tuzatish: [v.zanjir?.tuzatish, tz].filter(Boolean).join("\n"), suhbat: v.suhbat_id, oldingi: { karta: n.uslub_karta, urls: n.media_urls, ovoz_url: n.ovoz_url, qism }, qayta_soni: 1 }).catch((e) => ({ xato: (e as Error).message }));
        if (!r?.agent_id) { await qaytaUrin(v, av, "qayta", "Namunani qayta yasash", String(r?.xato || "buyurtma bo'lmadi"), ishlar); continue; }
        await chatga(v.suhbat_id, `↩️ Nazoratchi namunani qaytardi (${g.nz.baho ?? "?"}/10; qayta: ${qism.join(", ")}) — #${r?.agent_id ?? "?"}: ${tz.slice(0, 300)}`, r?.agent_id ? { model: "claude-agent", agent_id: r.agent_id, agent_tur: "video", eta: agentEta("video"), brend_id: v.brend_id, bosqich: "namuna", rejim: "toliq" } : {});
        ishlar.push(`#${v.id} namuna qayta → #${r?.agent_id}`); continue;
      }
      if (!(await belgi(v.id, "jarayon", av))) continue;
      try {
        const nm: Z.Namuna = kadrRejim
          ? { karta: n.uslub_karta || null, urls: [String(n.varaq_url || (n.media_urls || [])[0] || "")].filter(Boolean), ovoz_url: n.ovoz_url || v.zanjir?.oldingi_ovoz || null, vaqt: Array.isArray(n.vaqt) ? n.vaqt : v.zanjir?.oldingi_vaqt || null, matn: n.matn || null,
              kadrlar: kadrlarBirlash(), sahna_url: String(n.sahna_url || v.zanjir?.oldingi_sahna || "") || null, davomiylik: Number(n.davomiylik || v.zanjir?.davomiylik) || null,
              ssenariy_tuzatish: v.zanjir?.tuzatish ? String(v.zanjir.tuzatish).slice(0, 1500) : null }
          : { karta: n.uslub_karta || null, urls: n.media_urls, ovoz_url: n.ovoz_url || null, vaqt: Array.isArray(n.vaqt) ? n.vaqt : null, matn: n.matn || null,
              ssenariy_tuzatish: v.zanjir?.tuzatish ? String(v.zanjir.tuzatish).slice(0, 1500) : null };
        const qolganKadr = g.nz?.qaror === "qayta" && Array.isArray(g.nz?.tafsilot?.kadrlar)
          ? g.nz.tafsilot.kadrlar.filter((x: any) => Number(x?.n) > 0).map((x: any) => `#${Number(x.n)}: ${String(x.muammo || "").slice(0, 160)} → ${String(x.tuzatish || "").slice(0, 200)}`)
          : [];
        const izoh = [g.nz?.qaror === "ok" ? royxat(g.nz?.tafsilot?.tuzatish, "") : tz,
          qolganKadr.length ? `KADR TUZATISHLARI (alohida tuzatish ishi bo'lmaydi — renderdan OLDIN shu kadrlarni sahnada tuzat, qolgan kadrlarga tegma):\n${qolganKadr.join("\n")}` : "",
          g.javobsiz ? "Nazoratchi namunaga javob bermadi — studiya-qa va eshit.py tekshiruvini ayniqsa qat'iy qil." : ""].filter(Boolean).join("\n");
        const r: any = await Z.videoNavbat({ brend: v.brend_id, s: ss, izoh, kontent: v.kontent_id, rejim: "toliq", suhbat: v.suhbat_id, ota: v.id, namuna: nm });
        await belgi(v.id, `video:${r.agent_id}`, "jarayon");
        await chatga(v.suhbat_id, `✅ Namuna o'tdi${g.nz?.baho ? ` (${g.nz.baho}/10)` : ""}: «${String(n.uslub_karta?.nom || "yangi uslub").slice(0, 80)}». Video shu uslub, kadrlar va ovoz bilan yig'ilmoqda (#${r.agent_id}).`, { model: "claude-agent", agent_id: r.agent_id, agent_tur: "video", eta: agentEta("video"), brend_id: v.brend_id, bosqich: "video", rejim: "toliq" });
        ishlar.push(`#${v.id} namuna → video #${r.agent_id}`);
      } catch (e) { await qaytaUrin(v, av, "jarayon", "Video buyurtma", (e as Error).message, ishlar); }
      continue;
    }

    // ---- 3. VIDEO → nazoratchi (video + post matnlari) → joylash ----
    if (!(n.toliq_url || n.media_url)) { if (await belgi(v.id, "mediasiz")) await xabar(`⚠️ <b>${nom}</b> · avtopilot\nVideo #${v.id} natijasida fayl yo'q — joylanmadi.`, v.brend_id); continue; }
    if (!av) {
      if (!(await belgi(v.id, "jarayon"))) continue;
      try {
        const qid = await N.videoTekshiruvBuyurtma(v.id, v.suhbat_id);
        await belgi(v.id, `tekshiruvda:${qid}`, "jarayon");
        await chatga(v.suhbat_id, `🔍 Nazoratchi videoni va post matnlarini tekshirmoqda (#${qid}) — ruxsat bersa, kalendardagi vaqtda joylanadi.`, { model: "claude-agent", agent_id: qid, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: v.brend_id, bosqich: "nazorat", rejim: "toliq", menejer: true });
        ishlar.push(`#${v.id} → nazoratchi #${qid}`);
      } catch (e) { await belgi(v.id, "", "jarayon"); ishlar.push(`#${v.id} nazorat xato: ${(e as Error).message}`); }
      continue;
    }
    const g = await hukm(av, v.id, "video");
    if (g.kutish) continue;
    const nz = g.nz;
    // Javob yo'q (nazorat vazifasi yiqildi yoki hukm yozilmadi) — tekshirilmagan video darhol joylanmaydi: avval bir marta qayta so'raladi
    if (g.javobsiz && !nz && !v.zanjir?.nazorat_qayta) {
      const r = await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || '{"avto":"","nazorat_qayta":1}'::jsonb where id = $1 and zanjir->>'avto' = $2 returning id`, [v.id, av]);
      if (r.length) { await OP.jurnal(v.brend_id, `#${v.id} nazoratchi javob bermadi — tekshiruv qayta so'raldi`, v.id); ishlar.push(`#${v.id} nazoratchi javob bermadi — qayta so'raladi`); }
      continue;
    }
    if (g.javobsiz) ishlar.push(`#${v.id} nazoratchi 2 marta javob bermadi — joylanadi`);
    const harakat = Array.isArray(v.zanjir?.namuna?.kadrlar) && v.zanjir.namuna.kadrlar.length > 0;
    const maks = harakat ? 1 : MAKS_VIDEO_QAYTA;
    const qoida: string[] = Array.isArray(nz?.tafsilot?.qoida_buzilishi) ? nz.tafsilot.qoida_buzilishi.map(String).filter(Boolean) : [];
    let otkaz = false;
    // Limit tejash (2026-12-12): kadrlari tasdiqlangan videoda qoida buzilmagan va baho ≥ 7 bo'lsa — qayta render (yana 1 Opus ishi)
    // qilinmaydi, joylanadi; talablar keyingi videoga saboq bo'ladi.
    if (nz?.qaror === "qayta" && (qayta >= maks || (harakat && Number(nz?.baho ?? 0) >= 7)) && !qoida.length && Number(nz?.baho ?? 0) >= 6) {
      // Urinishlar tugadi, lekin qoida buzilmagan: aylanib token yeyish o'rniga joylanadi, qolgan talablar — keyingi videoga saboq
      await OP.jurnal(v.brend_id, `#${v.id}: nazoratchi ${qayta + 1}-marta qaytardi (${nz.baho}/10), qoida buzilmagan — joylanadi; talablar keyingi videoga saboq: ${royxat(nz.tafsilot?.tuzatish, nz.xulosa).slice(0, 300)}`, v.id);
      const X = await import("./xotira"); await X.yoz(v.brend_id, "saboq", `[nazorat] #${v.id}: ${royxat(nz.tafsilot?.tuzatish, nz.xulosa).slice(0, 600)}`, "avtopilot", v.id).catch(() => {});
      ishlar.push(`#${v.id} urinish tugadi, qoida buzilmagan — joylanadi`); otkaz = true;
    }
    if (!otkaz && (nz?.qaror === "rad" || (nz?.qaror === "qayta" && qayta >= maks))) {
      if (harakat) {
        // Token tejash (egasi 2026-11-26): yangi ssenariy zanjiri o'zi boshlanmaydi — egasiga xabar, u qaror qiladi
        await belgi(v.id, "rad", av);
        await chatga(v.suhbat_id, `🔍 Nazoratchi videoni ${nz.qaror === "rad" ? "rad etdi" : `${qayta + 1}-marta qaytardi`} (${nz.baho ?? "?"}/10): ${String(nz.xulosa || "").slice(0, 300)}${qoida.length ? ` · qoida: ${qoida.join("; ").slice(0, 200)}` : ""} — joylanmadi. Yangi zanjir o'zi boshlanmaydi.`);
        await xabar(`🔍 <b>${nom}</b> · video #${v.id} nazoratdan o'tmadi (${nz.baho ?? "?"}/10)${qoida.length ? ` — qoida: ${esc(qoida.join("; ").slice(0, 200))}` : ""}\n${esc(String(nz.xulosa || "").slice(0, 250))}\nToken tejash uchun yangi ssenariy o'zi boshlanmadi. Video Studiya OS'da — ko'rib, o'zingiz joylashingiz yoki «qayta yasa» deyishingiz mumkin.`, v.brend_id);
        ishlar.push(`#${v.id} ${nz.qaror === "rad" ? "rad" : "qayta tugadi"} — to'xtadi (egasiga)`); continue;
      }
      // Rad (qoida buzilgan / tuzatib bo'lmaydi) yoki MAKS_VIDEO_QAYTA marta qayta yasalib ham o'tmadi: bu video joylanmaydi,
      // lekin kun bo'sh qolmaydi — boshqa yondashuvda yangi ssenariy
      await belgi(v.id, "rad", av);
      const nechi = `${qayta + 1}-urinishda ham o'tmadi`;
      const y = await OP.yangiYol(v, `video ${nz.qaror === "rad" ? "rad etildi" : nechi} (${nz.baho ?? "?"}/10): ${String(nz.xulosa || "")}`);
      await chatga(v.suhbat_id, `🔍 Nazoratchi videoni ${nz.qaror === "rad" ? "rad etdi" : `${qayta + 1}-marta qaytardi`} (${nz.baho ?? "?"}/10): ${String(nz.xulosa || "").slice(0, 300)} — joylanmaydi.${y.agent_id ? ` Yangi yondashuvda ssenariy: #${y.agent_id}.` : ""}`);
      await xabar(`🔍 <b>${nom}</b> · video #${v.id} nazoratdan o'tmadi (${nz.baho ?? "?"}/10${nz.qaror === "rad" ? "" : `, ${nechi}`}) — joylanmadi.\n${esc(String(nz.xulosa || "").slice(0, 300))}\n${y.agent_id ? `Shu kun uchun boshqa yondashuvda yangi ssenariy yozilmoqda (#${y.agent_id}).` : ""}`, v.brend_id);
      ishlar.push(`#${v.id} ${nz.qaror === "rad" ? "rad" : `${qayta + 1}-qayta`}${y.agent_id ? ` → yangi #${y.agent_id}` : ""}`); continue;
    } else if (!otkaz && nz?.qaror === "qayta") {
      // Video qaytdi: ssenariy, uslub kartasi va tasdiqlangan ovoz SAQLANADI — faqat video qayta yasaladi (MAKS_VIDEO_QAYTA martagacha).
      // Oldingi urinishlar talablari to'planib boradi, oldingi video havolasi beriladi — to'g'ri ishlangan joylar saqlanadi.
      if (!(await belgi(v.id, "qayta", av))) continue;
      const tz = royxat(nz.tafsilot?.tuzatish, nz.xulosa);
      const oldingi: string[] = Array.isArray(v.zanjir?.talablar) ? v.zanjir.talablar.map(String) : [];
      const talablar = [...oldingi, `#${v.id} (${nz.baho ?? "?"}/10): ${tz}`.slice(0, 1500)].slice(-MAKS_VIDEO_QAYTA - 1);
      const vUrl = String(n.toliq_url || n.media_url || "");
      const izoh = [
        harakat ? `VIDEO QAYTA RENDER (${qayta + 2}-urinish, OXIRGISI): kadrlar tasdiqlangan — sahna dizayni, matn va kompozitsiya O'ZGARMAYDI. Faqat nazoratchining harakat/render/miks talablari (soniyasi bilan) tuzatiladi.`
          : `VIDEO QAYTA YASALADI (${qayta + 2}-urinish, ko'pi bilan ${MAKS_VIDEO_QAYTA + 1}): ssenariy matni, uslub kartasi va tasdiqlangan ovoz O'ZGARMAYDI — faqat vizual va miks tuzatiladi.`,
        vUrl ? `OLDINGI VIDEO (#${v.id}): ${vUrl} — yuklab, kontakt varag'ini ko'r; to'g'ri ishlangan joylarni (kompozitsiya, kamera yo'li, vaqtlar) saqla, faqat quyidagi talablarni tuzat.` : "",
        `NAZORATCHI TALABLARI (oxirgisi — asosiy; oldingilari ham takrorlanmasin):\n${talablar.map((t, i) => `${i + 1}. ${t}`).join("\n")}`,
        `Topshirishdan oldin har talabni kadrlar varag'ida o'zing tekshir va natijada qisqa ro'yxat yoz: "tuzatildi": ["…"].`,
      ].filter(Boolean).join("\n");
      // Qaytgan videoning o'z sahnasi saqlangan bo'lsa (natija.sahna_url) — qayta urinish shu sahnani ochib faqat talablarni tuzatadi,
      // kit namunasidan qayta yig'maydi (2026-11-27: #402 «SAHNA ARXIVI YO'Q» bilan buyurildi, holbuki #398 sahna:30 ni saqlagan edi).
      const nm0 = v.zanjir?.namuna || null;
      const oldSahna = /^(sahna:\d+|https:\/\/)/.test(String(n.sahna_url || "")) ? String(n.sahna_url) : null;
      const namuna = nm0 && oldSahna ? { ...nm0, sahna_url: oldSahna, qayta_sahna: true, ...(n.ovoz_url && !nm0.ovoz_url ? { ovoz_url: String(n.ovoz_url) } : {}) } : nm0;
      const r: any = await Z.videoNavbat({ brend: v.brend_id, s: v.zanjir?.ssenariy || {}, izoh: izoh.slice(0, 2500), kontent: v.kontent_id, rejim: "toliq", suhbat: v.suhbat_id, ota: v.ota_id ?? null, namuna })
        .catch((e) => ({ xato: (e as Error).message }));
      // Yaratilmasa — «qayta» belgisi qaytariladi, keyingi tick'da yana urinadi (avval bu ish butunlay yo'qolardi)
      if (!r?.agent_id) { await qaytaUrin(v, av, "qayta", "Videoni qayta yasash", String(r?.xato || "buyurtma bo'lmadi"), ishlar); continue; }
      await q(`update agent_vazifalar set zanjir = coalesce(zanjir,'{}'::jsonb) || jsonb_build_object('qayta_soni', $2::int, 'talablar', $3::jsonb) where id = $1`, [r.agent_id, qayta + 1, JSON.stringify(talablar)]);
      await chatga(v.suhbat_id, `↩️ Nazoratchi tuzatish so'radi — video qayta yasalmoqda (#${r.agent_id}, ${qayta + 2}-urinish; ssenariy va ovoz saqlanadi): ${tz.slice(0, 300)}`, { model: "claude-agent", agent_id: r.agent_id, agent_tur: "video", eta: agentEta("video"), brend_id: v.brend_id, bosqich: "video", rejim: "toliq" });
      await xabar(`↩️ <b>${nom}</b> · «${esc(String(v.zanjir?.ssenariy?.nom || `#${v.id}`).slice(0, 80))}» qayta yasalmoqda: video #${r.agent_id} (${qayta + 2}-urinish, ssenariy va ovoz saqlanadi)\n${esc(tz.slice(0, 300))}`, v.brend_id);
      ishlar.push(`#${v.id} qayta → #${r.agent_id} (${qayta + 2}-urinish)`); continue;
    }
    // Sinov bosqichidagi loyiha (egasi 2026-12-13, «Mono hikoyalar»): video nazoratdan o'tgach JOYLANMAYDI — egasi ko'rib «ha» demaguncha.
    // Belgi «egasi_korsin» — keyingi tick'larda qayta urinilmaydi; Zernio keyin ulansa ham bu video o'zi chiqib ketmaydi.
    if (v.bsoz?.joylash_toxtat === true) {
      if (!(await belgi(v.id, "egasi_korsin", av))) continue;
      const sar = String(n.matnlar?.youtube?.sarlavha || n.sarlavha || v.zanjir?.ssenariy?.nom || `#${v.id}`);
      await OP.jurnal(v.brend_id, `#${v.id} «${sar.slice(0, 80)}» tayyor (nazorat ${nz?.baho ?? "?"}/10) — sinov bosqichi: joylanmadi, egasi ko'radi`, v.id);
      await xabar(`🧪 <b>${nom}</b> · sinov video tayyor\n🎬 «${esc(sar.slice(0, 80))}»${nz?.baho ? ` · nazorat ${nz.baho}/10` : ""}\nJoylanmaydi — Studiya OS'da ko'rib chiqing.`, v.brend_id);
      ishlar.push(`#${v.id} sinov — joylanmadi (egasi ko'radi)`); continue;
    }
    if (!(await belgi(v.id, "jarayon", av))) continue;
    const sarlavha = String(n.matnlar?.youtube?.sarlavha || n.sarlavha || v.zanjir?.ssenariy?.nom || `#${v.id}`);
    try {
      // Shu kalendar bandining oldingi versiyasi allaqachon joylangan bo'lsa (nazoratchi rejalangan videoni qayta yasatgan) —
      // bir mavzu ikki marta chiqmasin (26.11 audit: Qurilish Global #178 26.11 23:00 ga rejalangan edi, qayta yasalgan #252
      // esa 27.11 23:00 ga alohida rejalandi — «Wet Windows» ketma-ket ikki kun chiqadi).
      const eski = v.kontent_id ? (await q(`select id, natija->'joylash' j from agent_vazifalar
                      where brend_id = $1 and id <> $2 and kontent_id::text = $3 and tur = 'video' and zanjir->>'avto' = 'joylandi'
                        and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false and natija->'joylash'->>'post_id' is not null
                      order by id desc limit 1`, [v.brend_id, v.id, String(v.kontent_id)]).catch(() => []))[0] : null;
      const eskiVaqt = eski?.j?.vaqt ? String(eski.j.vaqt) : "";
      const eskiOldinda = !!eskiVaqt && Date.parse(`${eskiVaqt}+05:00`) > Date.now() + 20 * 60_000;
      if (eski && !eskiOldinda) {
        // Eski versiya allaqachon chiqqan — yangisi takror bo'lib qolmasin: joylanmaydi, egasi xohlasa paneldan joylaydi
        await belgi(v.id, "takror", "jarayon");
        await OP.jurnal(v.brend_id, `#${v.id} «${sarlavha}» joylanmadi: shu bandning #${eski.id} versiyasi allaqachon chiqqan (takror bo'lardi). Kerak bo'lsa paneldan qo'lda joylang.`, v.id);
        await xabar(`ℹ️ <b>${nom}</b> · «${esc(sarlavha.slice(0, 80))}» (#${v.id}) joylanmadi — shu mavzuning #${eski.id} versiyasi allaqachon chiqqan.`, v.brend_id);
        ishlar.push(`#${v.id} takror — joylanmadi (#${eski.id} chiqqan)`); continue;
      }
      const vaqt = eskiOldinda ? eskiVaqt : await joylashSlot(v);
      const tm = nz?.tafsilot?.matnlar && typeof nz.tafsilot.matnlar === "object" && Object.keys(nz.tafsilot.matnlar).length ? nz.tafsilot.matnlar : undefined;
      const muq = typeof nz?.tafsilot?.muqova === "string" && /^https?:\/\//.test(nz.tafsilot.muqova) ? nz.tafsilot.muqova : undefined; // nazoratchi tanlagan muqova
      // eskiOldinda: shu bandning eski rejali versiyasi ataylab almashtiriladi (pastda bekor qilinadi) — takror to'sig'i chetlanadi
      const r: any = await Z.tezJoyla({ agent_id: v.id, vaqt, matnlar: tm, muqova: muq, majburiy: eskiOldinda });
      await belgi(v.id, "joylandi", "jarayon");
      const qachon = vaqt ? `${vaqt.slice(8, 10)}.${vaqt.slice(5, 7)} ${vaqt.slice(11, 16)} da chiqadi` : "hozir joylandi";
      if (v.suhbat_id) await q(`update chat_xabar set meta = meta || $3::jsonb where suhbat_id = $1 and meta->>'agent_id' = $2`, [v.suhbat_id, String(v.id), JSON.stringify({ joylandi: { sana: new Date().toISOString(), akkauntlar: r.akkauntlar || [], vaqt, avto: true } })]);
      await chatga(v.suhbat_id, `🤖 Avtopilot: «${sarlavha}» ${qachon} → ${(r.akkauntlar || []).join(", ")}${tm ? " (post matnlarini nazoratchi tuzatdi)" : ""}.`);
      await xabar(`🗓 <b>${nom}</b> · avtopilot\n🎬 «${esc(sarlavha)}» ${qachon}${nz?.baho ? ` · nazorat ${nz.baho}/10` : ""}\n${esc((r.akkauntlar || []).join(", "))}\nChiqqach havolalarini yuboraman.`, v.brend_id);
      await OP.jurnal(v.brend_id, `#${v.id} «${sarlavha}» ${qachon} → ${(r.akkauntlar || []).join(", ")} (Zernio post ${r.post_id})`, v.id);
      ishlar.push(`#${v.id} ${qachon}`);
      // Yangi versiya eski versiyaning slotini oldi — eski rejali post bekor qilinadi (hali chiqmagan, almashtirish)
      if (eskiOldinda && eski?.j?.post_id) {
        const o: any = await zernio.rejaliOchir(v.brend_id, String(eski.j.post_id)).catch((e) => ({ ok: false, holat: (e as Error).message }));
        if (o?.ok) {
          await q(`update agent_vazifalar set natija = jsonb_set(coalesce(natija, '{}'::jsonb), '{joylash}', coalesce(natija->'joylash', '{}'::jsonb) || $2::jsonb) where id = $1`,
            [eski.id, JSON.stringify({ ochirildi: true, almashtirildi: v.id })]);
          await OP.jurnal(v.brend_id, `#${eski.id} ning rejali posti (${qachon.replace(" da chiqadi", "")}) yangi versiya #${v.id} bilan almashtirildi — eski post bekor qilindi`, v.id);
        } else {
          await OP.jurnal(v.brend_id, `DIQQAT: #${eski.id} ning rejali postini (Zernio ${eski.j.post_id}) bekor qilib bo'lmadi (${o?.holat ?? "?"}) — #${v.id} bilan bir mavzu ikki marta chiqishi mumkin`, v.id);
          await xabar(`⚠️ <b>${nom}</b> · #${eski.id} ning rejali postini bekor qilib bo'lmadi — yangi versiya #${v.id} bilan bir mavzu ikki marta chiqishi mumkin. Tekshiring.`, v.brend_id);
        }
      }
    } catch (e) {
      // Takror (shu mavzu yaqinda chiqqan / o'xshash post bor) — qayta urinilmaydi: «takror» belgisi, egasiga xabar
      if ((e as any)?.takror) {
        await belgi(v.id, "takror", "jarayon");
        await OP.jurnal(v.brend_id, `#${v.id} «${sarlavha}» joylanmadi — ${(e as Error).message.replace(/^Takror:\s*/, "")}`, v.id);
        await xabar(`ℹ️ <b>${nom}</b> · «${esc(sarlavha.slice(0, 80))}» (#${v.id}) joylanmadi — takror bo'lardi: ${esc((e as Error).message.replace(/^Takror:\s*/, "").slice(0, 300))}`, v.brend_id);
        ishlar.push(`#${v.id} takror — joylanmadi`);
      } else await qaytaUrin(v, av, "jarayon", `«${sarlavha.slice(0, 60)}» ni joylash`, (e as Error).message, ishlar);
    }
   } catch (e) { console.error("avtopilot vazifa", v.id, e); ishlar.push(`#${v.id} kutilmagan xato: ${(e as Error).message.slice(0, 160)}`); }
  }
  // Operator: qotib qolgan ishlarni qayta navbatga, joylangan postlar havolasi bilan hisobot
  ishlar.push(...(await OP.qotganlar().catch((e) => { console.error("operator qotgan", e); return [] as string[]; })));
  ishlar.push(...(await OP.havolalar().catch((e) => { console.error("operator havola", e); return [] as string[]; })));
  // Keyin ulangan akkauntlar: oldindan rejalangan postlarga ham qo'shiladi (Ingliz tili — Instagram 24.11)
  ishlar.push(...(await OP.rejaliToldir().catch((e) => { console.error("operator toldir", e); return [] as string[]; })));
  // O'chirish faqat egasi ruxsati bilan: muddati o'tgan bandlar — egasidan bitta jamlangan so'rov; 72 soat javobsiz so'rovlar eskiradi
  {
    const O = await import("./ochirish");
    ishlar.push(...(await O.otganBandlarSorov(qulf).catch((e) => { console.error("operator bandlar", e); return [] as string[]; })));
    ishlar.push(...(await O.eskirt().catch((e) => { console.error("ochirish eskirt", e); return [] as string[]; })));
  }
  // Nazoratchi: pauzadagi loyihalar (vazifalar → tekshiruv), birinchi holat tahlili
  ishlar.push(...(await N.tick(qulf).catch((e) => { console.error("nazorat tick", e); return [] as string[]; })));
  // Sinov loyihasi (sozlama.sinov_mavzular): bir martalik sinov ssenariylari
  ishlar.push(...(await sinovBuyurtmalar().catch((e) => { console.error("avtopilot sinov", e); return [] as string[]; })));
  ishlar.push(...(await almashtirNazorat().catch((e) => { console.error("avtopilot almashtir", e); return [] as string[]; })));
  // Rejadagi yaqin bandlar: reja tasdiqlangach 08:00 ni kutmasdan ssenariy buyuriladi
  ishlar.push(...(await bandlar().catch((e) => { console.error("avtopilot bandlar", e); return [] as string[]; })));
  // Navbat itaruvchi: navbatda qolgan ishlar uchun agentni chaqiradi (har agent turi alohida; 6 turtkidan keyin ham olinmasa — xato)
  ishlar.push(...(await OP.navbatTurtki().catch((e) => { console.error("operator navbat", e); return [] as string[]; })));
  return { ok: true, ishlar };
}

// Jadval v6 (egasi qarori 2026-11-26): loyihaning oynalari «Boshqaruv → Jadval» sozlamasidan avtomatik hisoblanadi
// (chastota, joylash vaqti, jadvalda yoq/o'ch). Eski «slot» faqat moslik uchun saqlanadi — tartibga ta'sir qilmaydi.
export async function slotBer(_brendId: number): Promise<number> { return 0; }

async function jadvalJL(): Promise<JL[]> {
  const { jadvalLoyihalar } = await import("./jadval");
  return jadvalLoyihalar();
}
const TOXTAGAN_HOLAT = ["pauza", "toxtat_taklifi", "toxtatildi"];

// Bandga video kerakmi (k — kontent_reja aliasi). Ikki holat:
//  1) «goya» band, unga hali ish boshlanmagan (yoki faqat 6 soatdan eski xato bor);
//  2) «o'lik» band: bandning ENG OXIRGI zanjir vazifasi (ssenariy/namuna/video) bekor qilingan, lekin band o'zi
//     «ssenariy / ishlab_chiqarish / tayyor» holatida qolib ketgan. Bunday bandni hech kim davom ettirmaydi
//     (avtopilot faqat «goya» ni oladi, bekor video joylanmaydi), kunning band soni esa to'lgan hisoblanadi —
//     kun postsiz qoladi (03.12 audit: Avtomobil 15.12 «halqa» bandi «tayyor», videosi #760 bekor).
//     Ishlab turgan vazifa (navbatda / ishlanmoqda) bo'lsa — kutamiz; band bo'yicha post allaqachon joylangan bo'lsa — tegmaymiz.
const BEKOR_AVTO = ["bekor", "ochirildi", "v5_otish", "pauza_bekor"];
const BAND_ISH_KERAK = `(
  (k.holat = 'goya' and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text and (v.holat <> 'xato' or v.updated_at > now() - interval '6 hours')))
  or (k.holat in ('goya', 'ssenariy', 'ishlab_chiqarish', 'tayyor')
      and exists (select 1 from (select v.holat, coalesce(v.zanjir->>'avto', '') avto, v.updated_at from agent_vazifalar v
                                 where v.kontent_id::text = k.id::text and v.bosqich in ('ssenariy', 'namuna', 'video') order by v.id desc limit 1) o
                  where (o.holat = 'bekor' or o.avto in (${BEKOR_AVTO.map((x) => `'${x}'`).join(", ")})) and o.updated_at < now() - interval '30 minutes')
      and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text
                        and (v.holat in ('navbatda', 'ishlanmoqda', 'joylandi') or v.zanjir->>'avto' in ('joylandi', 'takror'))))
  -- Egasi rejali videoni almashtirishni buyurgan (izohda [ALMASHTIR]): eski video «joylandi» bo'lsa ham band qayta ishga olinadi.
  -- Yangi versiya joylanganda avtopilot eski rejali postni bekor qiladi (eskiOldinda); oxirgi 12 soatda boshlangan ish bo'lsa — takror boshlanmaydi.
  or (k.holat = 'goya' and coalesce(k.izoh, '') like '%[ALMASHTIR]%' and k.sana >= (now() at time zone 'Asia/Tashkent')::date
      and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text and v.bosqich in ('ssenariy', 'namuna', 'video')
                        and v.created_at > now() - interval '12 hours' and (v.holat <> 'xato' or v.updated_at > now() - interval '6 hours'))))`;

// O'lik bandni qayta «goya» ga qaytaramiz: zanjir uni odatdagidek «ssenariy → ishlab_chiqarish → chiqdi» ga o'tkazadi
// va kalendarda eski «tayyor» yozuvi qolmaydi. Jurnalga sababi yoziladi.
async function bandTiklash(k: any, brendId: number): Promise<void> {
  if (!k || k.holat === "goya") return;
  await q(`update kontent_reja set holat = 'goya', updated_at = now() where id::text = $1 and holat in ('ssenariy', 'ishlab_chiqarish', 'tayyor')`, [String(k.id)]).catch(() => {});
  const o = (await q(`select id, holat, zanjir->>'avto' avto from agent_vazifalar where kontent_id::text = $1 and bosqich in ('ssenariy', 'namuna', 'video') order by id desc limit 1`, [String(k.id)]).catch(() => []))[0];
  await OP.jurnal(brendId, `${k.sana} «${String(k.nom).slice(0, 80)}» bandi «${k.holat}» holatida qolib ketgan edi${o ? `, videosi/ssenariysi #${o.id} bekor qilingan (${o.avto || o.holat})` : ""} — kun postsiz qolmasin, band qayta ishga olindi`, o?.id ?? null).catch(() => {});
}

// Ritm: har loyiha o'z oynasida — oyna boshida menejer ishi (oldingi video tahlili, raqobatchilar, reja tahlili, strategiya, reja),
// keyin shu oynaning videosi (band bo'lmasa — reja bo'yicha o'zi yaratadi) → ssenariy → avtopilot tanlaydi → video → joylash.
// Oynadan tashqarida yangi ish boshlanmaydi (boshlangani tugatiladi).
// Sinov loyihasi (egasi 2026-12-13, «Mono hikoyalar»): sozlama.sinov_mavzular dagi mavzularga BIR MARTA to'liq avtonom ssenariy buyuriladi
// (kalendar bandisiz). Ro'yxat avval atomik olib tashlanadi — takror buyurtma bo'lmaydi. Video tayyor bo'lgach joylash_toxtat tufayli joylanmaydi.
async function sinovBuyurtmalar(): Promise<string[]> {
  const out: string[] = [];
  await zernio.jadval(); // bir martalik loyiha yaratish (zernio.ts) soatlik tick'da ham ishlasin — egasi ilovani ochishini kutmaydi
  const br = await q(`select id, nom from brendlar where sozlama ? 'sinov_mavzular' and coalesce((sozlama->>'arxiv')::boolean, false) = false order by id`);
  for (const b of br) {
    const ol = await q(`with o as (select sozlama->'sinov_mavzular' m from brendlar where id = $1)
                        update brendlar set sozlama = sozlama - 'sinov_mavzular' from o where brendlar.id = $1 and brendlar.sozlama ? 'sinov_mavzular' returning o.m`, [b.id]);
    const mavzular: string[] = Array.isArray(ol[0]?.m) ? ol[0].m.map(String).filter(Boolean).slice(0, 3) : [];
    for (const [i, mavzu] of mavzular.entries()) {
      const r: any = await Z.ssenariyBuyurtma({ loyiha: b.id, mavzu, rejim: "toliq", tur: "hikoya", format: "shorts",
        izoh: `SINOV VIDEO ${i + 1}/${mavzular.length}: yangi loyiha, egasi ko'rib chiqadi (joylanmaydi). Brendbuk bilim/loyihalar/mono/brendbuk.md va uslub «Mono chiziq» (bilim/media-kit/mono) — qat'iy.` })
        .catch((e) => ({ xato: (e as Error).message }));
      if (r?.xato) out.push(`${b.nom}: sinov ssenariy xato — ${r.xato}`);
      else { out.push(`${b.nom}: sinov ssenariy ${i + 1} → #${r.agent_id}`); await OP.jurnal(b.id, `Sinov ssenariy ${i + 1}/${mavzular.length}: ${mavzu.slice(0, 160)}`, r.agent_id).catch(() => {}); }
    }
  }
  return out;
}

async function bandlar(): Promise<string[]> {
  const out: string[] = [];
  const L = await jadvalJL();
  const j = joriyOyna(L);
  const bugun = j.sana;
  const br = await q(`select id, nom, tartib, sozlama from brendlar where sozlama->>'rejim' = 'toliq' and coalesce((sozlama->>'arxiv')::boolean, false) = false order by id`);
  for (const b of br) {
    // Egasi loyihani jadvaldan chiqargan — yangi ish boshlanmaydi (boshlangani tugatiladi)
    if (b.sozlama?.jadval === false) continue;
    // Egasi pauzasi (Boshqaruv): shu sanagacha yangi ish yo'q (boshlangani tugatiladi)
    if (/^\d{4}-\d\d-\d\d$/.test(String(b.sozlama?.pauza_gacha || "")) && b.sozlama.pauza_gacha >= bugun) continue;
    // Yoqilgandan beri boshlang'ich audit bo'lmagan bo'lsa (masalan, yoqish paytida tushib qolgan) — oynani kutmasdan audit va reja
    const audit = await q(`select holat, created_at > now() - interval '12 hours' yaqin from agent_vazifalar where brend_id = $1 and bosqich = 'reja' and zanjir->>'audit' = 'true'
                           and created_at >= coalesce(($2)::timestamptz, '-infinity'::timestamptz) order by id desc limit 3`, [b.id, b.sozlama?.toliq_sana || null]);
    if (!audit.some((a: any) => a.holat !== "xato" || a.yaqin)) {
      if (!(await qulf(`avto_audit_${b.id}`, 12))) continue;
      const { boshlash } = await import("./menejer");
      const r: any = await boshlash(b.id).catch((e) => ({ xato: (e as Error).message }));
      out.push(`${b.nom}: boshlang'ich audit ${r.xato ? "xato — " + r.xato : "#" + r.agent_id}`);
      continue;
    }
    if (TOXTAGAN_HOLAT.includes(String(b.sozlama?.avto_holat || ""))) continue;
    const l = L.find((x) => x.id === b.id) || jlDan(b, bugun);
    // Hozir bir nechta oyna ochiq bo'lishi mumkin (egasi qo'lda oynalar bergan) — shu loyihaniki
    const oyna = j.faol.find((o) => o.id === b.id) || null;
    if (!oyna) {
      // Kechikkan kun: oyna o'tib ketgan, bugungi band hali boshlanmagan va joylashgacha ≥ 3 soat bo'lsa — darhol boshlaymiz
      const r = await kechikkanBand(b, bugun, l, L).catch((e) => `${b.nom}: kechikkan band xato — ${(e as Error).message}`);
      if (r) out.push(r);
      continue;
    }
    // 1) Oyna boshida bir marta: menejer ishi shu loyiha uchun (Telegram'ga qisqa hisobot ham)
    if (await qulf(`oyna_${oyna.kalit}`, 30)) {
      const { ishla } = await import("./menejer");
      const r: any = await ishla({ brend: b.id, slot: true }).catch((e) => ({ xato: (e as Error).message }));
      out.push(`${b.nom}: oyna boshlandi (${oyna.matn})${r?.xato ? " — xato: " + r.xato : ""}`);
    }
    // 2) Reja yoki tahlil ishlanayotgan bo'lsa — tugashini kutamiz (video yangi saboq va reja bilan qilinsin)
    const kut = await q(`select 1 from agent_vazifalar where brend_id = $1 and bosqich in ('reja', 'video_tahlil') and holat not in ('bajarildi','joylandi','xato','bekor','rad','tasdiq','tasdiqlandi') and created_at > now() - interval '1 day' limit 1`, [b.id]);
    if (kut.length) continue;
    // 3) Ritmga o'tish: faol haftalik reja joriy ritmdagi videolar sonidan kam bo'lsa — haftani shu ritmda qayta rejalash (bir marta)
    const fh = (await q(`select id, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir from loyiha_reja where brend_id = $1 and davr = 'hafta' and holat = 'faol' and bosh <= $2 and oxir >= $2 order by id desc limit 1`, [b.id, bugun]))[0];
    if (fh) {
      const kerak = davrIshlari(bugun, fh.oxir, l).reduce((s, x) => s + x.soni, 0);
      const bor = Number((await q(`select count(*)::int n from kontent_reja where brend_id = $1 and holat <> 'bekor' and coalesce(turi,'video') = 'video' and sana between $2 and $3`, [b.id, bugun, fh.oxir]))[0]?.n ?? 0);
      if (bor < kerak && (await qulf(`ritm6_${b.id}_${fh.id}_${l.chastota}_${l.bosh}`, 24 * 60))) {
        const r: any = await R.rejaBuyurtma({ loyiha: b.id, davr: "hafta", bosh: bugun, suhbat: b.sozlama?.menejer_suhbat || null, manba: "menejer", almashtir: true, izoh: `Ritm (egasi «Boshqaruv → Jadval» da belgilagan): ${chastotaMatn(l.chastota)}, joylash ${l.vaqt}. Haftani shu ritmda qayta rejalashtir; boshlanmagan eski bandlar bekor qilinadi. Bu ritmni o'zgartirma.` });
        if (!r?.xato) { out.push(`${b.nom}: ritm bo'yicha haftalik reja #${r.agent_id}`); continue; }
      }
    }
    // 3a) Egasi rejali videoni almashtirishni buyurgan band ([ALMASHTIR], 2026-12-17): shu oynada video allaqachon yasalgan
    // bo'lsa ham band qayta yasaladi (yangi mavzu bilan); yangi versiya joylanganda eski rejali post bekor qilinadi.
    {
      const alm = (await q(`select k.id, k.nom, k.holat, to_char(k.sana, 'YYYY-MM-DD') sana, k.video_turi, k.uslub, k.format from kontent_reja k
                            where k.brend_id = $1 and coalesce(k.turi, 'video') = 'video' and k.sana = $2 and coalesce(k.izoh, '') like '%[ALMASHTIR]%' and ${BAND_ISH_KERAK}
                            order by k.vaqt nulls last limit 1`, [b.id, oyna.sana]).catch(() => []))[0];
      if (alm && (await qulf(`almashtir_band_${alm.id}`, 60))) {
        const sid: string | null = b.sozlama?.menejer_suhbat || null;
        const r: any = await Z.ssenariyBuyurtma({ loyiha: b.id, kontent_id: alm.id, mavzu: alm.nom, tur: alm.video_turi || null, uslub: alm.uslub || null, format: alm.format || null, suhbat: sid });
        if (r?.xato) { out.push(`${b.nom}: almashtirish ssenariysi xato — ${r.xato}`); continue; }
        await OP.jurnal(b.id, `Egasi buyurgan almashtirish: ${alm.sana} «${String(alm.nom).slice(0, 80)}» — ssenariy boshlandi (#${r.agent_id}); yangi video eski rejali post o'rnini oladi`, r.agent_id).catch(() => {});
        out.push(`${b.nom}: ${alm.sana} almashtirish → ssenariy #${r.agent_id}`);
        continue;
      }
    }
    // 4) Shu oynaning videosi. Shu oynada video ishi allaqachon boshlangan bo'lsa — ikkinchisi boshlanmaydi
    const bugungi = await q(`select 1 from agent_vazifalar where brend_id = $1 and bosqich in ('ssenariy','video') and created_at >= $2::timestamptz and holat <> 'xato' limit 1`, [b.id, oynaBoshISO(oyna)]);
    if (bugungi.length) continue;
    let k = (await q(`select k.id, k.nom, k.holat, to_char(k.sana, 'YYYY-MM-DD') sana, k.video_turi, k.uslub, k.format from kontent_reja k
                      where k.brend_id = $1 and coalesce(k.turi, 'video') = 'video' and k.sana = $2 and ${BAND_ISH_KERAK}
                      order by k.vaqt nulls last limit 1`, [b.id, oyna.sana]))[0];
    // Shu kunning bandlari ritm bo'yicha to'lgan va tayyor bo'lsa — oyna bo'sh turmaydi: NAVBATDAGI (kelajakdagi) bandni oldindan
    // tayyorlaydi (egasi 2026-11-26: «oyna vaqtida shu loyiha ishlashi kerak»). Bitta oynada bitta video — ritm buzilmaydi.
    const bandSon = Number((await q(`select count(*)::int n from kontent_reja where brend_id = $1 and sana = $2 and coalesce(turi, 'video') = 'video' and holat <> 'bekor'`, [b.id, oyna.sana]))[0]?.n ?? 0);
    let oldindan = false;
    if (!k && bandSon >= kunSoni(l, oyna.sana)) {
      k = (await q(`select k.id, k.nom, k.holat, to_char(k.sana, 'YYYY-MM-DD') sana, k.video_turi, k.uslub, k.format from kontent_reja k
                    where k.brend_id = $1 and coalesce(k.turi, 'video') = 'video' and k.sana > $2 and k.sana <= $3 and ${BAND_ISH_KERAK}
                    order by k.sana, k.vaqt nulls last limit 1`, [b.id, oyna.sana, kunQ(oyna.sana, 10)]))[0];
      if (!k) {
        // Kalendar bo'sh: navbatdagi ritm kuniga band qo'yamiz va shuni tayyorlaymiz
        const d = Array.from({ length: 10 }, (_, i) => kunQ(oyna.sana, i + 1)).find((x) => kunSoni(l, x) > 0);
        if (!d) continue;
        k = (await q(`insert into kontent_reja (nom, turi, holat, sana, vaqt, brend_id, reja_id, izoh) values ($1, 'video', 'goya', $2, $3, $4, $5, $6) returning id, nom, to_char(sana,'YYYY-MM-DD') sana, video_turi, uslub, format`,
          ["Navbatdagi video (mavzu — reja va saboqlar bo'yicha)", d, l.vaqt, b.id, fh?.id ?? null, `Avtopilot yaratdi (ritm: ${chastotaMatn(l.chastota)}; oyna ${oyna.matn} da oldindan tayyorlanadi). Mavzuni o'zing tanla: faol reja, maqsad va saboqlar asosida; oxirgi videolarni takrorlama.`]))[0];
      }
      oldindan = true;
    }
    if (!(await qulf(`avto_band_${oyna.kalit}`, 30))) continue;
    if (!k) {
      k = (await q(`insert into kontent_reja (nom, turi, holat, sana, vaqt, brend_id, reja_id, izoh) values ($1, 'video', 'goya', $2, $3, $4, $5, $6) returning id, nom, to_char(sana,'YYYY-MM-DD') sana, video_turi, uslub, format`,
        ["Navbatdagi video (mavzu — reja va saboqlar bo'yicha)", oyna.sana, oyna.nashr, b.id, fh?.id ?? null, `Avtopilot yaratdi (ritm: ${chastotaMatn(l.chastota)}). Mavzuni o'zing tanla: faol haftalik/oylik reja, yillik maqsad va saboqlar asosida; oxirgi videolarni takrorlama.`]))[0];
      out.push(`${b.nom}: ${oyna.sana} ${oyna.nashr} uchun band yaratildi`);
    }
    const sid: string | null = b.sozlama?.menejer_suhbat || null;
    const avtoMavzu = String(k.nom).startsWith("Navbatdagi video");
    await bandTiklash(k, b.id);
    const r: any = await Z.ssenariyBuyurtma({ loyiha: b.id, kontent_id: k.id, mavzu: avtoMavzu ? undefined : k.nom, tur: k.video_turi || null, uslub: k.uslub || null, format: k.format || null, suhbat: sid });
    if (r?.xato) { out.push(`${b.nom}: ssenariy xato — ${r.xato}`); continue; }
    await q(`insert into menejer_jurnal (brend_id, sana, amal, matn, agent_id) values ($1, $2, 'avto_ssenariy', $3, $4)`, [b.id, bugun, `${k.sana} ${k.nom}`.slice(0, 1000), r.agent_id]).catch(() => {});
    await chatga(sid, `📝 Avtopilot (oyna ${oyna.matn}): ${avtoMavzu ? "bugungi video" : `«${k.nom}»`} uchun Opus ssenariy variantlarini yozyapti (#${r.agent_id}). Tavsiya qilingan variant o'zi tanlanadi.`, { model: "claude-agent", agent_id: r.agent_id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: b.id, bosqich: "ssenariy", rejim: "toliq", menejer: true });
    out.push(`${b.nom}: ${k.sana} → ssenariy #${r.agent_id}${oldindan ? " (oldindan — bugungisi tayyor)" : ""}`);
  }
  return out;
}

// [ALMASHTIR] bandi: yangi versiya joylash vaqtidan 25 daqiqa oldingacha tayyor bo'lmasa — eski (egasi rad etgan) rejali post
// baribir chiqmasin (egasi 2026-12-17: takror mavzu va noto'g'ri mashina). Eski post bekor qilinadi, egasiga xabar.
async function almashtirNazorat(): Promise<string[]> {
  const out: string[] = [];
  const l = await q(`select k.id::text id, k.brend_id, k.nom, to_char(k.sana,'YYYY-MM-DD') sana, to_char(k.vaqt,'HH24:MI') vaqt from kontent_reja k
                     where coalesce(k.izoh, '') like '%[ALMASHTIR]%' and k.sana = (now() at time zone 'Asia/Tashkent')::date`).catch(() => []);
  for (const k of l as any[]) {
    const soat = String(k.vaqt || "20:00");
    if (Date.parse(`${k.sana}T${soat}:00+05:00`) - Date.now() > 25 * 60_000) continue;
    const jl = await q(`select id, natija->'joylash'->>'post_id' post_id, created_at from agent_vazifalar where kontent_id::text = $1 and tur = 'video' and zanjir->>'avto' = 'joylandi'
                        and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false and natija->'joylash'->>'post_id' is not null order by id`, [k.id]).catch(() => []);
    // Bitta joylangan versiya qolgan va u 12 soatdan eski — demak yangisi ulgurmadi, eskisi egasi rad etgan
    if (jl.length !== 1 || Date.now() - Date.parse(jl[0].created_at) < 12 * 3600_000) continue;
    if (!(await qulf(`almashtir_${k.id}`, 120))) continue;
    const o: any = await zernio.rejaliOchir(Number(k.brend_id), String(jl[0].post_id)).catch((e) => ({ ok: false, holat: (e as Error).message }));
    if (o?.ok) await q(`update agent_vazifalar set natija = jsonb_set(coalesce(natija, '{}'::jsonb), '{joylash}', coalesce(natija->'joylash', '{}'::jsonb) || '{"ochirildi": true}'::jsonb) where id = $1`, [jl[0].id]);
    await OP.jurnal(Number(k.brend_id), `[ALMASHTIR] «${String(k.nom).slice(0, 80)}»: yangi versiya ${soat} gacha tayyor bo'lmadi — eski rejali post (#${jl[0].id}) ${o?.ok ? "bekor qilindi" : `bekor qilinmadi (${o?.holat ?? "?"})`}`, jl[0].id).catch(() => {});
    await xabar(`⚠️ Bugungi almashtiriladigan video ${soat} gacha tayyor bo'lmadi — eski post ${o?.ok ? "bekor qilindi, bugun post chiqmaydi" : "bekor qilinmadi, tekshiring"}.`, Number(k.brend_id));
    out.push(`almashtir ${k.sana}: eski post ${o?.ok ? "bekor" : "bekor bo'lmadi"}`);
  }
  return out;
}

async function kechikkanBand(b: any, bugun: string, l: JL, L: JL[]): Promise<string | null> {
  if (!kunSoni(l, bugun)) return null; // bugun bu loyihaning navbati emas
  // Faqat bugungi oynasi O'TIB KETGAN video uchun (2026-11-25/26 audit: yarim tunda oynasi hali oldinda bo'lgan Avtomobil,
  // Ingliz tili va Qurilish Global ham «Ish oynasi o'tib ketgan» deb boshlab yuborildi — ish tunga to'planib, ritm buzilardi)
  const hd = hozirTosh().daq;
  const otgan = kunOynalari(bugun, L).filter((o) => o.id === b.id && o.oxir <= hd).length;
  if (!otgan) return null;
  const soat = l.vaqt;
  if (Date.parse(`${bugun}T${soat}:00+05:00`) - Date.now() < 3 * 3600_000) return null;
  const k = (await q(`select k.id, k.nom, k.holat, to_char(k.sana, 'YYYY-MM-DD') sana, k.video_turi, k.uslub, k.format from kontent_reja k
                      where k.brend_id = $1 and k.sana = $2 and coalesce(k.turi, 'video') = 'video' and ${BAND_ISH_KERAK}
                      order by k.vaqt nulls last limit 1`, [b.id, bugun]))[0];
  if (!k) return null;
  // Bugun shu loyihada video ishi kunlik sondan ko'p boshlanmasin
  const boshlangan = Number((await q(`select count(*)::int n from agent_vazifalar where brend_id = $1 and bosqich = 'ssenariy' and created_at >= $2::timestamptz and holat <> 'xato'`,
    [b.id, new Date(Date.parse(`${bugun}T00:00:00+05:00`)).toISOString()]))[0]?.n ?? 0);
  if (boshlangan >= Math.min(otgan, kunSoni(l, bugun))) return null;
  if (!(await qulf(`kechikkan_${b.id}_${bugun}_${boshlangan}`, 20))) return null;
  const sid: string | null = b.sozlama?.menejer_suhbat || null;
  const avtoMavzu = String(k.nom).startsWith("Navbatdagi video");
  await bandTiklash(k, b.id);
  const r: any = await Z.ssenariyBuyurtma({ loyiha: b.id, kontent_id: k.id, mavzu: avtoMavzu ? undefined : k.nom, tur: k.video_turi || null, uslub: k.uslub || null, format: k.format || null, suhbat: sid });
  if (r?.xato) return `${b.nom}: kechikkan band — ssenariy xato: ${r.xato}`;
  await OP.jurnal(b.id, `Ish oynasi o'tib ketgan, lekin bugungi «${String(k.nom).slice(0, 80)}» bo'sh qolmasin — ssenariy boshlandi (#${r.agent_id}), ${soat} da chiqishi kerak`, r.agent_id);
  await chatga(sid, `📝 Avtopilot: bugungi «${k.nom}» uchun ish oynasi o'tib ketgan edi — kun bo'sh qolmasligi uchun ssenariy hozir yozilmoqda (#${r.agent_id}).`, { model: "claude-agent", agent_id: r.agent_id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: b.id, bosqich: "ssenariy", rejim: "toliq", menejer: true });
  return `${b.nom}: kechikkan bugungi band → ssenariy #${r.agent_id}`;
}

// Fon chaqiruvi: avtopilot tick'i alohida funksiyada ishlaydi (javobni 1.5 s dan ortiq kutmaymiz — u o'zi oxirigacha ishlaydi).
// Bitta instansiyada 45 s da bir martadan ko'p yubormaymiz.
let oxirgiFon = 0;
export async function fonda(host?: string | null) {
  if (Date.now() - oxirgiFon < KUTISH_MS) return;
  oxirgiFon = Date.now();
  const h = host && !/localhost|127\.0\.0\.1/.test(host) ? host : (process.env.APP_URL || "https://personal-02.vercel.app").replace(/^https?:\/\//, "");
  await fetch(`https://${h}/api/menejer?avtopilot=1`, { signal: AbortSignal.timeout(1500) }).catch(() => {});
}

// ---------------- Har videodan keyin tahlil (to'liq avtonom, joylangandan 48 soat o'tgach) ----------------
// Natija kanal o'rtachasi bilan solishtiriladi; hook, tur, uslub, uzunlik, vaqt bo'yicha saboq xotiraga yoziladi —
// keyingi ssenariy va rejalar shu saboqlar bilan tuziladi. Vizual uslub egasi tasdiqlagan (v3) — saboq faqat shu uslub ichidagi texnikalar uchun.
const API = `${(process.env.APP_URL || "https://personal-02.vercel.app").replace(/\/+$/, "")}/api/os`;
const agentApi = (misol: string) => `curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" -d '${misol}'`;

export async function videoTahlilBuyurtma(vid: number, suhbat: string | null) {
  const v = (await q(`select id, brend_id, kontent_id, natija, zanjir from agent_vazifalar where id = $1`, [vid]))[0];
  if (!v) return { xato: "Video topilmadi" };
  const n = v.natija || {}, ss = v.zanjir?.ssenariy || {};
  const [st, pt] = await Promise.all([zernio.loyihaStat(v.brend_id, 28).catch(() => null), zernio.postlarTahlil(v.brend_id, 45).catch(() => null)]);
  const postlar = (pt?.yangi || []).slice(0, 10).map((p: any) => `- ${p.sana} ${p.platforma}: ${p.korish} ko'rish, ${p.layk} layk, ${p.izoh} izoh — «${String(p.matn).slice(0, 90).replace(/\s+/g, " ")}»${p.post_id ? ` [${p.post_id}]` : ""}`).join("\n");
  const j = st?.jami || {};
  // Eng kuchli va eng zaif videolar bilan solishtirish jadvali (egasi 2026-12-14: «yaxshi natija bergan videodan o'rganib, har videodan keyin tuzat»)
  const qator = (p: any) => `- ${p.sana} ${p.platforma}: ${p.korish} ko'rish · ${p.layk} layk · ${p.ulashish ?? "?"} ulashish · ${p.saqlash} saqlash · ${p.izoh} izoh · ${p.uzunlik ?? "?"} s · skip ${p.skip ?? "?"}% · o'rtacha tomosha ${p.tomosha_ms != null ? (p.tomosha_ms / 1000).toFixed(1) + " s" : "?"} — «${String(p.matn).slice(0, 80).replace(/\s+/g, " ")}»`;
  const top = (pt?.top || []).filter((p: any) => p.korish > 0);
  const reyting = top.length ? `ENG KUCHLI 5 (ko'rish bo'yicha, 45 kun):\n${top.slice(0, 5).map(qator).join("\n")}\nENG ZAIF 3 (shu ro'yxatdan):\n${top.slice(-3).map(qator).join("\n")}` : "";
  const buyruq = `Studiya OS chatidan VIDEO TAHLILI: «${String(ss.nom || n.sarlavha || `#${v.id}`).slice(0, 120)}» (#${v.id})
Loyiha: brend_id ${v.brend_id} · Rejim: toliq (egasi aralashmaydi — saboqni o'zing chiqarasan)

VIDEO: tur ${ss.tur || v.zanjir?.tur || "?"}, uslub ${ss.uslub || "?"}${Array.isArray(ss.uslublar) && ss.uslublar.length ? ` (${ss.uslublar.join(", ")})` : ""}, format ${v.zanjir?.format || n.format || "?"}, uzunlik ${n.davomiylik || ss.uzunlik || "?"} s, joylandi ${n.joylash?.sana || "?"}${n.joylash?.vaqt ? ` (rejalangan ${n.joylash.vaqt})` : ""}, post ${n.joylash?.post_id || "?"}
Hook: ${String(ss.hook || "?").slice(0, 300)}
Caption: ${String(n.caption || "").slice(0, 300)}

KANAL (28 kun, Zernio): ${JSON.stringify(j).slice(0, 350)}; obunachilar ${JSON.stringify(st?.obunachi ?? "?").slice(0, 200)}
OXIRGI POSTLAR (Zernio, shu video ichida — sana va matn bo'yicha top):
${postlar || "- ma'lumot yo'q"}
${reyting}

VAZIFA (Opus):
1. Shu videoning natijasini kanal o'rtachasi va oxirgi videolar bilan solishtir (ko'rish, layk/izoh ulushi; YouTube'da bo'lsa — saqlab qolish). Raqam to'qima; ma'lumot kam bo'lsa — shuni ayt.
2. Nima ishladi / nima ishlamadi: hook (birinchi 2 s), video turi, mavzu, uzunlik, vizual uslub, joylash vaqti. Har biriga bir qatorli xulosa.
3. Saboqlarni yoz (keyingi ssenariy va rejalar shundan foydalanadi; teg bilan boshlang: [hook] [tur] [uslub] [mavzu] [uzunlik] [vaqt]):
   ${agentApi(`{"action":"xotiraYoz","brend_id":${v.brend_id},"yozuvlar":[{"tur":"saboq","matn":"[hook] ..."},{"tur":"natija","matn":"#${v.id}: <ko'rish, layk, kanal o'rtachasiga nisbatan>"}]}`)}
4. Profil: "ishlagan"/"ishlamagan" maydonlarini yangila: ${agentApi(`{"action":"profilYoz","brend_id":${v.brend_id},"profil":{"ishlagan":"...","ishlamagan":"..."}}`)}
5. Vizual (loyihaning tasdiqlangan uslubi — o'zgarmaydi; karta: ${JSON.stringify(v.zanjir?.namuna?.karta?.nom || v.zanjir?.ssenariy?.uslub_nom || "?")}): shu uslub ICHIDA nima ishladi — [uslub] saboq yoz (kompozitsiya, kamera, o'tishlar, matn animatsiyasi, real media tanlovi: nima qolsin, nima takrorlanmasin). Uslubning o'zini almashtirish kerak deb hisoblasang — faqat tur "kerak" bilan egasiga yoz.
5a. FORMAT SOLISHTIRUVI (egasi 2026-12-14: har 3-video A/B/C savol, qolgani hayotiy hikoya): 13.12 dan keyingi videolarni ikki guruhga ajrat (A/B/C savol — captionda A/B/C yoki «Kim …?» variantlari; hikoya — qolgani) va o'rtacha ko'rish, ulashish, saqlash, skip ni solishtir; xulosani [format] saboq qilib yoz (har guruhda ≥ 2 video bo'lmasa — «hali erta» de).
5b. HALQA (egasi 2026-12-14, MAJBURIY): shu videoni ENG KUCHLI 5 talik bilan solishtir — kuchlilarda bor, bunda yo'q bo'lgan BITTA eng muhim farqni top (hook gapi, dilemma, uzunlik, mavzu turi, ovoz, kamera, CTA, vaqt) va KEYINGI videoga bitta aniq, tekshirsa bo'ladigan tuzatish yoz (raqam bilan: «hook birinchi gapida savol», «≤ 36 s», «javob kutilmagan bo'lsin» kabi). Keyingi ssenariy, video va nazoratchi shu qatorni majburiy oladi:
   ${agentApi(`{"action":"xotiraYoz","brend_id":${v.brend_id},"yozuvlar":[{"tur":"niyat","matn":"[keyingi] <bitta tuzatish> — sabab: #${v.id} <raqam> vs eng kuchli <raqam>"}]}`)}
6. Keyingi o'zgarishlar (egasi «Avtonom agent» panelida ko'radi): tur "niyat" — 1–3 ta aniq niyat, teg bilan: [vizual] [ovoz] [uslub] [hook] [mavzu] [format] [vaqt] — nimani, qaysi videodan, nega (raqam bilan). Biror narsa yetishmasa (akkaunt, ovoz, footage manbasi, ruxsat) — tur "kerak":
   ${agentApi(`{"action":"xotiraYoz","brend_id":${v.brend_id},"yozuvlar":[{"tur":"niyat","matn":"[hook] ..."}]}`)}
7. Video jiddiy xato bilan chiqqan bo'lsa (noto'g'ri fakt, buzilgan ovoz yoki kadr, boshqa loyiha materiali) — uni o'chirishni egasidan so'ra (faqat past ko'rish o'chirish sababi emas):
   ${agentApi(`{"action":"ochirishSorov","kim":"avtonom","agent_id":<shu vazifa id>,"brend_id":${v.brend_id},"tur":"video","idlar":[${v.id}],"sabab":"aniq xato — oddiy tilda"}`)} — egasi «Ha, o'chir» bosgandagina Studiya OS'dan va kanaldan o'chadi; kutma.
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Natija\\n...\\n### Ishladi / ishlamadi\\n...\\n### Keyingi videoga","qisqa":"2 qator: natija va eng muhim saboq","takliflar":[]}`;
  const id = await Z.navbat({ tur: "tahlil", bosqich: "video_tahlil", buyruq, brend: v.brend_id, rejim: "toliq", suhbat, taxmin: 10, zanjir: { video_id: v.id } });
  await q(`update agent_vazifalar set zanjir = coalesce(zanjir, '{}'::jsonb) || jsonb_build_object('tahlil', $2::int) where id = $1`, [v.id, id]);
  if (suhbat) await chatga(suhbat, `📊 Avtopilot: «${String(ss.nom || `#${v.id}`).slice(0, 80)}» natijasi tahlil qilinmoqda (#${id}) — saboqlar keyingi videolarga kiradi.`, { model: "claude-agent", agent_id: id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: v.brend_id, bosqich: "video_tahlil", rejim: "toliq", menejer: true });
  return { agent_id: id };
}
