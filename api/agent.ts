// Personal 02 — Mustaqil agent navbati API (/api/agent)
// Gemini Schedule (ishchi='gemini': ssenariy, namuna, kadr, video) va
// Claude real-time agenti (ishchi='claude': tahlil, reja, nazorat, joylash) uchun yagona endpoint.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { q } from "../lib/db";
import { agentmi, kim } from "../lib/sessiya";
import { agentTuri } from "../lib/chaqir";

const ishchiHisob = (tur?: string | null, bosqich?: string | null) =>
  agentTuri(tur, bosqich) === "gemini" ? "gemini" : "claude";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!agentmi(req.headers) && !kim(req.headers)) {
    return res.status(401).json({ error: "Kirish kerak (Bearer agent:<STUDIYA_AGENT_KEY>)" });
  }

  try {
    if (req.method === "GET") {
      const filterIshchi = String(req.query.ishchi || "").trim().toLowerCase();
      const rows = await q(
        `select id, loyiha, tur, bosqich, holat, buyruq, brend_id, kontent_id, rejim, taxmin_daq, suhbat_id, ota_id, zanjir, natija, joriy, reja, created_at, updated_at
         from agent_vazifalar
         where holat in ('navbatda', 'tasdiqlandi', 'ishlanmoqda')
         order by id asc
         limit 50`,
      );
      const vazifalar = rows
        .map((r: any) => ({ ...r, ishchi: ishchiHisob(r.tur, r.bosqich) }))
        .filter((r: any) => !filterIshchi || r.ishchi === filterIshchi);
      return res.json({ ok: true, soni: vazifalar.length, vazifalar });
    }

    if (req.method === "POST") {
      const b: any = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const amal = String(b.amal || "");
      const id = Number(b.id || 0);
      if (!id) return res.status(400).json({ error: "id kerak" });

      if (amal === "ol") {
        const model = String(b.model || "gemini-schedule").slice(0, 80);
        const taxmin = Number(b.taxmin_daq || 15);
        const r = await q(
          `update agent_vazifalar
           set holat = 'ishlanmoqda',
               joriy = $2,
               taxmin_daq = coalesce($3, taxmin_daq),
               natija = coalesce(natija, '{}'::jsonb) || jsonb_build_object('model', $2::text),
               updated_at = now()
           where id = $1 and holat in ('navbatda', 'tasdiqlandi')
           returning id, tur, bosqich, holat`,
          [id, model, taxmin],
        );
        return res.json({ ok: true, olindi: r.length > 0, vazifa: r[0] || null });
      }

      if (amal === "jarayon") {
        const joriy = String(b.bosqich || b.joriy || "ishlanmoqda").slice(0, 200);
        await q(`update agent_vazifalar set joriy = $2, updated_at = now() where id = $1`, [id, joriy]);
        return res.json({ ok: true });
      }

      if (amal === "natija") {
        const { amal: _a, id: _i, holat: h, ...rest } = b;
        const yangiHolat = String(h || "bajarildi");
        await q(
          `update agent_vazifalar
           set holat = $2,
               natija = coalesce(natija, '{}'::jsonb) || $3::jsonb,
               updated_at = now()
           where id = $1`,
          [id, yangiHolat, JSON.stringify(rest)],
        );
        return res.json({ ok: true, id, holat: yangiHolat });
      }

      if (amal === "holat") {
        const holat = String(b.holat || "bajarildi");
        const qosh: Record<string, unknown> = {};
        if (b.izoh) qosh.izoh = String(b.izoh).slice(0, 500);
        if (b.havola) qosh.havola = String(b.havola).slice(0, 500);
        await q(
          `update agent_vazifalar
           set holat = $2,
               natija = coalesce(natija, '{}'::jsonb) || $3::jsonb,
               updated_at = now()
           where id = $1`,
          [id, holat, JSON.stringify(qosh)],
        );
        return res.json({ ok: true, id, holat });
      }

      return res.status(400).json({ error: `Noma'lum amal: ${amal}` });
    }

    return res.status(405).json({ error: "Faqat GET va POST" });
  } catch (e: any) {
    console.error("api/agent", e);
    return res.status(500).json({ error: e?.message || "Server xatosi" });
  }
}
