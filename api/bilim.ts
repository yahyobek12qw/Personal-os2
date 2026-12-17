// Agent bilimlari: API orqali chaqiriladigan Claude agentlari Project'ga ulana olmaydi —
// kerakli hujjatlarni shu yerdan o'qiydi. Kirish: agent kaliti (Bearer agent:…) yoki egasi sessiyasi.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { kim, agentmi } from "../lib/sessiya";

const DIR = path.join(process.cwd(), "bilim");
const BINAR = /\.(glb|gltf|bin|fbx|png|jpe?g|webp|ktx2)$/i;
// .js kit kodlari asl holida (web/build.mjs yozadi): Vercel includeFiles dagi .js ni CommonJS ga o'giradi — agentga ES modul kerak
let ASL: Record<string, string> | null | undefined;
const asl = () => { if (ASL === undefined) { try { ASL = JSON.parse(readFileSync(path.join(DIR, "_kod-asl.json"), "utf8")); } catch { ASL = null; } } return ASL; };
// Ichki papkalar ham (loyihalar/<loyiha>/<fayl>) — har loyihaning bilim bazasi
const royxat = (ich = ""): string[] => readdirSync(path.join(DIR, ich), { withFileTypes: true })
  .filter((d) => /^[\w.-]+$/.test(d.name))
  .flatMap((d) => (d.isDirectory() ? royxat(ich ? `${ich}/${d.name}` : d.name) : [ich ? `${ich}/${d.name}` : d.name])).sort();

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (!agentmi(req.headers) && !kim(req.headers)) return res.status(401).json({ error: "Kirish kerak" });
  const f = String(req.query.f || "");
  const fayllar = royxat().filter((x) => x !== "_kod-asl.json");
  if (!f) return res.json({ fayllar, izoh: "?f=<fayl> bilan o'qing. Asosiy: README.md, qoidalar.md, 17-kod-video-tizimi.md (0-bo'lim — 📷 REAL MEDIA, 1–8 — 🎨 2D; buyruqdagi VIZUAL qatori hal qiladi), uslublar.md (2D uslublar), media-kit/README.md (manbalar, namunalar media-kit/<loyiha>/kadr1.html va test-01/, tayyorla.sh). Loyiha: loyihalar/<loyiha>/brendbuk.md §4 va vizual-tadqiqot-2026-11.md. Loyiha bilimi: loyihalar/<loyiha>/README.md (avtomobil, multik, ingliz-tili, qurilish-global, kino, qurilish-uz)" });
  if (!fayllar.includes(f)) return res.status(404).json({ error: "Bunday fayl yo'q", fayllar });
  // Binar (3D modellar, teksturalar): Buffer holida — utf8 o'qish ularni buzadi. Vercel javob chegarasi 4,5 MB — fayllar ≤ 4 MB saqlanadi.
  if (BINAR.test(f)) {
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Cache-Control", "private, max-age=86400");
    return res.send(readFileSync(path.join(DIR, f)));
  }
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const a = f.endsWith(".js") ? asl()?.[f] : undefined;
  res.setHeader("X-Manba", a != null ? "asl" : "fayl");
  return res.send(a ?? readFileSync(path.join(DIR, f), "utf8"));
}
