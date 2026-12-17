// Video formati: Shorts (9:16, ≤60 s, YouTube Shorts + Instagram Reels) yoki uzun (16:9, 5–8 daq, faqat YouTube).
// Format zanjirning har bosqichida aniq: ssenariy → tanlov → kadr → video → joylash.

export type Format = "shorts" | "uzun";

export const FORMAT: Record<Format, { nom: string; qisqa: string; olcham: string; uzunlik: string; soz: string; platformalar: string[]; joy: string }> = {
  shorts: {
    nom: "Shorts / Reels", qisqa: "Shorts 9:16", olcham: "1080×1920 (9:16, vertikal)", uzunlik: "35–60 s; tushuntirish va masal 90 s gacha (egasi namunalari 44–98 s, har 3–5 s yangi ma'lumot sharti bilan)",
    soz: "ingliz ~85–130 so'z, o'zbek ~70–110 so'z", platformalar: ["youtube", "instagram"], joy: "YouTube Shorts + Instagram Reels",
  },
  uzun: {
    nom: "YouTube uzun video", qisqa: "Uzun 16:9", olcham: "1920×1080 (16:9, gorizontal)", uzunlik: "5–8 daqiqa",
    soz: "ingliz ~750–1150 so'z, o'zbek ~600–950 so'z", platformalar: ["youtube"], joy: "faqat YouTube (oddiy video); Instagram'ga chiqmaydi",
  },
};

export function formatOl(x: unknown): Format | null {
  const s = String(x ?? "").trim().toLowerCase();
  if (!s) return null;
  if (/^(uzun|long|16[:x×]9|horizontal|gorizontal|youtube[ _-]?long|video)$/.test(s)) return "uzun";
  if (/^(shorts?|reels?|qisqa|9[:x×]16|vertical|vertikal)$/.test(s)) return "shorts";
  return null;
}

// Erkin matndan (kalendar bandi nomi, izoh, so'rov): «5-7 min», «uzun», «asosiy video» → uzun; «shorts», «reels» → shorts
export function formatTaxmin(...matnlar: unknown[]): Format | null {
  const t = matnlar.map((x) => String(x ?? "")).join(" ").toLowerCase();
  if (!t.trim()) return null;
  if (/\bshorts?\b|\breels?\b|qisqa video|9:16|vertikal/.test(t)) return "shorts";
  if (/\d+\s*[-–]?\s*\d*\s*(min|daq|daqiqa|minut)|uzun video|uzun format|long[- ]?form|asosiy video|16:9|gorizontal/.test(t)) return "uzun";
  return null;
}

export const formatUzunlikdan = (s: unknown): Format | null => (Number(s) > 0 ? (Number(s) > 75 ? "uzun" : "shorts") : null);

// Agent buyrug'iga qo'shiladigan aniq talablar
export function formatTalabi(f: Format) {
  const x = FORMAT[f];
  return `FORMAT: ${x.nom} — ${x.olcham}, ${x.uzunlik}. Hikoyachi matni: ${x.soz}. Joylash: ${x.joy}.`;
}
