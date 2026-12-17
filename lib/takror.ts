// Takror mavzu tekshiruvi (egasi 2026-12-17: «Tez yordam video bugungi chiqadigan bu mavzu oldin chiqqan»).
// 17.12 bandi «tez yordam + qizil svetofor» 26.11 dagi «sirena chalib kelayotgan tez yordam» videosining takrori edi;
// 16.12 «chapga burilishda qarshidan» — 06.12 takrori. Ssenariy buyurtmasiga oldin chiqqan mavzular ro'yxati va
// shu bandga o'xshash eskilari (vaziyat teglari bo'yicha) qo'shiladi. Takror faqat: ≥ 30 kun, oldingisi yaxshi natija, kamchiliklari tuzatilgan.
import { q } from "./db";

const norm = (s: string) => String(s || "").toLowerCase().replace(/[\u2018\u2019\u02bc\u02bb`´]/g, "'").replace(/\s+/g, " ");
// Vaziyat teglari: bir xil teg = bir xil vaziyat/qoida bo'lishi mumkin (Opus tekshiradi)
const TEGLAR: Array<[string, RegExp]> = [
  ["maxsus mashina (tez yordam, sirena, o't o'chirish)", /tez yordam|sirena|maxsus (signal|mashina)|o't o'chir|yong'in mashina/],
  ["chapga burilish va qarshidan kelayotgan", /chapga buril[^.]*qarshi|qarshi[^.]*chapga buril/],
  ["quvib o'tish", /quvib o't|o'zib ket/],
  ["tepalik / tor yo'l", /tepalik|tor ko'cha|tor yo'l/],
  ["piyoda o'tish joyi", /zebra|piyoda/],
  ["temir yo'l kesishmasi", /temir yo'l|shlagbaum/],
  ["teng yo'llar chorrahasi", /teng yo'l|o'ngdan (kelayotgan|yaqinlash)/],
  ["tartibga soluvchi", /tartibga soluvchi|regulirovsh/],
  ["tirbandlikda chorrahaga chiqish", /tirbandlik/],
  ["bola o'rindig'i / bolalarni tashish", /bola[^ ]* (old|orqa) o'rindiq|bola o'rindig'i|quchoq/],
  ["avariya chirog'i", /avariya chirog'/],
  ["qayrilish / U-burilish", /qayril|u-buril/],
  ["to'xtash va turish belgilari", /to'xtash taqiq|turish taqiq|to'xtab turish|qizil x/],
  ["asosiy yo'l / yo'l bering", /asosiy yo'l|yo'l bering/],
  ["svetofor sariq / miltillash", /sariq (yondi|miltilla|chiroq)/],
];
export function teglar(matn: string): string[] { const m = norm(matn); return TEGLAR.filter(([, r]) => r.test(m)).map(([t]) => t); }

export async function chiqqanMavzular(brendId: number, kun = 120): Promise<Array<{ sana: string; nom: string }>> {
  const r = await q(`select to_char(sana,'YYYY-MM-DD') sana, nom from kontent_reja where brend_id = $1 and holat = 'chiqdi' and sana > current_date - ($2::int * interval '1 day')
                     union select to_char(coalesce((natija->'joylash'->>'sana')::timestamptz, updated_at) at time zone 'Asia/Tashkent','YYYY-MM-DD') sana,
                                  coalesce(natija->>'sarlavha', zanjir->'ssenariy'->>'nom', zanjir->>'mavzu') nom
                     from agent_vazifalar where brend_id = $1 and tur = 'video' and zanjir->>'avto' = 'joylandi' and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false
                       and updated_at > now() - ($2::int * interval '1 day')
                     order by 1`, [brendId, kun]).catch(() => []);
  const seen = new Set<string>(); const out: Array<{ sana: string; nom: string }> = [];
  for (const x of r as any[]) { const k = `${x.sana}|${norm(x.nom).slice(0, 40)}`; if (!x.nom || seen.has(k)) continue; seen.add(k); out.push({ sana: x.sana, nom: String(x.nom).slice(0, 140) }); }
  return out;
}

// Oldingi postlar natijasi (tahlil keshi: sana → eng ko'p ko'rish) va kanal medianasi
async function natijalar(brendId: number): Promise<{ sana: Record<string, number>; mediana: number }> {
  const r = await q(`select data from tahlil_kesh where kalit = $1`, [`loyiha_post_${brendId}`]).catch(() => []);
  const d: any = (r as any[])[0]?.data; const items: any[] = Array.isArray(d) ? d : Array.isArray(d?.items) ? d.items : [];
  const sana: Record<string, number> = {};
  for (const x of items) { const s = String(x?.sana || "").slice(0, 10); const k = Number(x?.korish) || 0; if (s && k > (sana[s] || 0)) sana[s] = k; }
  const v = Object.values(sana).sort((a, b) => a - b); const mediana = v.length ? v[Math.floor(v.length / 2)] : 0;
  return { sana, mediana };
}
const kunFarq = (s: string) => Math.floor((Date.now() - Date.parse(`${s}T12:00:00+05:00`)) / 864e5);

// Ssenariy buyurtmasiga qo'shiladigan blok.
// Egasi 2026-12-17 (aniqlik): takror mavzu MUMKIN, faqat uchala shart bilan — (1) oldingi videodan ≥ 30 kun o'tgan;
// (2) oldingi video yaxshi natija olgan (ko'rishi kanal medianasidan yuqori); (3) oldingi video tahlil qilinib, kamchiliklari tuzatilgan yangi versiya.
export async function takrorBlok(brendId: number, mavzu: string, izoh?: string | null): Promise<string> {
  const l = await chiqqanMavzular(brendId);
  if (!l.length) return "";
  const N = await natijalar(brendId);
  const t = teglar(`${mavzu} ${izoh || ""}`);
  const oxshash = t.length ? l.filter((x) => teglar(x.nom).some((y) => t.includes(y))) : [];
  const baho = (x: { sana: string }) => { const k = N.sana[x.sana]; const kun = kunFarq(x.sana); const yaxshi = k != null && N.mediana > 0 && k > N.mediana;
    return { k, kun, ruxsat: kun >= 30 && yaxshi, matn: `${kun} kun oldin, ${k != null ? `${k} ko'rish` : "natija noma'lum"}${N.mediana ? ` (mediana ${N.mediana})` : ""}` }; };
  const ox = oxshash.map((x) => ({ x, b: baho(x) }));
  return `TAKROR TEKSHIRUVI (egasi 2026-12-17, QAT'IY): quyida shu loyihada OLDIN CHIQQAN mavzular. Bir xil vaziyat VA bir xil qoida (so'zlari boshqacha bo'lsa ham) — TAKROR.
Takror faqat UCHALA shart bajarilsa mumkin: (1) oldingi videodan kamida 30 kun o'tgan; (2) oldingi video yaxshi natija olgan (ko'rishi kanal medianasidan yuqori); (3) yangi versiya oldingi video tahlili asosida kamchiliklari tuzatilgan holda chiqadi — variantda «tuzatildi»: oldingi videoning aniq kamchiliklari va yangi versiyada nima boshqacha. Shartlardan biri bajarilmasa — band mavzusini TASHLA va loyiha qoidasiga mos, quyidagi ro'yxatda yo'q boshqa vaziyat tanla.
${ox.length ? `DIQQAT — band mavzusi (${t.join(", ")}) quyidagilarga o'xshaydi: ${ox.map(({ x, b }) => `${x.sana} «${x.nom}» — ${b.matn} → ${b.ruxsat ? "takror RUXSAT (tahlil bilan, kamchiliklar tuzatilsin)" : "takror MUMKIN EMAS"}`).join("; ")}.\n` : ""}Har variantga "takror_emas": "<eng yaqin eski mavzu va sanasi> — farqi" yoki (ruxsatli takror bo'lsa) "takror": "<eski mavzu, sana, ko'rish> — tuzatildi: <...>" yoz.
Oldin chiqqanlar (sana · nom · ko'rish):
${l.map((x) => `- ${x.sana} · ${x.nom}${N.sana[x.sana] != null ? ` · ${N.sana[x.sana]}` : ""}`).join("\n")}`;
}
