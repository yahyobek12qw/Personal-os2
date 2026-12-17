import { APP_URL } from "./url";
// VIZUAL TANLOV (egasi qarori, 2026-11-22 kech): har video boshida chat so'raydi — «📷 Real media» yoki «🎨 2D».
// real — haqiqiy surat/video (brendbuk §4, bilim/17-kod-video-tizimi.md 0-bo'lim);
// 2d — eski 2D/stickman/Blender/motion uslublari (aralash yoki bitta uslub, bilim/uslublar.md).
// Tanlov zanjirda saqlanadi (zanjir.vizual, ssenariy.vizual). Tanlanmagan eski/avtomatik oqimlar — STANDART_VIZUAL.
export type Vizual = "real" | "2d";
export const STANDART_VIZUAL: Vizual = "real";
export const VIZUAL_NOM: Record<Vizual, string> = { real: "📷 Real media", "2d": "🎨 2D" };

// Egasi so'zidan: «real», «haqiqiy», «foto» → real; «2d», «multfilm», «stickman», «aralash»… → 2d
export function vizualOl(x: unknown): Vizual | null {
  const s = String(x ?? "").toLowerCase().trim();
  if (!s) return null;
  if (/^real|real media|haqiqiy|📷|stok|foto/.test(s)) return "real";
  if (/2d|2д|multfilm|multik uslub|anim|stickman|blender|3d|aralash|chizma|🎨|motion|komiks|akvarel|piksel/.test(s)) return "2d";
  return null;
}
// Ssenariy/zanjir obyekti real media yo'lidami: aniq vizual → uslub «real» → 2D uslub belgisi → standart
export function realmi(s: any): boolean {
  const v = vizualOl(s?.vizual);
  if (v) return v === "real";
  const u = String(s?.uslub ?? "").toLowerCase();
  if (u === "real") return true;
  if (u) return false;
  if (Array.isArray(s?.uslublar) && s.uslublar.length) return s.uslublar.every((x: unknown) => String(x) === "real");
  return STANDART_VIZUAL === "real";
}

export const realDvigatelQatori = (fmt: "shorts" | "uzun") =>
  `Dvigatel: real · bilim/17-kod-video-tizimi.md 0-bo'lim (real media quvuri) · loyiha brendbuki §4 va vizual-tadqiqot-2026-11.md · namuna bilim/media-kit/<loyiha>/kadr1.html va test-01/ (yo'q bo'lsa — eng yaqin loyihaniki) · media: bilim/media-kit/media.py stok/sget · ${fmt === "uzun" ? "1920×1080" : "1080×1920"} · VIZUAL: REAL MEDIA (egasi tanlagan) — 2D multfilm, stickman, Blender, motion-kit chizma sahnalari va chizilgan qahramon ISHLATILMAYDI (multijanr-short, growkaz-stickman skillarini YUKLAMA) · media.py muhiti: STUDIYA_AGENT_KEY = bilim curl'idagi agent kaliti, STUDIYA_URL=${APP_URL}, STUDIYA_LOYIHA = loyiha nomi · avval media-kit/tayyorla.sh · OVOZ/MIKS: «Tabiiy B» — 17-kod «Tabiiy ovoz», media-kit/ovoz-miks.py`;

// 2D yo'li uchun buyruq qatori: egasi aniq 2D tanlagan — real media qoidalari bu videoga TEGISHLI EMAS
export const ikkiDQatori = "VIZUAL: 2D (egasi tanlagan) — real media EMAS: bilim/17-kod-video-tizimi.md 1–8 bo'limlar (arxiv emas, shu video uchun amalda), bilim/uslublar.md; Dvigatel qatoridagi skill/asbob bilan (multijanr-short, growkaz-stickman, uslub-kit.js, blender-sahna.py, motion-kit.mjs). OVOZ/MIKS: «Tabiiy B» — 17-kod «Tabiiy ovoz», media-kit/ovoz-miks.py (2D komediyada ham).";
