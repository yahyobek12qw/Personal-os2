// Kirish: Telegram Mini App (initData) yoki brauzer (botga kelgan 6 xonali kod).
// Sessiya — imzolangan token (uid.muddat.imzo), 30 kun amal qiladi.

import crypto from "node:crypto";
import { q } from "./db";
import { foydalanuvchi } from "./auth";
import { tg } from "./telegram";

const MUDDAT = 30 * 86400;
const sir = () => process.env.SESSION_SECRET || crypto.createHash("sha256").update(`${process.env.TELEGRAM_BOT_TOKEN}:sessiya`).digest("hex");
const imzo = (s: string) => crypto.createHmac("sha256", sir()).update(s).digest("base64url").slice(0, 32);
const egasi = () => String(process.env.ALLOWED_CHAT_ID || "");

export function tokenBer(uid: string) {
  const exp = Math.floor(Date.now() / 1000) + MUDDAT;
  const t = `${uid}.${exp}`;
  return `${t}.${imzo(t)}`;
}

export function tokenTekshir(token: string): string | null {
  const [uid, exp, s] = String(token || "").split(".");
  if (!uid || !exp || !s) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  const t = imzo(`${uid}.${exp}`);
  if (t.length !== s.length || !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(s))) return null;
  return uid === egasi() ? uid : null;
}

// So'rovdan foydalanuvchini aniqlaydi: Bearer token yoki X-Init-Data
// Rejali Claude agenti uchun kalit (Studiya OS amallarini bajaradi, joylash va kalitlar bundan mustasno)
export function agentmi(headers: Record<string, any>) {
  const k = process.env.STUDIYA_AGENT_KEY;
  const a = String(headers.authorization || "");
  if (!k || !a.startsWith("Bearer agent:")) return false;
  const t = a.slice(13);
  return t.length === k.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(k));
}

export function kim(headers: Record<string, any>): string | null {
  const auth = String(headers.authorization || "");
  if (agentmi(headers)) return egasi();
  if (auth.startsWith("Bearer ")) {
    const u = tokenTekshir(auth.slice(7));
    if (u) return u;
  }
  const init = String(headers["x-init-data"] || "");
  if (init) {
    const u = foydalanuvchi(init);
    if (u && u === egasi()) return u;
  }
  return null;
}

export function initDanToken(initData: string) {
  const u = foydalanuvchi(initData);
  if (!u || u !== egasi()) throw new Error("Bu ilova faqat egasi uchun");
  return tokenBer(u);
}

const hash = (k: string) => crypto.createHmac("sha256", sir()).update(`kod:${k}`).digest("hex");

export async function kodYubor() {
  const oxirgi = await q(`select count(*)::int n from kirish_kod where created_at > now() - interval '10 minutes'`);
  if (oxirgi[0].n >= 5) throw new Error("Ko'p urinish. 10 daqiqadan keyin qayta urining");
  const kod = String(crypto.randomInt(100000, 1000000));
  await q(`insert into kirish_kod (kod_hash, muddat) values ($1, now() + interval '10 minutes')`, [hash(kod)]);
  await tg("sendMessage", {
    chat_id: egasi(),
    text: `🔐 <b>Personal 02</b> — brauzerga kirish kodi:\n\n<code>${kod}</code>\n\n10 daqiqa amal qiladi. Siz so'ramagan bo'lsangiz, e'tibor bermang.`,
    parse_mode: "HTML",
  });
  return { ok: true };
}

export async function kodTekshir(kod: string) {
  const k = String(kod || "").replace(/\D/g, "");
  const r = await q(`select id, kod_hash, urinish from kirish_kod where not ishlatildi and muddat > now() order by id desc limit 1`);
  const x = r[0];
  if (!x) throw new Error("Kod eskirgan. Yangisini so'rang");
  if (x.urinish >= 5) throw new Error("Ko'p xato. Yangi kod so'rang");
  if (hash(k) !== x.kod_hash) {
    await q(`update kirish_kod set urinish = urinish + 1 where id = $1`, [x.id]);
    throw new Error("Kod noto'g'ri");
  }
  await q(`update kirish_kod set ishlatildi = true where id = $1`, [x.id]);
  return tokenBer(egasi());
}
