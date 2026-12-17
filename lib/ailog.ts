// AI so'rovlari jurnali: qaysi kalit, qaysi model, natija (200 / 429 / xato) va vaqt.
// «Tizim holati» bo'limi bugungi sarf va limit holatini shu yerdan ko'rsatadi.
import { q } from "./db";

let tayyor: Promise<unknown> | null = null;
const jadval = () => (tayyor ??= q(`create table if not exists ai_log (
  id bigserial primary key, vaqt timestamptz not null default now(), kalit int not null default 1,
  model text not null, holat int not null, ms int, joy text)`).then(() => q(`create index if not exists ai_log_vaqt on ai_log (vaqt desc)`)).catch(() => { tayyor = null; }));

export async function aiLog(kalit: number, model: string, holat: number, ms: number, joy: string) {
  try { await jadval(); await q(`insert into ai_log (kalit, model, holat, ms, joy) values ($1,$2,$3,$4,$5)`, [kalit, model, holat, Math.round(ms), joy]); } catch { /* jurnal ixtiyoriy */ }
}

export async function aiStat() {
  await jadval();
  const [bugun, oxirgi429, soat] = await Promise.all([
    q(`select kalit, model, count(*)::int jami, count(*) filter (where holat = 200)::int ok, count(*) filter (where holat = 429)::int lim, round(avg(ms) filter (where holat = 200))::int ms
       from ai_log where vaqt >= date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent' and joy <> 'tekshiruv' group by 1,2 order by 1, 3 desc`),
    q(`select distinct on (kalit, model) kalit, model, vaqt from ai_log where holat = 429 and vaqt > now() - interval '48 hours' order by kalit, model, vaqt desc`),
    q(`select to_char(date_trunc('hour', vaqt at time zone 'Asia/Tashkent'),'HH24') soat, count(*)::int n from ai_log where vaqt > now() - interval '24 hours' and joy <> 'tekshiruv' group by 1 order by 1`),
  ]);
  const tekshiruv = await q(`select distinct on (kalit, model) kalit, model, holat, ms, vaqt from ai_log where joy = 'tekshiruv' and vaqt > now() - interval '7 days' order by kalit, model, vaqt desc`);
  // Nazoratchining «qulog'i» (geminiTekshir): oxirgi so'rovlar — qaysi model, holat (0 = vaqt tugadi/uzildi) va necha ms
  const eshit = await q(`select to_char(vaqt at time zone 'Asia/Tashkent','DD.MM HH24:MI') vaqt, kalit, model, holat, ms from ai_log where joy = 'eshit' and vaqt > now() - interval '3 days' order by id desc limit 10`).catch(() => []);
  return { bugun, oxirgi429, soat, tekshiruv, eshit };
}
