// Jadval v6 — dinamik ritm (egasi qarori 2026-11-26): egasi agentga yozmasdan, «Boshqaruv → Jadval» bo'limida o'zi boshqaradi.
//  - Har loyiha: chastota (6 / 12 / 24 / 48 / 72 / 168 soatda 1 video), joylash vaqti (HH:MM), boshlanish sanasi, jadvalda yoq/o'ch.
//  - Kun avtomatik bo'linadi: o'sha kuni chiqishi kerak bo'lgan videolar soniga (masalan 5 loyiha × kuniga 1 → 5 oyna × 4 s 48 daq;
//    bitta loyiha o'chirilsa → 4 oyna × 6 soat; hamma haftada 1 bo'lsa — o'sha kuni faqat navbatdagi loyihalar ishlaydi).
//  - Oynalar joylash vaqti bo'yicha tartiblanadi (erta chiqadigan video erta oynada yasaladi). Oyna joylash vaqtidan kech tugasa —
//    shu kuni oyna tugagach chiqadi («nashr» avtomatik suriladi).
//  - Har oynada shu loyihaning HAMMA ishi: oldingi video tahlili, raqobatchi tekshiruvi, research, ssenariy, video, joylash.
// Bu fayl — sof funksiyalar (bazaga murojaat yo'q); ma'lumot lib/jadval.ts dan keladi.

export const CHASTOTALAR = [6, 12, 24, 48, 72, 168] as const; // soat
export const STANDART_CHASTOTA = 24;
// pauza — shu sanagacha (shu kun ham) video yo'q (egasi «vaqtincha to'xtatish»); oyna — qo'lda ishlab chiqarish oynasi
// (boshlanish daqiqasi va davomiylik soati; null — avto: kun videolar soniga bo'linadi)
export type JL = { id: number; nom?: string; tartib: number; chastota: number; vaqt: string; bosh: string; pauza?: string | null; oyna?: { bosh: number; soat: number } | null };
export type Oyna = { id: number; nom?: string; k: number; bosh: number; oxir: number; nashr: string; reja_nashr: string; kalit: string; sana: string; matn: string; qolda?: boolean };

const ikki = (n: number) => String(n).padStart(2, "0");
export const hm = (d: number) => `${ikki(Math.floor(d / 60) % 24 === 0 && d >= 1440 ? 24 : Math.floor(d / 60))}:${ikki(Math.round(d) % 60)}`;
export const daq = (s: string) => { const m = /^(\d\d):(\d\d)$/.exec(String(s || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : 20 * 60; };
export const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const kunFarq = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);

export const chastotaNorm = (x: unknown) => { const n = Number(x); return (CHASTOTALAR as readonly number[]).includes(n) ? n : STANDART_CHASTOTA; };
export function chastotaMatn(h: number): string {
  return ({ 6: "6 soatda 1 video (kuniga 4)", 12: "12 soatda 1 video (kuniga 2)", 24: "har kuni 1 video", 48: "2 kunda 1 video", 72: "3 kunda 1 video", 168: "haftada 1 video" } as Record<number, string>)[chastotaNorm(h)];
}
export function chastotaHafta(h: number): string {
  const n = 168 / chastotaNorm(h); return `haftasiga ${Number.isInteger(n) ? n : n.toFixed(1)}, oyiga ~${Math.round((30 * 24) / chastotaNorm(h))}`;
}

// Shu sanada loyihaning nechta videosi chiqishi kerak (0 — bu kun navbati emas)
export function kunSoni(l: JL, sana: string): number {
  if (l.pauza && sana <= l.pauza) return 0;
  const h = chastotaNorm(l.chastota);
  if (h < 24) return 24 / h;
  const f = kunFarq(l.bosh || sana, sana);
  return f >= 0 && f % (h / 24) === 0 ? 1 : 0;
}
// Shu sanadagi joylash vaqtlari (daqiqa)
export function nashrlar(l: JL, sana: string): number[] {
  const n = kunSoni(l, sana); if (!n) return [];
  const h = chastotaNorm(l.chastota), v = daq(l.vaqt);
  if (h >= 24) return [v];
  return Array.from({ length: n }, (_, i) => (v + i * h * 60) % 1440).sort((a, b) => a - b);
}

// Kun jadvali: shu kungi hamma videolar joylash vaqti bo'yicha tartiblanadi; kun (1440 daq) videolar soniga teng oynalarga
// bo'linadi va oynalar ORQADAN qo'yiladi — oxirgi oyna kunning oxirgi joylashidan BUFER daqiqa oldin tugaydi
// (birinchi oyna oldingi kechqurun boshlanishi mumkin; oldingi kun oynasi bilan ustma-ust tushsa — qisqartiriladi).
// Har oyna o'z videosining joylash vaqtidan oldin tugaydi; tugamasa — video oyna tugagach chiqadi (nashr surilgan).
export const BUFER = 30;
const ishlar = (sana: string, L: JL[]) => {
  const ish: { l: JL; k: number; n: number }[] = [];
  for (const l of L) nashrlar(l, sana).forEach((n, k) => ish.push({ l, k, n }));
  return ish.sort((a, b) => a.n - b.n || a.l.tartib - b.l.tartib || a.l.id - b.l.id);
};
const avtoIsh = (sana: string, L: JL[]) => ishlar(sana, L).filter((x) => !x.l.oyna);
const kunOxiri = (sana: string, L: JL[]) => { const ish = avtoIsh(sana, L); return ish.length ? Math.max(ish.length, ish[ish.length - 1].n - BUFER) : null; };
export const vaqtM = (d: number) => (d < 0 ? `oldingi kun ${hm(d + 1440)}` : d >= 1440 ? `ertasi ${hm(d - 1440)}` : hm(d));
const HQ = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
export const kunN = (s: string) => `${HQ[new Date(s + "T00:00:00Z").getUTCDay()]} ${s.slice(8, 10)}.${s.slice(5, 7)}`;
const tugashM = (bosh: number, oxir: number) => (bosh < 0 && oxir <= 0 ? hm(oxir + 1440) : oxir > 1440 ? `ertasi ${hm(oxir - 1440)}` : hm(oxir));
// To'liq yozuv: «Pa 26.11 20:30 → Ju 27.11 04:00» yoki «Ju 27.11 04:00–12:00»
export const oynaTolik = (o: Oyna) => (o.bosh < 0 ? `${kunN(kunQosh(o.sana, -1))} ${hm(o.bosh + 1440)} → ${kunN(o.sana)} ${hm(o.oxir <= 0 ? o.oxir + 1440 : o.oxir)}`
  : o.oxir > 1440 ? `${kunN(o.sana)} ${hm(o.bosh)} → ${kunN(kunQosh(o.sana, 1))} ${hm(o.oxir - 1440)}` : `${kunN(o.sana)} ${o.matn}`);
export function kunOynalari(sana: string, L: JL[]): Oyna[] {
  const out: Oyna[] = [];
  // Qo'lda oyna: egasi bergan boshlanish + davomiylik; kuniga bir nechta video bo'lsa — kun teng bo'laklarga
  for (const x of ishlar(sana, L).filter((x) => x.l.oyna)) {
    const o = x.l.oyna!; const n = kunSoni(x.l, sana) || 1;
    let bosh = Math.round(o.bosh + x.k * (1440 / n)); const dur = Math.round(Math.max(0.5, o.soat) * 60);
    // Oyna joylashdan kech tugasa, lekin oldingi kun shu vaqtda boshlansa ulgursa — oldingi kechqurun (masalan 22:00 → ertalab 09:00 joylash)
    if (bosh + dur > x.n && bosh - 1440 + dur <= x.n) bosh -= 1440;
    const oxir = bosh + dur;
    const nashr = oxir <= x.n ? x.n : Math.min(1439, oxir + 10);
    out.push({ id: x.l.id, nom: x.l.nom, k: x.k, bosh, oxir, nashr: hm(nashr), reja_nashr: hm(x.n), sana, kalit: `${sana}_${x.l.id}_${x.k}_${bosh}`, matn: `${vaqtM(bosh)}–${tugashM(bosh, oxir)}`, qolda: true });
  }
  const ish = avtoIsh(sana, L);
  if (ish.length) {
    const uz = 1440 / ish.length;
    const E = Math.max(ish.length, ish[ish.length - 1].n - BUFER);
    const oldin = kunOxiri(kunQosh(sana, -1), L);
    const chegara = oldin == null ? -Infinity : oldin - 1440;
    ish.forEach((x, i) => {
      const oxir = Math.round(E - (ish.length - 1 - i) * uz);
      const bosh = Math.max(Math.round(E - (ish.length - i) * uz), Math.min(oxir - 30, chegara));
      const nashr = oxir <= x.n ? x.n : Math.min(1439, oxir + 10);
      out.push({ id: x.l.id, nom: x.l.nom, k: x.k, bosh, oxir, nashr: hm(nashr), reja_nashr: hm(x.n), sana, kalit: `${sana}_${x.l.id}_${x.k}_${bosh}`, matn: `${vaqtM(bosh)}–${tugashM(bosh, oxir)}` });
    });
  }
  return out.sort((a, b) => a.bosh - b.bosh || a.id - b.id);
}
// Kun oynalari orasidagi ustma-ust tushishlar (egasiga ogohlantirish)
export function ustmaUst(o: Oyna[]): { a: Oyna; b: Oyna; daq: number }[] {
  const r: { a: Oyna; b: Oyna; daq: number }[] = [];
  for (let i = 0; i < o.length; i++) for (let k = i + 1; k < o.length; k++) {
    const d = Math.min(o[i].oxir, o[k].oxir) - Math.max(o[i].bosh, o[k].bosh);
    if (d > 0 && o[i].id !== o[k].id) r.push({ a: o[i], b: o[k], daq: d });
  }
  return r;
}

export function hozirTosh(d = new Date()) {
  const t = new Date(d.getTime() + 5 * 3600e3);
  return { sana: t.toISOString().slice(0, 10), daq: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
// Oyna boshlanishi (UTC ISO) — «shu oynada ish boshlanganmi» tekshiruvi uchun
export const oynaBoshISO = (o: Oyna) => new Date(Date.parse(`${o.sana}T00:00:00+05:00`) + o.bosh * 60_000).toISOString();

// Hozir ishlayotgan oynalar (bir nechta bo'lishi mumkin — qo'lda oynalar ustma-ust tushsa): kechagi (ertasiga o'tgan),
// bugungi va ertangi (bugun kechqurun boshlanadigan) oynalar
export function faolOynalar(L: JL[], d = new Date()): Oyna[] {
  const h = hozirTosh(d);
  const top = (sana: string, siljish: number) => kunOynalari(sana, L).filter((o) => h.daq >= o.bosh + siljish && h.daq < o.oxir + siljish);
  return [...top(kunQosh(h.sana, -1), -1440), ...top(h.sana, 0), ...top(kunQosh(h.sana, 1), 1440)];
}
export function joriyOyna(L: JL[], d = new Date()): { sana: string; oyna: Oyna | null; oynalar: Oyna[]; faol: Oyna[] } {
  const h = hozirTosh(d); const faol = faolOynalar(L, d);
  return { sana: h.sana, oyna: faol[0] || null, oynalar: kunOynalari(h.sana, L), faol };
}
// Loyihaning keyingi (yoki hozirgi) oynasi — 30 kun ichida
export function keyingiOyna(id: number, L: JL[], d = new Date()): (Oyna & { hozir: boolean }) | null {
  const h = hozirTosh(d);
  for (let i = -1; i < 31; i++) {
    const sana = kunQosh(h.sana, i);
    for (const o of kunOynalari(sana, L)) {
      if (o.id !== id || i * 1440 + o.oxir <= h.daq) continue;
      return { ...o, hozir: i * 1440 + o.bosh <= h.daq };
    }
  }
  return null;
}
export function davrIshlari(bosh: string, oxir: string, l: JL): { sana: string; soni: number; vaqtlar: string[] }[] {
  const out: { sana: string; soni: number; vaqtlar: string[] }[] = [];
  for (let d = bosh; d <= oxir; d = kunQosh(d, 1)) { const n = nashrlar(l, d); if (n.length) out.push({ sana: d, soni: n.length, vaqtlar: n.map(hm) }); }
  return out;
}

// Loyiha sozlamasidan JL (sozlama.chastota, sozlama.vaqt, sozlama.jadval_bosh)
export function jlDan(b: { id: number; nom?: string; tartib?: number; sozlama?: any }, bugun: string): JL {
  const s = b.sozlama || {};
  const pauza = /^\d{4}-\d\d-\d\d$/.test(String(s.pauza_gacha || "")) && s.pauza_gacha >= bugun ? String(s.pauza_gacha) : null;
  const ob = s.oyna && /^\d\d:\d\d$/.test(String(s.oyna.bosh || "")) && Number(s.oyna.soat) > 0 ? { bosh: daq(s.oyna.bosh), soat: Math.min(24, Number(s.oyna.soat)) } : null;
  return { id: b.id, nom: b.nom, tartib: Number(b.tartib) || 0, chastota: chastotaNorm(s.chastota), vaqt: /^\d\d:\d\d$/.test(String(s.vaqt || "")) ? s.vaqt : "20:00", bosh: /^\d{4}-\d\d-\d\d$/.test(String(s.jadval_bosh || "")) ? s.jadval_bosh : bugun, pauza, oyna: ob };
}
// Ritm matni (agent buyruqlari uchun)
export const ritmMatn = (s: any) => {
  const bugun = hozirTosh().sana;
  const p = /^\d{4}-\d\d-\d\d$/.test(String(s?.pauza_gacha || "")) && s.pauza_gacha >= bugun ? `; ${s.pauza_gacha} gacha PAUZA (egasi) — bu kunlarda video kutilmaydi` : "";
  const o = s?.oyna?.bosh ? `; ishlab chiqarish oynasi ${s.oyna.bosh} dan ${s.oyna.soat} soat` : "";
  return `${chastotaMatn(chastotaNorm(s?.chastota))}, joylash ${s?.vaqt || "20:00"}${o}${p}`;
};
