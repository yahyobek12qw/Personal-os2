// Katta fayllarni (montaj eksporti) bo'laklab qabul qilish → Telegram fayllar guruhiga yuborish.
// Vercel so'rov hajmi ~4.5 MB bilan cheklangan, shuning uchun brauzer faylni ≤3 MB bo'laklarda yuboradi.
// Bo'laklar Neon'da vaqtincha turadi va yig'ilgach o'chiriladi. Telegram bot orqali yuborish chegarasi — 50 MB.

import { q } from "./db";
import * as v2 from "./v2";
import { arxivgaMedia, type Bolim } from "./arxiv";

export const MAKS = 49 * 1024 * 1024;
const BOLAK = 3 * 1024 * 1024 + 1024;

let tayyor: Promise<unknown> | null = null;
const jadval = () => (tayyor ??= q(`create table if not exists yuklash (id uuid primary key default gen_random_uuid(), nom text, mime text, hajm bigint, n int, created_at timestamptz default now())`)
  .then(() => q(`create table if not exists yuklash_bolak (yuklash_id uuid references yuklash(id) on delete cascade, i int, data bytea, primary key (yuklash_id, i))`))
  .catch((e) => { tayyor = null; throw e; }));

export async function bosh(x: { nom?: string; mime?: string; hajm?: number; n?: number }) {
  await jadval();
  await q(`delete from yuklash where created_at < now() - interval '6 hours'`);
  const hajm = Number(x.hajm) || 0;
  if (hajm <= 0) throw new Error("Fayl bo'sh");
  if (hajm > MAKS) throw new Error(`Fayl ${Math.round(hajm / 1048576)} MB — Telegram orqali saqlash chegarasi 49 MB. Sifatni pasaytirib eksport qiling.`);
  const r = await q(`insert into yuklash (nom, mime, hajm, n) values ($1,$2,$3,$4) returning id`, [String(x.nom || "montaj.mp4").slice(0, 120), String(x.mime || "video/mp4").split(";")[0], hajm, Number(x.n) || 1]);
  return { id: r[0].id, bolak: BOLAK - 1024 };
}

export async function bolak(x: { id: string; i: number; data: string }) {
  const buf = Buffer.from(String(x.data || ""), "base64");
  if (!buf.length || buf.length > BOLAK) throw new Error("Bo'lak hajmi noto'g'ri");
  await q(`insert into yuklash_bolak (yuklash_id, i, data) values ($1,$2,$3) on conflict (yuklash_id, i) do update set data = excluded.data`, [x.id, Number(x.i), buf]);
  return { ok: true };
}

export async function tugat(x: { id: string; kontent_id?: string | null; brend_id?: number | null }) {
  const y = (await q(`select nom, mime, hajm, n from yuklash where id = $1`, [x.id]))[0];
  if (!y) throw new Error("Yuklash topilmadi (6 soatdan eski yoki o'chirilgan)");
  const qism = await q(`select i, data from yuklash_bolak where yuklash_id = $1 order by i`, [x.id]);
  if (qism.length !== Number(y.n)) throw new Error(`Bo'laklar to'liq emas: ${qism.length}/${y.n}`);
  const buf = Buffer.concat(qism.map((r) => Buffer.from(r.data)));
  if (buf.length !== Number(y.hajm)) throw new Error("Fayl hajmi mos kelmadi");
  const mime = String(y.mime);
  const tur = mime.startsWith("video/") ? "video" : mime.startsWith("audio/") ? "ovoz" : mime.startsWith("image/") ? "rasm" : "fayl";
  const bolim = (tur === "fayl" ? "hujjat" : tur) as Bolim;
  const nom = String(y.nom);
  let brend = x.brend_id ? Number(x.brend_id) : null;
  if (!brend && x.kontent_id) brend = (await q(`select brend_id from kontent_reja where id = $1`, [x.kontent_id]))[0]?.brend_id ?? null;
  const a = await arxivgaMedia(new Blob([buf], { type: mime }), nom, bolim, `🎬 ${nom.replace(/[<>&]/g, "")}\n<i>Studiya OS · Montaj</i>`, brend);
  if (!a?.f) throw new Error("Fayllar guruhi ulanmagan");
  const el = await v2.saqla(null, { tur: "qayd", nom: "🎬 " + nom, inbox: false, meta: { manba: "Montaj" } });
  await v2.faylQosh(el.id, { tur, nom, hajm: a.s ?? buf.length, file_id: a.f, thumb_id: a.t ?? null, tg_msg: a.id, tg_bolim: bolim, brend_id: brend, tg_mavzu: a.m ?? null });
  await q(`delete from yuklash where id = $1`, [x.id]);
  if (x.kontent_id) await q(`update kontent_reja set holat = case when holat in ('goya','ssenariy','ishlab_chiqarish') then 'tayyor' else holat end, izoh = trim(coalesce(izoh,'') || E'\\n🎬 Montaj: ' || $2), updated_at = now() where id = $1`, [x.kontent_id, nom]).catch(() => {});
  return { ok: true, element_id: el.id, hajm: buf.length, katta: buf.length > 20 * 1024 * 1024 };
}
