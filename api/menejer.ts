// Vercel Cron: har kuni 03:00 UTC (08:00 Toshkent) — avtonom menejer ishga tushadi.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ishla } from "../lib/menejer";
import { davom } from "../lib/avtopilot";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Avtopilot tick (to'liq avtonom loyihalar zanjiri): idempotent va 45 s cheklovli — kalitsiz chaqirish mumkin
  // (ilovaning o'zi, agent va tashqi tick chaqiradi; faqat egasi yoqib qo'ygan zanjirlarni davom ettiradi).
  if (req.query.avtopilot) {
    try {
      const r: any = await davom();
      // Sinov rejimi: tayyor variantlarni joylash va 72 soatdan keyin baholash (idempotent; xatosi avtopilotni to'xtatmaydi)
      const sinov = await import("../lib/sinov").then((m) => m.tekshir()).catch((e) => ({ xato: (e as Error).message }));
      return res.status(200).json({ ...r, sinov });
    } catch (e) { console.error(e); return res.status(500).json({ error: (e as Error).message }); }
  }
  const sir = process.env.CRON_SECRET;
  if (!sir || req.headers.authorization !== `Bearer ${sir}`) return res.status(401).json({ error: "Ruxsat yo'q" });
  try {
    // 2026-12-17: kundalik sarf o'lchovi (kechagi kun) — menejerdan oldin, xatosi menejerni to'xtatmaydi
    const sarf = await import("../lib/sarf").then((m) => m.kunlikYoz({ kun: 3 })).catch((e) => ({ xato: (e as Error).message }));
    return res.status(200).json({ ...(await ishla()), sarf });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: (e as Error).message });
  }
}
