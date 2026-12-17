// Eski Studiya doskasining API'si (/api/studio) — tasdiqlash mantiqi o'sha yerda.
// Studiya OS egasining nomidan (Telegram initData bot tokeni bilan imzolanadi) chaqiradi.
// Faqat ko'rib chiqish amallari ruxsat etilgan: joylash (reliz), arxiv, o'chirish — faqat doskada.

import crypto from "node:crypto";
import { STUDIYA_URL } from "./platforma";

const API = new URL("/api/studio", STUDIYA_URL).toString();

export const STUDIO_RUXSAT = ["kutish", "tasdiq", "variant", "qayta", "rad", "eskirgan", "urin", "vazifa"] as const;

export function initData() {
  const tok = process.env.TELEGRAM_BOT_TOKEN || "";
  const uid = Number(process.env.ALLOWED_CHAT_ID);
  if (!tok || !uid) throw new Error("Telegram sozlanmagan");
  const p: Record<string, string> = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: "AAstudiyaos",
    user: JSON.stringify({ id: uid, first_name: "Studiya OS" }),
  };
  const dc = Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join("\n");
  const kalit = crypto.createHmac("sha256", "WebAppData").update(tok).digest();
  p.hash = crypto.createHmac("sha256", kalit).update(dc).digest("hex");
  return new URLSearchParams(p).toString();
}

export async function studioAmal(amal: string, body: Record<string, unknown>) {
  if (!(STUDIO_RUXSAT as readonly string[]).includes(amal)) throw new Error("Bu amal faqat Studiya doskasida");
  if (amal === "vazifa" && !["ha", "yoq", "oz"].includes(String(body.amal))) throw new Error("Noto'g'ri amal");
  const r = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Init-Data": initData() },
    body: JSON.stringify({ ...body, action: amal }),
    signal: AbortSignal.timeout(25000),
  });
  const d: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error || `Studiya ${r.status}`);
  return d;
}
