// Media havolalari: Telegram arxividagi fayllar (file_id) va tashqi URL'lar imzolangan proksi orqali.
// Bot tokeni brauzerga chiqmaydi; havola soat boshiga yaxlitlangan muddat bilan (kesh ishlaydi).

import crypto from "node:crypto";

const kalit = () => `${process.env.TELEGRAM_BOT_TOKEN}:media`;
const hmac = (s: string) => crypto.createHmac("sha256", kalit()).update(s).digest("hex").slice(0, 32);
const muddat = (soat = 7) => (Math.floor(Date.now() / 3600000) + soat) * 3600;

export function imzoTekshir(f: string, e: number, s: string) {
  if (!e || e < Date.now() / 1000) return false;
  const t = hmac(`${f}.${e}`);
  return t.length === s.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(s));
}

// Telegram file_id → /api/media?f=…
export function proksi(f: string) {
  const e = muddat();
  return `/api/media?f=${encodeURIComponent(f)}&e=${e}&s=${hmac(`${f}.${e}`)}`;
}

// Tashqi URL (masalan, Zernio yoki studiya natijasi) → /api/media?u=… (CORS va Range uchun)
export function urlProksi(u: string) {
  const e = muddat(12);
  return `/api/media?u=${encodeURIComponent(u)}&e=${e}&s=${hmac(`u:${u}.${e}`)}`;
}
export function urlImzoTekshir(u: string, e: number, s: string) {
  return imzoTekshir(`u:${u}`, e, s);
}

// Doimiy havola (muddati 2100-yil) — chatdagi tayyor videolar uchun
export function doimiyProksi(f: string) {
  const e = 4102444800;
  return `/api/media?f=${encodeURIComponent(f)}&e=${e}&s=${hmac(`${f}.${e}`)}`;
}
