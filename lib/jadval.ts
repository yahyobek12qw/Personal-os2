// Boshqaruv → Jadval v2 (egasi qarori 2026-11-26): bitta bo'limdan hamma narsa boshqariladi.
//  - Hamma loyihalar ko'rinadi (arxiv ham). Har loyiha holati: jadvalda | pauza (… gacha) | jadvaldan tashqarida | arxiv.
//  - Sozlamalar: chastota, joylash vaqti, ishlab chiqarish oynasi (avto yoki qo'lda: boshlanish + soat), boshlanish sanasi.
//  - Egasi o'zgarishlarni qoralamada yig'adi → «Ko'rib chiqish» (korib: hech narsa yozilmaydi — oynalar, ogohlantirishlar,
//    tavsiya, kalendar farqi, limit bashorati) → «Tatbiq qilish» (tatbiq): sozlama + kalendar + agent xotirasi + jurnal +
//    menejer chati + Telegram — hammasi birdan. Yangi qo'shilgan loyihada boshlang'ich audit (research, raqobatchilar, reja).
// Iste'molchilar (hammasi shu sozlamani o'qiydi): avtopilot (oynalar, bandlar, joylash sloti), menejer, nazoratchi (ritm
// qoidasi), reja (haftalik bandlar soni), agent paneli, loyiha sozlamalari, Sarf (Pro bashorati).
import { q } from "./db";
import {
  kunOynalari, joriyOyna, keyingiOyna, jlDan, chastotaNorm, chastotaMatn, chastotaHafta, kunQosh, kunSoni, nashrlar, hm, hozirTosh,
  oynaTolik, ustmaUst, ritmMatn, kunN, CHASTOTALAR, type JL, type Oyna,
} from "./ritm";

const TOXTAGAN = ["pauza", "toxtat_taklifi", "toxtatildi"];
export type HolatKod = "jadvalda" | "pauza" | "tashqarida" | "arxiv";
export type Ozg = { id: number; holat?: HolatKod; chastota?: unknown; vaqt?: unknown; jadval_bosh?: unknown; oyna?: { bosh?: unknown; soat?: unknown } | null; pauza_gacha?: unknown };

const sanami = (x: unknown) => /^\d{4}-\d\d-\d\d$/.test(String(x || ""));
const vaqtmi = (x: unknown) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ""));
export const holatKod = (s: any, bugun = hozirTosh().sana): HolatKod =>
  s?.arxiv ? "arxiv" : s?.rejim === "toliq" && s?.jadval !== false ? (sanami(s?.pauza_gacha) && s.pauza_gacha >= bugun ? "pauza" : "jadvalda") : "tashqarida";
// Oynasi bor (agent ishlaydigan) loyiha: to'liq avtonom, jadvalda, arxivda emas, nazoratchi to'xtatmagan. Egasi pauzasi — kunSoni = 0.
const faol = (s: any) => s?.rejim === "toliq" && s?.jadval !== false && !s?.arxiv && !TOXTAGAN.includes(String(s?.avto_holat || ""));

async function hammaBrend(): Promise<any[]> {
  return q(`select id, nom, tartib, sozlama, zernio is not null ulangan from brendlar where coalesce((sozlama->>'toifasiz')::boolean, false) = false order by tartib, id`).catch(() => [] as any[]);
}
// Jadvaldagi (oynasi bor) loyihalar — avtopilot, menejer, panel shu ro'yxatni ishlatadi
export async function jadvalLoyihalar(): Promise<JL[]> {
  const bugun = hozirTosh().sana;
  return (await hammaBrend()).filter((b) => faol(b.sozlama)).map((b) => jlDan(b, bugun));
}

// Qoralama o'zgarishini sozlamaga qo'llash (bazaga yozmaydi)
function birlash(s0: any, o: Ozg, bugun: string): { s: any; xato?: string } {
  const s = { ...(s0 || {}) };
  if (o.holat === "jadvalda") { s.rejim = "toliq"; s.jadval = true; s.arxiv = false; delete s.pauza_gacha; }
  else if (o.holat === "pauza") {
    if (!sanami(o.pauza_gacha) || String(o.pauza_gacha) < bugun) return { s, xato: "pauza tugash sanasini tanlang (bugun yoki keyin)" };
    s.rejim = "toliq"; s.jadval = true; s.arxiv = false; s.pauza_gacha = String(o.pauza_gacha);
  } else if (o.holat === "tashqarida") { s.jadval = false; s.arxiv = false; delete s.pauza_gacha; }
  else if (o.holat === "arxiv") { s.arxiv = true; s.jadval = false; delete s.pauza_gacha; }
  if (o.chastota != null) {
    const c = chastotaNorm(o.chastota);
    if (c !== chastotaNorm(s0?.chastota) && !sanami(o.jadval_bosh)) s.jadval_bosh = bugun;
    s.chastota = c;
  }
  if (o.vaqt != null) { if (!vaqtmi(o.vaqt)) return { s, xato: "joylash vaqti HH:MM bo'lsin" }; s.vaqt = String(o.vaqt); }
  if (o.jadval_bosh != null) { if (!sanami(o.jadval_bosh)) return { s, xato: "boshlanish sanasi YYYY-MM-DD" }; s.jadval_bosh = String(o.jadval_bosh); }
  if (o.oyna === null) delete s.oyna;
  else if (o.oyna) {
    const soat = Number(o.oyna.soat);
    if (!vaqtmi(o.oyna.bosh) || !(soat >= 1 && soat <= 24)) return { s, xato: "ishlab chiqarish oynasi: boshlanish HH:MM va 1–24 soat" };
    s.oyna = { bosh: String(o.oyna.bosh), soat: Math.round(soat * 2) / 2 };
  }
  return { s };
}

// Kalendar: kelajakdagi boshlanmagan bandlar yangi ritm kunlariga ko'chadi (mavzu saqlanadi), 7 kun ichidagi bo'sh ritm kunlariga
// «Navbatdagi video» bandi qo'yiladi (kalendar darhol ko'rinsin; mavzuni agent ssenariyda tanlaydi). yoz=false — faqat hisob.
type KalFarq = { kochadi: { nom: string; eski: string; yangi: string }[]; vaqt: number; bekor: { nom: string; sana: string }[]; yangi: { sana: string; vaqt: string }[]; rejali: { nom: string; sana: string }[] };
async function kalendar(id: number, s: any, yoz: boolean, toldir = true): Promise<KalFarq> {
  const f: KalFarq = { kochadi: [], vaqt: 0, bekor: [], yangi: [], rejali: [] };
  const bugun = hozirTosh().sana;
  // Allaqachon Zernio'da rejalangan postlar (video tayyor) — kalendar o'zgarishi ularga tegmaydi, egasiga ko'rsatiladi
  const rj = await q(`select k.nom, to_char(k.sana,'YYYY-MM-DD') sana from kontent_reja k join agent_vazifalar v on v.kontent_id::text = k.id::text
                      where k.brend_id = $1 and v.natija ? 'joylash' and coalesce(((v.natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, now()) > now()
                        and coalesce((v.natija->'joylash'->>'ochirildi')::boolean, false) = false order by k.sana`, [id]).catch(() => [] as any[]);
  f.rejali = rj.map((x: any) => ({ nom: String(x.nom), sana: x.sana }));
  if (!faol(s)) return f; // jadvaldan tashqarida / arxiv — bandlarga tegilmaydi (agent ularda ish boshlamaydi)
  const l = jlDan({ id, sozlama: s }, bugun);
  const bandlar = await q(`select k.id::text id, k.nom, to_char(k.sana,'YYYY-MM-DD') sana, to_char(k.vaqt,'HH24:MI') vaqt from kontent_reja k
                           where k.brend_id = $1 and k.holat = 'goya' and coalesce(k.turi,'video') = 'video' and k.sana >= $2
                             and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text and v.holat not in ('xato','bekor','rad'))
                           order by k.sana, k.vaqt nulls last`, [id, bugun]).catch(() => [] as any[]);
  const band = await q(`select to_char(k.sana,'YYYY-MM-DD') sana, count(*)::int n from kontent_reja k where k.brend_id = $1 and k.sana >= $2 and coalesce(k.turi,'video') = 'video' and k.holat <> 'bekor'
                        and (k.holat <> 'goya' or exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text and v.holat not in ('xato','bekor','rad'))) group by 1`, [id, bugun]).catch(() => [] as any[]);
  const sig: Record<string, number> = {}; for (const x of band) sig[x.sana] = Number(x.n) || 0;
  const kunlar = Array.from({ length: 60 }, (_, i) => kunQosh(bugun, i));
  const vaqtlar = (d: string) => nashrlar(l, d).map(hm);
  for (const k of bandlar) {
    if ((sig[k.sana] || 0) < kunSoni(l, k.sana)) {
      const v = vaqtlar(k.sana)[sig[k.sana] || 0]; sig[k.sana] = (sig[k.sana] || 0) + 1;
      if (v && String(k.vaqt || "") !== v) { f.vaqt++; if (yoz) await q(`update kontent_reja set vaqt = $2, updated_at = now() where id::text = $1`, [k.id, v]).catch(() => {}); }
      continue;
    }
    const d = kunlar.find((x) => x >= k.sana && (sig[x] || 0) < kunSoni(l, x));
    if (!d) {
      f.bekor.push({ nom: k.nom, sana: k.sana });
      if (yoz) await q(`update kontent_reja set holat = 'bekor', izoh = coalesce(izoh,'') || E'\n[boshqaruv] yangi ritmga 60 kunda sig''madi', updated_at = now() where id::text = $1`, [k.id]).catch(() => {});
      continue;
    }
    const v = vaqtlar(d)[sig[d] || 0] || l.vaqt; sig[d] = (sig[d] || 0) + 1;
    f.kochadi.push({ nom: k.nom, eski: k.sana, yangi: d });
    if (yoz) await q(`update kontent_reja set sana = $2, vaqt = $3, izoh = coalesce(izoh,'') || $4, updated_at = now() where id::text = $1`, [k.id, d, v, `\n[boshqaruv] ${k.sana} → ${d} (${chastotaMatn(l.chastota)})`]).catch(() => {});
  }
  for (const d of toldir ? kunlar.slice(0, 7) : []) {
    const kerak = kunSoni(l, d) - (sig[d] || 0);
    for (let i = 0; i < kerak; i++) {
      const v = vaqtlar(d)[(sig[d] || 0)] || l.vaqt; sig[d] = (sig[d] || 0) + 1;
      f.yangi.push({ sana: d, vaqt: v });
      if (yoz) await q(`insert into kontent_reja (nom, turi, holat, sana, vaqt, brend_id, izoh) values ($1, 'video', 'goya', $2, $3, $4, $5)`,
        ["Navbatdagi video (mavzu — reja va saboqlar bo'yicha)", d, v, id, `Boshqaruv (egasi jadvali): ${chastotaMatn(l.chastota)}. Mavzuni agent ssenariyda tanlaydi — faol reja, maqsad va saboqlar asosida; oxirgi videolarni takrorlamaydi.`]).catch(() => {});
    }
  }
  return f;
}

// Hozir ishlayotgan oynalar va ularning holati — «agent nega ishlamayapti?» savoliga javob
async function hozirgi(L: JL[]) {
  const j = joriyOyna(L);
  const out: any[] = [];
  for (const o of j.faol) {
    const ish = await q(`select id, bosqich, holat, natija->>'qadam' qadam, coalesce(zanjir->'ssenariy'->>'nom', left(split_part(buyruq, E'\n', 1), 90)) nom, updated_at
                         from agent_vazifalar where brend_id = $1 and holat in ('navbatda','ishlanmoqda') order by id desc limit 3`, [o.id]).catch(() => [] as any[]);
    const band = (await q(`select k.nom, k.holat, (select v.id from agent_vazifalar v where v.kontent_id::text = k.id::text order by v.id desc limit 1) v
                           from kontent_reja k where k.brend_id = $1 and k.sana = $2 and coalesce(k.turi,'video') = 'video' and k.holat <> 'bekor' order by k.vaqt nulls last limit 1`, [o.id, o.sana]).catch(() => []))[0];
    out.push({ ...o, tolik: oynaTolik(o), ishlar: ish, band: band || null,
      izoh: ish.length ? null : band?.holat === "chiqdi" || band?.v ? `«${String(band?.nom || "").slice(0, 70)}» tayyor — oyna navbatdagi videoni oldindan tayyorlaydi (avtopilot har soat boshida tekshiradi)` : "Ish hali boshlanmagan — avtopilot har soat boshida boshlaydi yoki «Hozir ishga tushirish» ni bosing" });
  }
  return out;
}

// Egasining joriy sozlamalari bilan tavsiya: avto oynalar (hamma loyihaga teng), joylash oynadan keyin bo'lsin, ustma-ust yo'q
function tavsiyaHisob(br: any[], bugun: string): { matn: string[]; ozgarishlar: Ozg[] } {
  const L = br.filter((b) => faol(b.sozlama)).map((b) => jlDan(b, bugun));
  const matn: string[] = []; const ozg: Ozg[] = [];
  if (!L.length) return { matn: ["Jadvalda loyiha yo'q — kamida bittasini «Jadvalda» qiling."], ozgarishlar: [] };
  const avto = L.map((l) => ({ ...l, oyna: null }));
  const kunlar = Array.from({ length: 7 }, (_, i) => kunQosh(bugun, i));
  const kech = new Map<number, string>();
  for (const d of kunlar) for (const o of kunOynalari(d, avto)) if (o.nashr !== o.reja_nashr && !kech.has(o.id)) kech.set(o.id, o.nashr);
  const ust = new Set<number>();
  for (const d of kunlar) for (const u of ustmaUst(kunOynalari(d, L))) { ust.add(u.a.id); ust.add(u.b.id); }
  for (const l of L) {
    const o: Ozg = { id: l.id };
    if (l.oyna && ust.has(l.id)) { o.oyna = null; matn.push(`${l.nom}: qo'lda oyna boshqa loyiha oynasiga to'g'ri keladi — avto oynaga o'tkazish (kun teng bo'linadi).`); }
    const kv = kech.get(l.id);
    if (kv) {
      const [h, m] = kv.split(":").map(Number); const t = Math.min(23 * 60 + 30, Math.ceil((h * 60 + m + 20) / 30) * 30);
      o.vaqt = hm(t); matn.push(`${l.nom}: oyna ${l.vaqt} dan kech tugaydi — joylashni ${hm(t)} ga surish (video ulgursin).`);
    }
    if (o.oyna !== undefined || o.vaqt) ozg.push(o);
  }
  const bugunO = kunOynalari(bugun, L);
  if (bugunO.length) matn.push(`Bugun ${bugunO.length} ta oyna, har biri ~${Math.round((1440 / Math.max(1, bugunO.filter((x) => !x.qolda).length)) / 6) / 10} soat (avto oynalar).`);
  if (!ozg.length) matn.push("Hozirgi sozlama yaxshi — o'zgartirish shart emas.");
  return { matn, ozgarishlar: ozg };
}

async function limitBashorat(L: { id: number; chastota: number }[]) {
  try {
    const S = await import("./sarf");
    const h: any = await S.hisobot({ kun: 7 });
    let jami = 0, bor = false;
    for (const l of L) { const x = h.loyihalar?.find((y: any) => y.id === l.id); if (x?.foiz_video != null) { jami += (168 / l.chastota) * Number(x.foiz_video); bor = true; } }
    const koef = Number(h.sozlama?.koef) || 5;
    return bor ? { hafta_foiz: Math.round(jami * 10) / 10, pro_foiz: Math.round(jami * koef * 10) / 10, koef } : null;
  } catch { return null; }
}

export async function holat() {
  const br = await hammaBrend(); const h = hozirTosh(); const bugun = h.sana;
  const L = br.filter((b) => faol(b.sozlama)).map((b) => jlDan(b, bugun));
  const j = joriyOyna(L);
  const kun = (sana: string) => ({ sana, nom: kunN(sana), oynalar: kunOynalari(sana, L) });
  const hafta = Array.from({ length: 7 }, (_, i) => kunQosh(bugun, i)).map((d) => ({ sana: d, nom: kunN(d), son: L.reduce((s, l) => s + kunSoni(l, d), 0) }));
  return {
    vaqt: new Date().toISOString(), bugun, hozir_daq: h.daq,
    chastotalar: CHASTOTALAR.map((c) => ({ soat: c, matn: chastotaMatn(c) })),
    joriy: j.oyna, hozir: await hozirgi(L).catch(() => []), bugungi: kun(bugun), ertangi: kun(kunQosh(bugun, 1)), hafta,
    tavsiya: (() => { try { return tavsiyaHisob(br, bugun); } catch { return { matn: [], ozgarishlar: [] }; } })(),
    loyihalar: br.map((b) => {
      const s = b.sozlama || {}; const l = jlDan(b, bugun); const ko = faol(s) ? keyingiOyna(b.id, L) : null;
      return {
        id: b.id, nom: b.nom, holat: holatKod(s, bugun), rejim: s.rejim || "nazorat", nazorat_holat: TOXTAGAN.includes(String(s.avto_holat || "")) ? s.avto_holat : null,
        chastota: l.chastota, chastota_matn: chastotaMatn(l.chastota), hafta_matn: chastotaHafta(l.chastota), vaqt: l.vaqt,
        jadval_bosh: s.jadval_bosh || null, pauza_gacha: s.pauza_gacha || null, oyna: s.oyna || null,
        bugun_soni: faol(s) ? kunSoni(l, bugun) : 0, ritm: ritmMatn(s), toliq_sana: s.toliq_sana || null,
        ulangan: Boolean(b.ulangan),
        keyingi: ko ? { sana: ko.sana, oyna: ko.matn, tolik: oynaTolik(ko), nashr: ko.nashr, hozir: ko.hozir } : null,
      };
    }),
  };
}

// Ko'rib chiqish: qoralamani hisoblaydi, hech narsa yozmaydi
export async function korib(b: { ozgarishlar?: Ozg[] }) {
  const ozg = (Array.isArray(b.ozgarishlar) ? b.ozgarishlar : []).filter((o) => Number(o?.id));
  const br = await hammaBrend(); const bugun = hozirTosh().sana;
  const xatolar: string[] = [];
  const yangiBr = br.map((x) => {
    const o = ozg.find((y) => Number(y.id) === x.id); if (!o) return x;
    const r = birlash(x.sozlama, o, bugun); if (r.xato) xatolar.push(`${x.nom}: ${r.xato}`);
    return { ...x, sozlama: r.s };
  });
  const L = yangiBr.filter((x) => faol(x.sozlama)).map((x) => jlDan(x, bugun));
  const kunlar = Array.from({ length: 7 }, (_, i) => kunQosh(bugun, i));
  const ogoh: string[] = [];
  for (const d of kunlar.slice(0, 2)) for (const u of ustmaUst(kunOynalari(d, L))) ogoh.push(`${kunN(d)}: «${u.a.nom}» va «${u.b.nom}» oynalari ${Math.round(u.daq / 6) / 10} soat ustma-ust — agent ikkisini parallel qiladi (sekinroq).`);
  for (const l of L) {
    const o = kunlar.flatMap((d) => kunOynalari(d, L)).find((x) => x.id === l.id);
    if (o && o.nashr !== o.reja_nashr) ogoh.push(`«${l.nom}»: oyna ${hm(o.oxir > 1440 ? o.oxir - 1440 : o.oxir)} da tugaydi, joylash ${o.reja_nashr} — video ${o.nashr} da chiqadi.`);
    if (o && o.oxir - o.bosh < 120) ogoh.push(`«${l.nom}»: oyna ${Math.round((o.oxir - o.bosh) / 6) / 10} soat — video, tekshiruv va tuzatishga kam (≥ 3 soat tavsiya).`);
  }
  const farq: any[] = [];
  for (const x of yangiBr) {
    const eski = br.find((y) => y.id === x.id)!; const o = ozg.find((y) => Number(y.id) === x.id); if (!o) continue;
    const k = await kalendar(x.id, x.sozlama, false, eski.sozlama?.rejim === "toliq");
    const eh = holatKod(eski.sozlama, bugun), yh = holatKod(x.sozlama, bugun);
    const tasir: string[] = [];
    if (eh !== yh) tasir.push(`holat: ${eh} → ${yh}`);
    if (eski.sozlama?.rejim !== "toliq" && x.sozlama?.rejim === "toliq") tasir.push("to'liq avtonom yoqiladi: boshlang'ich audit (kanal holati, research, raqobatchilar, yillik/haftalik reja) — 1 ta Opus ishi");
    if (yh === "pauza") tasir.push(`${x.sozlama.pauza_gacha} gacha video yo'q; shu kunlardagi bandlar pauzadan keyinga ko'chadi`);
    if (k.rejali.length && (yh === "pauza" || yh === "tashqarida" || yh === "arxiv")) tasir.push(`Zernio'da allaqachon rejalangan ${k.rejali.length} ta post o'zgarmaydi (${k.rejali.map((r) => r.sana).join(", ")}) — kerak bo'lsa «Yangi vizualga o'tish» yoki kalendardan bekor qiling`);
    farq.push({ id: x.id, nom: x.nom, eski: ritmMatn(eski.sozlama), yangi: ritmMatn(x.sozlama), holat: yh, kalendar: { kochadi: k.kochadi.length, vaqt: k.vaqt, bekor: k.bekor.length, yangi: k.yangi.length, misol: k.kochadi.slice(0, 3) }, tasir });
  }
  const tav = tavsiyaHisob(yangiBr, bugun);
  return {
    xatolar, ogoh, farq, tavsiya: tav,
    oynalar: kunlar.slice(0, 2).map((d) => ({ sana: d, nom: kunN(d), oynalar: kunOynalari(d, L) })),
    hafta: kunlar.map((d) => ({ sana: d, nom: kunN(d), son: L.reduce((s, l) => s + kunSoni(l, d), 0) })),
    limit: await limitBashorat(L),
    integratsiya: [
      "Avtopilot (agent): yangi oynalarda ishlaydi — har oynada shu loyihaning bitta videosi (oldingi tahlil, raqobatchilar, ssenariy, video, joylash)",
      "Nazoratchi: ritm qoidasi yangilanadi — pauzadagi yoki chiqarilgan loyihada «video chiqmadi» deb hisoblamaydi",
      "Haftalik reja: bandlar soni yangi ritmga mos kelmasa — shu ritmda qayta tuziladi",
      "Kalendar: bandlar yangi kunlarga ko'chadi, 7 kun ichidagi bo'sh ritm kunlariga band qo'yiladi",
      "Loyiha sozlamalari, agent paneli va Sarf bashorati — shu sozlamadan",
    ],
  };
}

// Tatbiq qilish: hammasi birdan
export async function tatbiq(b: { ozgarishlar?: Ozg[] }) {
  const ozg = (Array.isArray(b.ozgarishlar) ? b.ozgarishlar : []).filter((o) => Number(o?.id));
  if (!ozg.length) return { xato: "O'zgarish yo'q" };
  const br = await hammaBrend(); const bugun = hozirTosh().sana;
  const natija: any[] = []; const yoqildi: number[] = [];
  for (const o of ozg) {
    const x = br.find((y) => y.id === Number(o.id)); if (!x) continue;
    const r = birlash(x.sozlama, o, bugun); if (r.xato) return { xato: `${x.nom}: ${r.xato}` };
    const s = r.s; const eski = x.sozlama || {};
    if (eski.rejim !== "toliq" && s.rejim === "toliq") { s.menejer = true; s.toliq_sana = new Date().toISOString(); yoqildi.push(x.id); }
    // Kalit olib tashlanishi (oyna → avto, pauza tugadi) — yangi sozlama to'liq yoziladi (boshqa kalitlar saqlanadi)
    const ochir = ["oyna", "pauza_gacha"].filter((k) => k in eski && !(k in s));
    await q(`update brendlar set sozlama = (coalesce(sozlama,'{}'::jsonb) - $3::text[]) || $2::jsonb where id = $1`, [x.id, JSON.stringify(s), ochir]);
    const k = await kalendar(x.id, s, true, eski.rejim === "toliq");
    const h = holatKod(s, bugun);
    const qisqa = `${h === "jadvalda" ? "jadvalda" : h === "pauza" ? `pauza ${s.pauza_gacha} gacha` : h === "arxiv" ? "arxiv" : "jadvaldan tashqarida"} · ${ritmMatn(s)}`;
    // Agent xotirasi: bitta doimiy «[jadval]» qoidasi (yangilanadi, ko'paymaydi) — ssenariy, reja va nazoratchi kontekstiga tushadi
    const qoida = `[jadval] Egasi «Boshqaruv» da belgilagan (${bugun}): ${qisqa}. Agent va nazoratchi shunga amal qiladi, o'zgartirmaydi va o'zgartirishni taklif qilmaydi.`;
    const yangilandi = await q(`update loyiha_xotira set matn = $2, created_at = now() where id = (select id from loyiha_xotira where brend_id = $1 and tur = 'qoida' and matn like '[jadval]%' order by id desc limit 1) returning id`, [x.id, qoida]).catch(() => [] as any[]);
    if (!yangilandi.length) { const X = await import("./xotira"); await X.yoz(x.id, "qoida", qoida, "boshqaruv").catch(() => {}); }
    const kal = [k.kochadi.length ? `${k.kochadi.length} band ko'chdi` : "", k.yangi.length ? `${k.yangi.length} yangi band` : "", k.bekor.length ? `${k.bekor.length} bekor` : "", k.vaqt ? `${k.vaqt} band vaqti` : ""].filter(Boolean).join(", ");
    await q(`insert into menejer_jurnal (brend_id, sana, amal, matn) values ($1, $2, 'boshqaruv', $3)`, [x.id, bugun, `Egasi Boshqaruvda: ${qisqa}${kal ? ` · kalendar: ${kal}` : ""}`.slice(0, 1000)]).catch(() => {});
    if (s.menejer_suhbat) {
      await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1, 'model', $2, $3)`, [s.menejer_suhbat, `⚙️ Boshqaruv (egasi): ${qisqa}${kal ? `\nKalendar: ${kal}.` : ""}`, JSON.stringify({ model: "boshqaruv", brend_id: x.id })]).catch(() => {});
      await q(`update chat_suhbat set updated_at = now() where id = $1`, [s.menejer_suhbat]).catch(() => {});
    }
    natija.push({ id: x.id, nom: x.nom, holat: h, ritm: ritmMatn(s), kalendar: { kochadi: k.kochadi.length, yangi: k.yangi.length, bekor: k.bekor.length, vaqt: k.vaqt } });
  }
  // Yangi qo'shilgan loyihalar: boshlang'ich audit — kanal holati, research, raqobatchilar, yillik va haftalik reja
  const auditlar: string[] = [];
  for (const id of yoqildi) {
    const M = await import("./menejer");
    const r: any = await M.boshlash(id).catch((e) => ({ xato: (e as Error).message }));
    const nom = br.find((y) => y.id === id)?.nom;
    auditlar.push(r?.xato ? `${nom}: audit xato — ${r.xato}` : `${nom}: boshlang'ich audit #${r.agent_id}`);
  }
  const { xabar } = await import("./operator");
  await xabar(`⚙️ <b>Boshqaruv</b> — tatbiq qilindi\n${natija.map((n) => `• ${n.nom}: ${n.ritm}${n.kalendar.kochadi + n.kalendar.yangi + n.kalendar.bekor ? ` (kalendar: ${n.kalendar.kochadi} ko'chdi, ${n.kalendar.yangi} yangi, ${n.kalendar.bekor} bekor)` : ""}`).join("\n")}${auditlar.length ? `\n${auditlar.map((a) => `• ${a}`).join("\n")}` : ""}`, null).catch(() => {});
  return { ok: true, natija, auditlar };
}

// Qo'lda turtki: avtopilotni hozir ishga tushirish (soat boshini kutmasdan)
export async function turtki() {
  const A = await import("./avtopilot");
  const r: any = await A.davom({ majburiy: true });
  return { ok: true, ishlar: r?.ishlar || [] };
}

// Eski API (Jadval v1 tugmalari) — tatbiq orqali
export async function yoz(b: { brend_id: number; chastota?: unknown; vaqt?: unknown; jadval_bosh?: unknown; jadval?: unknown }) {
  return tatbiq({ ozgarishlar: [{ id: Number(b.brend_id), chastota: b.chastota ?? undefined, vaqt: b.vaqt ?? undefined, jadval_bosh: b.jadval_bosh ?? undefined, ...(b.jadval != null ? { holat: b.jadval ? "jadvalda" : "tashqarida" } : {}) }] });
}
export async function hammasi(b: { chastota?: unknown; idlar?: unknown }) {
  const br = await hammaBrend();
  const idlar = Array.isArray(b.idlar) && b.idlar.length ? b.idlar.map(Number) : br.filter((x) => holatKod(x.sozlama) === "jadvalda" || holatKod(x.sozlama) === "pauza").map((x) => x.id);
  return tatbiq({ ozgarishlar: idlar.map((id: number) => ({ id, chastota: b.chastota })) });
}
// Bir loyihaning kalendarini joriy sozlama bo'yicha moslash (eski chaqiruvlar uchun)
export async function moslashBitta(id: number) {
  const x = (await q(`select id, sozlama from brendlar where id = $1`, [id]))[0];
  return x ? kalendar(id, x.sozlama || {}, true) : null;
}
export type { Oyna };
