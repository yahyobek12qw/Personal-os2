// Media proksi: Telegram arxivi (f=file_id) va tashqi URL (u=…). Range bo'laklari ≤3.5 MB (Vercel javob chegarasi).

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { imzoTekshir, urlImzoTekshir } from "../lib/media";
import { fayl as uslubFayl } from "../lib/uslubKutubxona";

const BOLAK = 3.5 * 1024 * 1024;
const YOL = new Map<string, { path: string; size: number; t: number }>();
const TURLAR: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", m4v: "video/mp4",
  oga: "audio/ogg", ogg: "audio/ogg", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", pdf: "application/pdf",
};

async function faylYoli(token: string, f: string) {
  const k = YOL.get(f);
  if (k && Date.now() - k.t < 50 * 60 * 1000) return k;
  const r = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(f)}`);
  const d: any = await r.json();
  if (!d.ok) return null;
  const v = { path: d.result.file_path as string, size: Number(d.result.file_size ?? 0), t: Date.now() };
  YOL.set(f, v);
  return v;
}

function oraliq(range: string, size: number) {
  const m = range.match(/bytes=(\d*)-(\d*)/);
  let bosh = 0;
  let oxir = size ? size - 1 : 0;
  if (m) {
    if (m[1]) bosh = Number(m[1]);
    else if (m[2]) bosh = Math.max(0, size - Number(m[2]));
    if (m[1] && m[2]) oxir = Number(m[2]);
  }
  if (size) oxir = Math.min(oxir, bosh + BOLAK - 1, size - 1);
  return { bosh, oxir, qisman: Boolean(m) || size > BOLAK };
}

function yoz(res: VercelResponse, buf: Buffer, turi: string, bosh: number, size: number, qisman: boolean) {
  res.setHeader("Content-Type", turi);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, max-age=21600");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Expose-Headers", "Content-Range, Content-Length, Accept-Ranges");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Content-Length", String(buf.length));
  if (qisman && size) {
    res.setHeader("Content-Range", `bytes ${bosh}-${bosh + buf.length - 1}/${size}`);
    return res.status(206).end(buf);
  }
  return res.status(200).end(buf);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const e = Number(req.query.e || 0);
  const s = String(req.query.s || "");
  const range = String(req.headers.range || "");

  // ----- Laboratoriya namunasi (bazada, ≤3 MB; id — tasodifiy uuid) -----
  const uf = String(req.query.uf || "");
  if (uf) {
    const f = await uslubFayl(uf).catch(() => null);
    if (!f) return res.status(404).send("topilmadi");
    const buf = Buffer.from(f.data);
    res.setHeader("Content-Type", f.mime);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "private, max-age=86400");
    const m = range.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      const bosh = m[1] ? Number(m[1]) : 0;
      const oxir = m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1;
      res.status(206).setHeader("Content-Range", `bytes ${bosh}-${oxir}/${buf.length}`);
      res.setHeader("Content-Length", String(oxir - bosh + 1));
      return res.end(buf.subarray(bosh, oxir + 1));
    }
    res.setHeader("Content-Length", String(buf.length));
    return res.status(200).end(buf);
  }

  // ----- Tashqi URL -----
  const u = String(req.query.u || "");
  if (u) {
    if (!urlImzoTekshir(u, e, s) || !/^https:\/\//.test(u)) return res.status(403).send("forbidden");
    let size = 0;
    let turi = "application/octet-stream";
    const h = await fetch(u, { method: "HEAD" }).catch(() => null);
    if (h?.ok) {
      size = Number(h.headers.get("content-length") || 0);
      turi = h.headers.get("content-type") || turi;
    }
    const { bosh, oxir, qisman } = oraliq(range, size);
    const r = await fetch(u, { headers: size ? { Range: `bytes=${bosh}-${oxir}` } : {} });
    if (!r.ok && r.status !== 206) return res.status(502).send("upstream");
    const buf = Buffer.from(await r.arrayBuffer());
    if (!size && buf.length > BOLAK) return res.status(413).send("too big");
    return yoz(res, buf, r.headers.get("content-type") || turi, bosh, size, qisman && Boolean(size));
  }

  // ----- Telegram fayli -----
  const f = String(req.query.f || "");
  if (!f || !imzoTekshir(f, e, s)) return res.status(403).send("forbidden");
  const token = process.env.TELEGRAM_BOT_TOKEN!;
  const y = await faylYoli(token, f);
  if (!y) return res.status(413).send("too big or missing");
  const ext = y.path.split(".").pop()?.toLowerCase() ?? "";
  const turi = TURLAR[ext] ?? (y.path.startsWith("photos/") || y.path.startsWith("thumbnails/") ? "image/jpeg" : "application/octet-stream");
  const { bosh, oxir, qisman } = oraliq(range, y.size);
  const r = await fetch(`https://api.telegram.org/file/bot${token}/${y.path}`, {
    headers: qisman && y.size ? { Range: `bytes=${bosh}-${oxir}` } : {},
  });
  if (!r.ok && r.status !== 206) return res.status(502).send("upstream");
  const buf = Buffer.from(await r.arrayBuffer());
  return yoz(res, buf, turi, bosh, y.size, qisman);
}
