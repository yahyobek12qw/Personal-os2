// Tahlil hisob-kitobi — sof funksiyalar (bazasiz, Zernio'siz). Sinov: npx tsx test/t_tahlil.ts
// Egasi savoli (2026-12-01): «219 video tayyor, chiqqani juda oz — raqamlar xatomi?» Sabab: uch ustun uch xil narsani sanardi:
//  - «Tayyor» — har tur='video' vazifa, kadr namunasi (2 ta PNG) va hook sinovi ham; nazoratchi qaytargan har urinish alohida;
//  - «Postlar» — platforma postlari (bitta video IG + YT = 2);
//  - «joylandi» — faqat Studiya vazifasiga bog'langan postlar (chatdan yoki qo'lda joylanganlari tushib qolardi).
// Endi: tayyor video sinflarga bo'linadi, postlar «chiqishlar»ga (bitta video = 1) guruhlanadi, takror va eskirgan raqamlar belgilanadi.

export type VideoSinf = "joylandi" | "navbatda" | "qoldi" | "eski" | "rad" | "arxiv";
export const SINFLAR: VideoSinf[] = ["joylandi", "navbatda", "qoldi", "eski", "rad", "arxiv"];
// Tayyor bo'lib, 3 kundan ko'p joylanmay turgan video — «qolib ketgan»
export const QOLDI_SOAT = 72;

export type VideoQator = {
  holat?: string | null;
  avto?: string | null;
  joylash?: any;
  almash?: boolean | null;
  created_at?: string | Date | null;
};

// Bitta yakuniy video (bosqich = video) qayerga ketganini aniqlaydi. Tartib muhim: yuqoridagi shart ustun.
export function videoSinf(r: VideoQator, bogLangan = false, hozir = Date.now()): VideoSinf {
  const j = r.joylash && typeof r.joylash === "object" ? r.joylash : {};
  const avto = String(r.avto || "");
  const rost = (x: unknown) => x === true || x === "true";
  // Rejalangan post yangi versiya bilan almashtirilgan (avtopilot) yoki format o'zgartirilib qayta yasalgan
  if (j.almashtirildi || r.almash || avto === "qayta" || avto.startsWith("almashtirildi")) return "eski";
  // Joylangan/rejalangan, keyin olib tashlangan (o'chirish, yangi tizimga o'tish, pauza)
  if (rost(j.ochirildi)) return "arxiv";
  if ((r.holat === "joylandi" && j.post_id) || bogLangan) return "joylandi";
  if (r.holat === "rad" || r.holat === "xato" || ["rad", "takror", "mediasiz", "xato"].includes(avto)) return "rad";
  if (r.holat === "bekor" || ["bekor", "ochirildi", "v5_otish", "pauza_bekor"].includes(avto)) return "arxiv";
  const t = r.created_at ? new Date(r.created_at).getTime() : hozir;
  return hozir - t > QOLDI_SOAT * 3600e3 ? "qoldi" : "navbatda";
}

export function sinflarSoni(l: VideoSinf[]): Record<VideoSinf, number> {
  const o = Object.fromEntries(SINFLAR.map((s) => [s, 0])) as Record<VideoSinf, number>;
  for (const s of l) o[s]++;
  return o;
}

// ---------------- Chiqishlar: platforma postlari → bitta video = bitta chiqish ----------------
export type Post = {
  id: string;
  post_id?: string | null;   // Zernio post ID (latePostId) — bitta post bir nechta platformaga chiqishi mumkin
  platforma?: string | null;
  vaqt: string;              // publishedAt (ISO)
  matn?: string | null;
  vazifa_id?: number | null; // Studiya video vazifasi (bog'langan bo'lsa)
  sinov?: boolean;           // hook sinovi varianti
};

// Bir xil post_id yoki bir xil vazifa — bitta chiqish. Bog'lanmagan (qo'lda / chatdan) postlar: har xil platformada,
// oralig'i ≤ oyna — bitta video (6.11 da IG 09:45 va YT 09:37 — bitta «Mechanical Turk»). Bitta chiqishda har platformadan ko'pi bilan 1 post.
export function chiqishlar<T extends Post>(postlar: T[], oynaDaq = 30): T[][] {
  const n = postlar.length;
  const ota = Array.from({ length: n }, (_, i) => i);
  const top = (i: number): number => (ota[i] === i ? i : (ota[i] = top(ota[i])));
  const plat = Array.from({ length: n }, (_, i) => new Set([String(postlar[i].platforma || "?")]));
  const vaz = Array.from({ length: n }, (_, i) => new Set(postlar[i].vazifa_id ? [postlar[i].vazifa_id!] : []));
  const birlash = (a: number, b: number, majburiy = false) => {
    const x = top(a), y = top(b);
    if (x === y) return;
    if (!majburiy) {
      for (const p of plat[y]) if (plat[x].has(p)) return;
      if (vaz[x].size && vaz[y].size && ![...vaz[y]].some((v) => vaz[x].has(v))) return;
    }
    ota[y] = x;
    for (const p of plat[y]) plat[x].add(p);
    for (const v of vaz[y]) vaz[x].add(v);
  };
  // Bir Zernio posti — doim bitta chiqish. Bir vazifa: sinov variantlari — bitta video; oddiy postlarda faqat platformalar
  // kesishmasa (aks holda bu ikki marta joylangan bitta video — takrorlar() ushlaydi)
  const kalit = new Map<string, number>();
  postlar.forEach((p, i) => {
    for (const k of [p.post_id ? `p:${p.post_id}` : "", p.vazifa_id ? `v:${p.vazifa_id}` : ""].filter(Boolean)) {
      if (kalit.has(k)) birlash(kalit.get(k)!, i, k.startsWith("p:") || !!(p.sinov && postlar[kalit.get(k)!].sinov)); else kalit.set(k, i);
    }
  });
  const vaqt = postlar.map((p) => Date.parse(p.vaqt) || 0);
  const juft: Array<[number, number, number]> = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (postlar[i].sinov || postlar[j].sinov) continue;
    const d = Math.abs(vaqt[i] - vaqt[j]);
    if (d <= oynaDaq * 60e3 && postlar[i].platforma !== postlar[j].platforma) juft.push([d, i, j]);
  }
  juft.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of juft) birlash(i, j);
  const g = new Map<number, T[]>();
  postlar.forEach((p, i) => { const r = top(i); if (!g.has(r)) g.set(r, []); g.get(r)!.push(p); });
  return [...g.values()].sort((a, b) => Math.min(...b.map((p) => Date.parse(p.vaqt) || 0)) - Math.min(...a.map((p) => Date.parse(p.vaqt) || 0)));
}

// ---------------- Takror: bir mavzu qisqa vaqt ichida ikki marta chiqqan ----------------
const TOZA = /[‘’ʻʼ`´']/g;
export function birinchiQator(s: unknown): string {
  return String(s ?? "").split(/\r?\n/).map((x) => x.trim()).find(Boolean) ?? "";
}
export function tokenlar(s: unknown): Set<string> {
  return new Set(String(s ?? "").toLowerCase().replace(TOZA, "").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length >= 3));
}
// Jaccard o'xshashligi. `umumiy` — loyihaning ko'p postida takrorlanadigan so'zlar (seriya nomi: «SIZ NIMA QILASIZ?»),
// ular hisobga kirmaydi — aks holda bir seriyaning har xil qismlari «takror» bo'lib qolardi.
export function oxshashlik(a: unknown, b: unknown, umumiy?: Set<string>): number {
  const ol = (s: unknown) => { const t = tokenlar(s); if (umumiy) for (const w of umumiy) t.delete(w); return t; };
  const x = ol(a), y = ol(b);
  if (!x.size || !y.size) return 0;
  let k = 0;
  for (const w of x) if (y.has(w)) k++;
  return k / (x.size + y.size - k);
}
export const TAKROR_CHEGARA = 0.6;

// Kamida `min` ta qatorda uchraydigan so'zlar (har qator bir marta sanaladi)
export function umumiySozlar(qatorlar: unknown[], min = 3): Set<string> {
  const n = new Map<string, number>();
  for (const q of qatorlar) for (const w of tokenlar(q)) n.set(w, (n.get(w) || 0) + 1);
  return new Set([...n].filter(([, k]) => k >= min).map(([w]) => w));
}

// Chiqishlar juftlari: oralig'i ≤ soat va bir platformadagi birinchi qatorlar (YouTube'da — sarlavha) o'xshash.
// Hook sinovi variantlari (ataylab o'xshash) hisobga kirmaydi.
export function takrorlar<T extends Post>(guruhlar: T[][], soat = 72, chegara = TAKROR_CHEGARA): Array<{ a: number; b: number; platforma: string; oxshash: number }> {
  const out: Array<{ a: number; b: number; platforma: string; oxshash: number }> = [];
  const t = guruhlar.map((g) => Math.min(...g.map((p) => Date.parse(p.vaqt) || 0)));
  const umumiy = new Map<string, Set<string>>();
  for (const pl of new Set(guruhlar.flat().map((p) => String(p.platforma || "")))) {
    umumiy.set(pl, umumiySozlar(guruhlar.map((g) => g.filter((p) => String(p.platforma || "") === pl).map((p) => birinchiQator(p.matn)).join(" "))));
  }
  for (let i = 0; i < guruhlar.length; i++) for (let j = i + 1; j < guruhlar.length; j++) {
    if (guruhlar[i].some((p) => p.sinov) || guruhlar[j].some((p) => p.sinov)) continue;
    // Bitta Studiya videosi ikki chiqishda — aniq takror (vaqtidan qat'i nazar)
    const vi = new Set(guruhlar[i].map((p) => p.vazifa_id).filter(Boolean));
    const umum = guruhlar[j].find((p) => p.vazifa_id && vi.has(p.vazifa_id));
    if (umum) { out.push({ a: i, b: j, platforma: String(umum.platforma || ""), oxshash: 1 }); continue; }
    if (Math.abs(t[i] - t[j]) > soat * 3600e3) continue;
    let eng = { platforma: "", oxshash: 0 };
    for (const p of guruhlar[i]) for (const q of guruhlar[j]) {
      if (p.platforma !== q.platforma) continue;
      const s = oxshashlik(birinchiQator(p.matn), birinchiQator(q.matn), umumiy.get(String(p.platforma || "")));
      if (s > eng.oxshash) eng = { platforma: String(p.platforma || ""), oxshash: s };
    }
    if (eng.oxshash >= chegara) out.push({ a: i, b: j, ...eng });
  }
  return out;
}

// ---------------- Eskirgan analitika ----------------
// Zernio platformadan yangi raqam ololmasa «oxirgi ma'lum qiymat»ni qaytaradi (syncStatus = unavailable).
export function eskirganmi(p: { yangilandi?: string | null; sinxron?: string | null }, hozir = Date.now(), soat = 48): boolean {
  if (p.sinxron === "unavailable" || p.sinxron === "failed") return true;
  const t = p.yangilandi ? Date.parse(p.yangilandi) : NaN;
  return Number.isFinite(t) && hozir - t > soat * 3600e3;
}
