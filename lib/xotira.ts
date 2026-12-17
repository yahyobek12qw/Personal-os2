// Loyiha xotirasi: har loyiha (brend) bo'yicha profil, saboqlar, tanlovlar, videolar, trendlar va natijalar.
// Chat (Gemini) va Claude agenti (Opus) ssenariy/video oldidan shu kontekstni oladi — loyihalar aralashmaydi.
import { bilimQator, pasportQator, loyihaV3 } from "./loyihalar";
import { q } from "./db";
const SLOT_MAX = 9; // eski «ish oynasi» (Jadval v6 dan beri tartibga ta'sir qilmaydi)
import * as zernio from "./zernio";
import { kontekstQator as uslubKontekst } from "./uslubKutubxona";
import { TUR_MAP, yoqilganTurlar } from "./turlar";
import { USLUB_MAP, yoqilganUslublar, mavzuOl } from "./uslublar";

// niyat — avtonom agent keyingi o'zgartirmoqchi bo'lgan narsa ([vizual] [ovoz] [uslub] [hook] [mavzu] [format]); kerak — agentga egasidan/resursdan nima kerak
export const XOTIRA_TURLARI = ["profil", "qoida", "saboq", "trend", "tanlov", "fikr", "ssenariy", "video", "post", "natija", "tahlil", "niyat", "kerak"] as const;

let tayyor = false;
export async function jadval() {
  if (tayyor) return;
  await zernio.jadval();
  await q(`create table if not exists loyiha_xotira (
    id serial primary key, brend_id integer not null, tur text not null, matn text not null,
    manba text, agent_id integer, created_at timestamptz not null default now())`);
  await q(`create index if not exists loyiha_xotira_brend on loyiha_xotira (brend_id, created_at desc)`);
  await q(`alter table brendlar add column if not exists profil jsonb`);
  await q(`alter table brendlar add column if not exists sozlama jsonb`);
  await q(`alter table agent_vazifalar add column if not exists rejim text`).catch(() => {});
  await q(`alter table agent_vazifalar add column if not exists bosqich text`).catch(() => {});
  await q(`alter table agent_vazifalar add column if not exists suhbat_id text`).catch(() => {});
  // Loyiha bo'yicha ajratish: har yozuv qaysi loyihaga tegishli
  for (const t of ["fayllar", "elementlar", "sahifalar"]) await q(`alter table ${t} add column if not exists brend_id integer`).catch(() => {});
  await q(`alter table fayllar add column if not exists tg_mavzu integer`).catch(() => {});
  await q(`alter table kontent_reja add column if not exists reja_id integer`).catch(() => {});
  await q(`alter table kontent_reja add column if not exists format text`).catch(() => {});
  await q(`alter table kontent_reja add column if not exists video_turi text`).catch(() => {});
  await q(`alter table kontent_reja add column if not exists uslub text`).catch(() => {});
  await q(`create table if not exists loyiha_reja (
    id serial primary key, brend_id integer not null, davr text not null, bosh date not null, oxir date not null,
    nom text not null, matn text, maqsadlar jsonb not null default '[]', bandlar jsonb not null default '[]',
    holat text not null default 'qoralama', agent_id integer, tahlil text,
    created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
  await q(`create index if not exists loyiha_reja_brend on loyiha_reja (brend_id, bosh desc)`);
  await q(`create table if not exists menejer_jurnal (
    id serial primary key, brend_id integer, sana date not null, amal text not null, matn text, agent_id integer,
    created_at timestamptz not null default now())`);
  tayyor = true;
}

export async function yoz(brendId: number, tur: string, matn: string, manba = "chat", agentId: number | null = null) {
  await jadval();
  const t = (XOTIRA_TURLARI as readonly string[]).includes(tur) ? tur : "saboq";
  const m = String(matn || "").trim().slice(0, 2000);
  if (!brendId || !m) return null;
  // Bir xil yozuv qayta tushmasin
  const bor = await q(`select id from loyiha_xotira where brend_id = $1 and tur = $2 and matn = $3 limit 1`, [brendId, t, m]);
  if (bor.length) return bor[0].id;
  return (await q(`insert into loyiha_xotira (brend_id, tur, matn, manba, agent_id) values ($1, $2, $3, $4, $5) returning id`, [brendId, t, m, manba, agentId]))[0].id;
}

export async function royxat(brendId: number, limit = 80) {
  await jadval();
  return q(`select id, tur, matn, manba, agent_id, to_char(created_at at time zone 'Asia/Tashkent','YYYY-MM-DD HH24:MI') sana from loyiha_xotira where brend_id = $1 order by created_at desc limit $2`, [brendId, limit]);
}
export async function ochir(id: number) { await q(`delete from loyiha_xotira where id = $1`, [id]); return { ok: true }; }

export async function profilOl(brendId: number) {
  await jadval();
  return (await q(`select profil, sozlama from brendlar where id = $1`, [brendId]))[0] ?? { profil: null, sozlama: null };
}
// Profil maydonlari: til, auditoriya, janr, format, uzunlik, ovoz, uslub, platformalar, ishlagan, ishlamagan, maqsad
export async function profilYoz(brendId: number, x: Record<string, unknown>) {
  await jadval();
  const ruxsat = ["til", "auditoriya", "janr", "format", "uzunlik", "ovoz", "uslub", "dvigatel", "platformalar", "ishlagan", "ishlamagan", "maqsad", "chastota", "izoh"];
  const toza: Record<string, unknown> = {};
  for (const k of ruxsat) if (x[k] != null && String(x[k]).trim()) toza[k] = typeof x[k] === "string" ? String(x[k]).slice(0, 600) : x[k];
  toza.yangilangan = new Date().toISOString();
  await q(`update brendlar set profil = coalesce(profil, '{}'::jsonb) || $2::jsonb where id = $1`, [brendId, JSON.stringify(toza)]);
  return { ok: true };
}
export async function sozlamaYoz(brendId: number, x: { til?: unknown; bozor?: unknown; rejim?: string; menejer?: unknown; menejer_limit?: unknown; turlar?: unknown; uslublar?: unknown; mavzular?: unknown; vizual?: unknown; ovoz?: unknown; kun?: unknown; vaqt?: unknown; slot?: unknown; yashirin?: unknown }) {
  await jadval();
  const s: any = {};
  // Loyihada yoqilgan video turlari (bo'sh ro'yxat — hammasi). Opus ssenariy va reja tuzishda faqat shulardan tanlaydi.
  if (Array.isArray(x.turlar)) s.turlar = [...new Set(x.turlar.map(String).filter((t) => TUR_MAP[t]))];
  // Vizual uslublar (bo'sh — hammasi)
  if (Array.isArray(x.uslublar)) s.uslublar = [...new Set(x.uslublar.map(String).filter((u) => USLUB_MAP[u]))];
  // Motion-kit mavzulari (bo'sh — hammasi): zanjir faqat shulardan tanlaydi va har video almashtiradi
  if (Array.isArray(x.mavzular)) s.mavzular = [...new Set(x.mavzular.map(String).filter((m) => mavzuOl(m)))];
  // Loyiha tili va bozori (egasi 2026-11-28: hamma loyiha o'zbekchaga o'tadi) — LOYIHA PASPORTI shundan quriladi
  if (x.til === "uz" || x.til === "en") s.til = x.til;
  if (typeof x.bozor === "string" && x.bozor.trim()) s.bozor = x.bozor.trim().slice(0, 80);
  if (x.rejim === "nazorat" || x.rejim === "avtonom" || x.rejim === "toliq") s.rejim = x.rejim;
  // To'liq avtonom menejersiz ishlamaydi: yoqilganda menejer ham yoqiladi (o'chirilganda menejer o'z holicha qoladi)
  if (x.rejim === "toliq") {
    s.menejer = true;
    const eski = (await q(`select sozlama->>'rejim' r from brendlar where id = $1`, [brendId]))[0]?.r;
    if (eski !== "toliq") s.toliq_sana = new Date().toISOString();
  }
  // Vizual standart: «sora» — har video boshida chat so'raydi; «real» / «2d» — so'ramasdan shu yo'l
  if (x.vizual === "sora" || x.vizual === "real" || x.vizual === "2d") s.vizual = x.vizual;
  // Ovoz (pasport): TTS ovozi, tezlik, ohang — agent buyrug'iga shu matn boradi
  if (typeof x.ovoz === "string" && x.ovoz.trim()) s.ovoz = x.ovoz.trim().slice(0, 400);
  if (x.kun != null && Number(x.kun) >= 1 && Number(x.kun) <= 7) s.kun = Math.round(Number(x.kun));
  if (typeof x.vaqt === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.vaqt.trim())) s.vaqt = x.vaqt.trim();
  if (typeof x.menejer === "boolean") s.menejer = x.menejer;
  if (Array.isArray(x.yashirin)) s.yashirin = x.yashirin.map(String).filter((k) => ["chat", "videolar", "kalendar", "uslublar", "montaj", "tahlil", "xotira", "fayllar"].includes(k));
  // To'liq avtonom ish oynasi (0…SLOT_MAX): band bo'lsa — o'sha loyiha bilan almashadi
  if (x.slot != null && Number.isInteger(Number(x.slot)) && Number(x.slot) >= 0 && Number(x.slot) <= SLOT_MAX) {
    const yangi = Number(x.slot);
    const eski = (await q(`select sozlama->>'slot' s from brendlar where id = $1`, [brendId]))[0]?.s;
    await q(`update brendlar set sozlama = case when $3::text is null then sozlama - 'slot' else sozlama || jsonb_build_object('slot', ($3::text)::int) end where id <> $1 and (sozlama->>'slot')::int = $2`, [brendId, yangi, eski ?? null]);
    s.slot = yangi;
  }
  if (x.menejer_limit != null && Number(x.menejer_limit) >= 0) s.menejer_limit = Math.min(5, Math.round(Number(x.menejer_limit)));
  await q(`update brendlar set sozlama = coalesce(sozlama, '{}'::jsonb) || $2::jsonb where id = $1`, [brendId, JSON.stringify(s)]);
  return { ok: true };
}

const qator = (o: any) => Object.entries(o || {}).filter(([k, v]) => k !== "yangilangan" && v != null && String(v).trim()).map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`).join("\n");

// To'liq kontekst (markdown): agent buyrug'iga va chatga beriladi. qisqa=true — chat tizim prompti uchun ixcham
export async function kontekst(brendId: number, { qisqa = false } = {}) {
  await jadval();
  const b = (await zernio.brendlar()).find((x) => x.id === brendId);
  if (!b) return "";
  const [pr, xot, videolar, reja] = await Promise.all([
    profilOl(brendId),
    q(`select tur, matn, to_char(created_at at time zone 'Asia/Tashkent','YYYY-MM-DD') sana from loyiha_xotira where brend_id = $1 order by created_at desc limit $2`, [brendId, qisqa ? 25 : 80]),
    q(`select id, tur, holat, left(split_part(buyruq, E'\\n', 1), 140) nom, natija->>'matn' natija, to_char(created_at at time zone 'Asia/Tashkent','YYYY-MM-DD') sana
       from agent_vazifalar where brend_id = $1 and tur = 'video' order by id desc limit 8`, [brendId]),
    q(`select nom, holat, to_char(sana,'YYYY-MM-DD') sana, platformalar, izoh from kontent_reja where brend_id = $1 and holat <> 'bekor' and (sana is null or sana >= current_date - 7) order by sana nulls last limit 10`, [brendId]),
  ]);
  let akk: any[] = [], stat: any = null, postlar: any = null;
  if (b.ulangan) {
    const r = await Promise.allSettled([zernio.akkauntlar(brendId), zernio.loyihaStat(brendId, 28), qisqa ? Promise.resolve(null) : zernio.postlarTahlil(brendId)]);
    if (r[0].status === "fulfilled") akk = r[0].value;
    if (r[1].status === "fulfilled") stat = r[1].value;
    if (r[2].status === "fulfilled") postlar = r[2].value;
  }
  const guruh = (t: string[]) => xot.filter((x: any) => t.includes(x.tur)).map((x: any) => `- (${x.sana}) ${x.matn}`).join("\n");
  const s: string[] = [];
  s.push(`# Loyiha: ${b.nom}`);
  { const L = loyihaV3(pr.sozlama?.bilim); const tv = L && L.til !== pr.sozlama?.til ? L.tavsif : b.tavsif; if (tv) s.push(`Tavsif: ${tv}`); }
  if (b.bilim) s.push(bilimQator(b.bilim));
  { const pq = pasportQator(pr.sozlama); if (pq) s.push(pq); }
  // Til/bozor o'zgargan loyiha (egasi 2026-11-28: hamma loyiha o'zbekcha): xotiradagi eski inglizcha/global qoidalar ESKIRGAN —
  // ular o'chirilguncha ham (egasi ruxsati bilan) ssenariy va video agentlari ularga amal qilmasin
  { const L = loyihaV3(pr.sozlama?.bilim); if (L && L.til !== pr.sozlama?.til) s.push(`\n## ⚠️ TIL VA BOZOR O'ZGARDI (egasi qarori 2026-11-28) — USTUN QOIDA
- Endi: ${L.til === "uz" ? "O'ZBEK tili (lotin, ‘ belgisi)" : L.til}, bozor — ${L.bozor}. Ovoz, ekrandagi matn, sarlavha, caption, xeshteg — shu tilda.
- Pastdagi xotirada 2026-11-28 dan oldingi «faqat inglizcha», «ingliz, global», AQSh/Buyuk Britaniya auditoriyasi, dollar ($), °F, fut/gallon/lb, AQSh normalari (IRC, EPA, State Farm kabi AQSh statistikasi), 23:00 yoki UTC tungi chiqish vaqti haqidagi qoida, niyat va saboqlar ESKIRGAN — ularga amal qilma.
- O'lchov metrik (sm, m, kg, °C, litr), pul — so'm; normalar — faqat O'zbekiston (QMQ/ShNK, YHQ) va faqat matni o'qilgan bo'lsa. Fizika va mexanizm haqidagi saboqlar (hook, uzunlik, vizual) o'z kuchida.`); }
  if (akk.length) s.push(`Akkauntlar: ${akk.map((a) => `${a.platforma} @${a.nom}`).join(", ")}`);
  else s.push(b.ulangan ? "Akkauntlar: ulanmagan yoki yo'q" : "Zernio ulanmagan — statistika yo'q");
  if (pr.profil) s.push(`\n## Profil (oldingi tahlil)\n${qator(pr.profil)}`);
  const yt = yoqilganTurlar(pr.sozlama);
  s.push(`\nVideo turlari (egasi yoqqan): ${yt.length ? yt.map((t) => `${TUR_MAP[t].emoji} ${TUR_MAP[t].nom} (${t})`).join(", ") : "hammasi ruxsat"}`);
  const yu = yoqilganUslublar(pr.sozlama);
  s.push(`Vizual uslublar (egasi yoqqan): ${yu.length ? yu.map((u) => `${USLUB_MAP[u].emoji} ${USLUB_MAP[u].nom} (${u})`).join(", ") : "hammasi ruxsat"}`);
  { const uk = await uslubKontekst(brendId); if (uk) s.push(`\n${uk}`); }
  if (!qisqa) {
    const ts = await turStat(brendId, postlar).catch(() => [] as any[]);
    if (ts.length) s.push(`\n## Turlar bo'yicha natija (oxirgi 120 kun)\n${ts.map((t: any) => `- ${t.nom} (${t.id}): ${t.video} video, ${t.joylandi} joylangan${t.korish != null ? `, o'rtacha ${t.korish} ko'rish` : ""}`).join("\n")}`);
  }
  const qd = guruh(["qoida", "profil"]); if (qd) s.push(`\n## Egasining qoidalari\n${qd}`);
  { const kq = await keyingiQator(brendId); if (kq) s.push(kq); }
  if (stat?.jami) {
    const j = stat.jami, o = stat.oldingi || {};
    s.push(`\n## Oxirgi 28 kun\n- Ko'rish: ${j.views ?? 0} (oldingi davr: ${o.views ?? 0}), layk: ${j.likes ?? 0}, izoh: ${j.comments ?? 0}, faollik: ${j.engagementRate ?? "?"}%\n- Obunachilar: ${(stat.obunachi?.byAccount || []).map((a: any) => `${a.platform} ${a.current}`).join(", ") || stat.obunachi?.current || "?"}`);
  }
  if (postlar) {
    const p = (x: any) => `- [${x.platforma}, ${x.sana}, ${x.korish} ko'rish, ${x.layk} layk${x.skip != null ? `, skip ${x.skip}%` : ""}${x.uzunlik ? `, ${x.uzunlik}s` : ""}] ${x.matn.split("\n")[0].slice(0, 110)}`;
    s.push(`\n## Eng ko'p ko'rilgan postlar (120 kun)\n${postlar.top.slice(0, 8).map(p).join("\n") || "- yo'q"}`);
    s.push(`\n## Oxirgi postlar\n${postlar.yangi.slice(0, 6).map(p).join("\n") || "- yo'q"}`);
    const namuna = postlar.top[0]; if (namuna) s.push(`\nEng yaxshi post matni (uslub namunasi):\n"""${namuna.matn.slice(0, 500)}"""`);
  }
  const sb = guruh(["saboq", "natija", "tahlil"]); if (sb) s.push(`\n## Saboqlar va natijalar\n${sb}`);
  const tn = guruh(["tanlov", "fikr"]); if (tn) s.push(`\n## Egasining tanlovlari va fikrlari\n${tn}`);
  const tr = guruh(["trend"]); if (tr) s.push(`\n## Trendlar (sanasi bilan — eskilarini qayta tekshir)\n${tr}`);
  const vd = guruh(["video", "ssenariy", "post"]);
  if (vd || videolar.length) s.push(`\n## Oldingi videolar va ssenariylar\n${[vd, ...videolar.map((v: any) => `- #${v.id} (${v.sana}, ${v.holat}) ${String(v.nom).replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, "")}`)].filter(Boolean).join("\n")}`);
  const fr = await q(`select id, davr, nom, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir, maqsadlar from loyiha_reja where brend_id = $1 and holat = 'faol' order by bosh desc limit 3`, [brendId]).catch(() => []);
  if (fr.length) s.push(`\n## Faol rejalar (maqsadlar)\n${fr.map((r: any) => `- #${r.id} ${r.davr} ${r.bosh}…${r.oxir} «${r.nom}»: ${(r.maqsadlar || []).map((m: any) => `${m.nom} → ${m.maqsad}${m.birlik || ""}`).join("; ")}`).join("\n")}`);
  if (reja.length) s.push(`\n## Kontent rejasi\n${reja.map((r: any) => `- ${r.sana || "sanasiz"} · ${r.nom} (${r.holat})${r.izoh ? ` — ${String(r.izoh).slice(0, 100)}` : ""}`).join("\n")}`);
  const t = s.join("\n");
  return qisqa ? t.slice(0, 3500) : t.slice(0, 14000);
}

// Video turlari bo'yicha natija: nechta video yasalgan, joylangan va (Zernio analitikasi bo'lsa) o'rtacha ko'rish
export async function turStat(brendId: number, tayyorPostlar?: { top: any[]; yangi: any[] } | null) {
  await jadval();
  const v = await q(`select id, holat, zanjir->>'tur' tur, natija->'joylash'->>'post_id' post_id from agent_vazifalar
                     where brend_id = $1 and tur = 'video' and created_at > now() - interval '120 days' and holat not in ('rad','bekor')`, [brendId]);
  const k = await q(`select video_turi tur, zernio_post_id post_id, holat from kontent_reja where brend_id = $1 and video_turi is not null and created_at > now() - interval '120 days'`, [brendId]).catch(() => []);
  if (!v.length && !k.length) return [];
  let korish = new Map<string, number>();
  try { const p = tayyorPostlar === undefined ? await zernio.postlarTahlil(brendId) : tayyorPostlar; if (p) for (const x of [...p.top, ...p.yangi]) for (const id of [x.id, (x as any).post_id].filter(Boolean)) korish.set(String(id), Number(x.korish) || 0); } catch { korish = new Map(); }
  const m = new Map<string, { video: number; joylandi: number; korish: number[] }>();
  const ol = (t: string) => m.get(t) || m.set(t, { video: 0, joylandi: 0, korish: [] }).get(t)!;
  for (const x of v) { if (!x.tur || !TUR_MAP[x.tur]) continue; const o = ol(x.tur); o.video++; if (x.holat === "joylandi") o.joylandi++; if (x.post_id && korish.has(x.post_id)) o.korish.push(korish.get(x.post_id)!); }
  for (const x of k) { if (!TUR_MAP[x.tur]) continue; const o = ol(x.tur); if (x.post_id && korish.has(x.post_id) && !o.korish.length) o.korish.push(korish.get(x.post_id)!); }
  return [...m.entries()].map(([id, o]) => ({ id, nom: TUR_MAP[id].nom, emoji: TUR_MAP[id].emoji, video: o.video, joylandi: o.joylandi, korish: o.korish.length ? Math.round(o.korish.reduce((a, b) => a + b, 0) / o.korish.length) : null, olchandi: o.korish.length }))
    .sort((a, b) => (b.korish ?? -1) - (a.korish ?? -1) || b.video - a.video);
}

// Har videodan keyin bitta tuzatish halqasi (egasi 2026-12-14: «har videodan keyin yaxshilab, nimadir tuzat»):
// video tahlili bitta «[keyingi] …» niyat yozadi; keyingi ssenariy, video va nazoratchi shu qatorni ko'radi va bajarilganini tekshiradi.
export async function keyingiQator(brendId: number): Promise<string> {
  const r = (await q(`select matn, to_char(created_at at time zone 'Asia/Tashkent','YYYY-MM-DD') sana from loyiha_xotira where brend_id = $1 and tur = 'niyat' and matn like '[keyingi]%' and created_at > now() - interval '10 days' order by id desc limit 1`, [brendId]).catch(() => []))[0];
  return r ? `\nKEYINGI VIDEOGA BITTA TUZATISH (oxirgi video tahlilidan, ${r.sana} — MAJBURIY, egasi so'ragan halqa): ${String(r.matn).replace(/^\[keyingi\]\s*/, "").slice(0, 400)}\nShu tuzatish bu videoda bajarilganmi — natijada alohida yoz ("keyingi_bajarildi": true/false + qanday).\n` : "";
}
