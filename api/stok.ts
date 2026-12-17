// Stok media qidiruvi — video agent uchun. Kalitlar faqat Vercel'da (lib/stok.ts).
// GET /api/stok?manba=pixabay|unsplash|openverse&q=…&tur=foto|video|audio&n=20&yo=vertikal|gorizontal|kvadrat
// GET /api/stok?dl=<unsplash download_location>  — Unsplash qoidasi: ishlatilgan surat uchun chaqiriladi, yuklash URL'ini qaytaradi
// GET /api/stok?holat=1 — kalitlar holati (faqat status kodlari, kirishsiz)
// GET /api/stok?ishlat=1&manba=…&id=…&sahifa=…&muallif=…&litsenziya=…&korinish=…&tur=…&loyiha=… — video uchun ishlatilgan media (Tahlil uchun)
// `loyiha` — brend id yoki nomi (masalan «Kino»): so'rovlar loyiha bo'yicha hisoblanadi
// Kirish: `Authorization: Bearer agent:<STUDIYA_AGENT_KEY>` yoki egasi sessiyasi.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kim, agentmi } from "../lib/sessiya";
import { qidir, unsplashYukla, holat, log, type Manba, type Tur } from "../lib/stok";
import { brendlar } from "../lib/zernio";

async function brendTop(x: unknown): Promise<number | null> {
  const s = String(x ?? "").trim(); if (!s) return null;
  if (/^\d+$/.test(s)) return Number(s);
  const l = await brendlar(true).catch(() => []);
  const t = s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return l.find((b) => b.nom.toLowerCase().replace(/[^a-z0-9]/g, "").includes(t))?.id ?? null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.query.holat) return res.json(await holat());
    if (!agentmi(req.headers) && !kim(req.headers)) return res.status(401).json({ error: "Kirish kerak" });
    const brend_id = await brendTop(req.query.loyiha);
    if (req.query.dl) return res.json({ url: await unsplashYukla(String(req.query.dl), brend_id) });
    if (req.query.ishlat) {
      const g = (k: string) => (req.query[k] == null ? null : String(req.query[k]));
      await log({ manba: g("manba") || "boshqa", amal: "ishlatildi", tur: g("tur"), media_id: g("id"), sahifa: g("sahifa"), muallif: g("muallif"), litsenziya: g("litsenziya"), korinish: g("korinish"), brend_id });
      return res.json({ ok: true });
    }
    const manba = String(req.query.manba || "pixabay") as Manba;
    const tur = String(req.query.tur || "foto") as Tur;
    const q = String(req.query.q || "").trim();
    if (!q) return res.status(400).json({ error: "q kerak" });
    if (!["pixabay", "unsplash", "openverse"].includes(manba)) return res.status(400).json({ error: "manba: pixabay | unsplash | openverse" });
    if (manba === "unsplash" && tur !== "foto") return res.status(400).json({ error: "Unsplash faqat foto" });
    const { natija, kesh } = await qidir(manba, q, tur, Number(req.query.n || 20), String(req.query.yo || ""), brend_id);
    return res.json({ manba, tur, q, soni: natija.length, kesh, natija });
  } catch (e: any) {
    return res.status(502).json({ error: String(e?.message || e).slice(0, 200) });
  }
}
