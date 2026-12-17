// Sahna arxivi (kadr darvozasi, 2026-11-26): KADRLAR bosqichidagi sahna kodi (sahna.tgz) Studiya OS bazasida saqlanadi —
// Zernio presigned yuklash faqat media (rasm/video) qabul qiladi, .tgz u yerga tushmagan (#272 → #274 xatosi).
// Ingichka arxiv: faqat kod va kichik fayllar (node_modules, dist, tekstura, audio, kadrlar — kit va ovoz_url dan tiklanadi).
import { q } from "./db";

const MAKS = 3_000_000; // bayt (Vercel so'rov chegarasi ~4,5 MB, base64 bilan)
let tayyor = false;
async function jadval() {
  if (tayyor) return;
  await q(`create table if not exists sahna_arxiv (id bigserial primary key, vazifa_id int, brend_id int, data bytea not null, hajm int, created_at timestamptz default now())`);
  tayyor = true;
}

export async function saqla(b: { vazifa_id?: unknown; brend_id?: unknown; b64?: unknown }) {
  const s = String(b.b64 || "").replace(/\s+/g, "");
  if (!s) return { xato: "b64 bo'sh" };
  const buf = Buffer.from(s, "base64");
  if (!buf.length) return { xato: "b64 noto'g'ri" };
  if (buf.length > MAKS) return { xato: `sahna ${Math.round(buf.length / 1e5) / 10} MB — 3 MB dan katta. node_modules, dist, tex, audio va kadrlarni chiqarib tashlang (sahna.sh joyla shunday qiladi)` };
  await jadval();
  const r = (await q(`insert into sahna_arxiv (vazifa_id, brend_id, data, hajm) values ($1, $2, $3, $4) returning id`, [Number(b.vazifa_id) || null, Number(b.brend_id) || null, buf, buf.length]))[0];
  return { ok: true, id: Number(r.id), sahna_url: `sahna:${r.id}`, hajm: buf.length };
}

export async function ol(b: { id?: unknown; sahna_url?: unknown }) {
  const id = Number(String(b.id ?? b.sahna_url ?? "").replace(/^sahna:/, ""));
  if (!id) return { xato: "id kerak (sahna:<id>)" };
  await jadval();
  const r = (await q(`select data, hajm, vazifa_id from sahna_arxiv where id = $1`, [id]))[0];
  if (!r) return { xato: `sahna:${id} topilmadi` };
  return { ok: true, id, vazifa_id: r.vazifa_id, hajm: r.hajm, b64: Buffer.from(r.data).toString("base64") };
}
