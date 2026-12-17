// Yangi vizualga o'tish (egasi qarori 2026-11-26): eski vizualda yasalgan, hali chiqmagan videolar va eski kalendar.
//  - Ko'rib chiqish (korib): har loyiha — Zernio'da rejalangan (tayyor, chiqmagan) videolar va boshlanmagan bandlar. Tavsiya:
//    har loyihada eng yaqin bitta tayyor video QOLADI, qolganlari bekor qilinib, o'sha mavzu yangi vizualda qayta yasaladi.
//    Boshlanmagan bandlar mavzusi saqlanadi (yangi reja tuzish — har loyihaga 1 Opus ishi; egasi tanlasa).
//  - Tatbiq (tatbiq): egasi bosganda — bu uning ruxsati. Post Zernio'dan olinadi, video Studiya OS'da «bekor», band yangi
//    vizualda qayta yasash uchun qayta qo'yiladi; tanlangan loyihalarda eski bandlar arxivlanib, yangi haftalik reja buyuriladi.
import { q } from "./db";
import { hozirTosh } from "./ritm";

// Tasdiqlangan v4 vizual va «matn vizualni to'smaydi» tuzatishi kuchga kirgan payt (PR #20 birlashtirildi)
export const V4_SANA = "2026-11-26T04:52:00Z";
// Yangi tizim (v5) birinchi marta tatbiq qilingan payt — undan keyin yasalgan video va tuzilgan reja YANGI tizimniki:
// ularga o'tish asbobi hech qachon tegmaydi (2026-12-01: qayta bosilganda yangi #686, #699 o'chib ketgan edi).
export const V5_SANA = "2026-11-30T17:40:00Z";

// v5 o'tish (egasi 2026-11-30): yangi haftalik reja buyrug'i
const V5_IZOH = `YANGI TIZIM (egasi qarori 2026-11-30): eski kalendar, eski reja va chiqmagan eski videolar arxivlandi — loyiha qaytadan boshlanadi.
1) Seriya va nisha: claude/loyihalar-qayta-tuzish-2026-11-30.md (egasining loyihasida) va bilim/ssenariy-v3.md §6 — faqat shu loyihaning 1–2 doimiy seriyasidan (muqovada seriya nomi + №). 2) Mavzular faqat bilim/loyihalar/talab-kartalari.md dan (karta raqamini band izohiga yoz). 3) Har band ssenariysi bilim/ssenariy-v4.md bo'yicha (bitta savol, «lekin/shuning uchun» zanjiri, ovoz rejasi) — band izohida hook savolini yoz. 4) Video — bilim/media-kit/v5/<loyiha> namunasi (kamera v5) va ovoz-rejissyor.py. 5) BIRINCHI video ertaga (haftaning eng yaqin ish kuni) jadvaldagi vaqtda chiqsin — birinchi bandni shu sanaga qo'y va eng kuchli (dalili ko'p) kartani ol. Eski oylik reja yo'nalishiga tayanma.`;

export async function korib() {
  const bugun = hozirTosh().sana;
  const br = await q(`select id, nom, sozlama from brendlar where sozlama->>'rejim' in ('toliq','avtonom') and coalesce((sozlama->>'arxiv')::boolean, false) = false order by tartib, id`);
  const otdi = (await q(`select qiymat from sozlamalar where kalit = 'v5_otish'`).catch(() => []))[0]?.qiymat || null;
  const loyihalar: any[] = [];
  for (const b of br) {
    const tayyor = await q(`select v.id, v.created_at, coalesce(v.natija->>'sarlavha', v.zanjir->'ssenariy'->>'nom') nom, v.natija->'joylash'->>'post_id' post_id,
                                   coalesce(v.natija->'joylash'->>'vaqt', to_char((v.natija->'joylash'->>'sana')::timestamptz at time zone 'Asia/Tashkent', 'YYYY-MM-DD"T"HH24:MI')) vaqt,
                                   v.kontent_id, k.nom band
                            from agent_vazifalar v left join kontent_reja k on k.id::text = v.kontent_id::text
                            where v.brend_id = $1 and v.tur = 'video' and v.natija ? 'joylash' and v.created_at < $2::timestamptz and coalesce((v.natija->'joylash'->>'ochirildi')::boolean, false) = false
                              and coalesce(((v.natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (v.natija->'joylash'->>'sana')::timestamptz) > now() + interval '20 minutes'
                            order by 5`, [b.id, V5_SANA]).catch(() => [] as any[]);
    const bandlar = await q(`select count(*)::int n, min(to_char(sana,'YYYY-MM-DD')) bosh, max(to_char(sana,'YYYY-MM-DD')) oxir from kontent_reja k
                             where k.brend_id = $1 and k.holat = 'goya' and coalesce(k.turi,'video') = 'video' and k.sana >= $2
                               and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text and v.holat not in ('xato','bekor','rad'))`, [b.id, bugun]).catch(() => [] as any[]);
    loyihalar.push({
      id: b.id, nom: b.nom,
      tayyor: tayyor.map((v: any, i: number) => ({ ...v, eski: new Date(v.created_at).getTime() < Date.parse(V4_SANA), tavsiya: "bekor" })),
      bandlar: bandlar[0] || { n: 0 },
    });
  }
  return { otdi, bajarilgan: !!otdi, v5_sana: V5_SANA, v4_sana: V4_SANA, loyihalar, izoh: "YANGI TIZIM (egasi qarori 2026-11-30): ssenariy-v4, kamera v5, ovoz rejissyori, seriyalar (loyihalar qayta tuzildi). Eski tizimda yasalgan, hali chiqmagan videolar Zernio rejasidan olinadi va arxivga o'tadi (mavzulari qayta yasalmaydi). Belgilangan loyihalarda eski kalendar, eski haftalik/oylik reja va eski navbatdagi ishlar arxivlanadi, yangi haftalik reja yangi tizim bo'yicha tuziladi. Joylangan (chiqqan) postlarga tegilmaydi." };
}

export async function tatbiq(b: { videolar?: Array<{ id: number; amal: string }>; yangi_reja?: number[]; majburiy?: boolean }) {
  const bugun = hozirTosh().sana;
  const oldin = (await q(`select qiymat from sozlamalar where kalit = 'v5_otish'`).catch(() => []))[0]?.qiymat || null;
  // Bir marta bajarilgan bo'lsa — qayta reja tuzish faqat egasi aniq «majburiy» desa (aks holda yangi tizim rejasi va ishlari o'chib ketadi)
  if (oldin && !b.majburiy) b = { ...b, yangi_reja: [] };
  const OCH = await import("./ochirish");
  const { jurnal, xabar } = await import("./operator");
  const qator: string[] = [];
  for (const x of (Array.isArray(b.videolar) ? b.videolar : []).filter((v) => v?.amal === "bekor")) {
    const v = (await q(`select v.id, v.brend_id, v.kontent_id, coalesce(v.natija->>'sarlavha', v.zanjir->'ssenariy'->>'nom') nom from agent_vazifalar v where v.id = $1 and v.tur = 'video' and v.created_at < $2::timestamptz`, [Number(x.id), V5_SANA]))[0];
    // yangi tizimda yasalgan video — hech qachon tegilmaydi
    if (!v) continue;
    const r: any = await OCH.videoOchir(Number(v.brend_id), v.id, "Egasi: yangi vizualga o'tish — eski vizualdagi video chiqmaydi, mavzu yangi vizualda qayta yasaladi").catch((e) => ({ ok: false, matn: (e as Error).message }));
    // v5: band arxivga (mavzu qayta yasalmaydi — yangi reja yangi tizim bo'yicha tuziladi)
    if (v.kontent_id) await q(`update kontent_reja set holat = 'bekor', izoh = coalesce(izoh,'') || E'\n[v5 o''tish] eski tizimdagi video arxivlandi', updated_at = now() where id::text = $1`, [String(v.kontent_id)]).catch(() => {});
    await jurnal(Number(v.brend_id), `Yangi tizimga o'tish: #${v.id} «${String(v.nom || "").slice(0, 70)}» — ${r?.matn || "bekor"}; arxivlandi`, v.id);
    qator.push(`#${v.id} «${String(v.nom || "").slice(0, 50)}» — Zernio rejasidan olindi, arxivda`);
  }
  for (const bid of (Array.isArray(b.yangi_reja) ? b.yangi_reja : []).map(Number).filter(Boolean)) {
    // eski kalendar: boshlanmagan bandlar va eski «tayyor/rejalashtirildi» qatorlari (joylanmagan) — arxiv
    const n = await q(`update kontent_reja k set holat = 'bekor', izoh = coalesce(izoh,'') || E'\n[v5 o''tish] eski kalendar arxivlandi', updated_at = now()
                       where k.brend_id = $1 and coalesce(k.turi,'video') = 'video' and (k.holat = 'goya' or (k.holat in ('tayyor','rejalashtirildi','ishlab_chiqarish') and k.created_at < now()))
                         and not exists (select 1 from agent_vazifalar v where v.kontent_id::text = k.id::text and v.holat = 'joylandi' and coalesce((v.natija->'joylash'->>'ochirildi')::boolean, false) = false)
                       returning k.id`, [bid]).catch(() => [] as any[]);
    // eski tizimning navbatdagi/ishlanayotgan ishlari (nazorat, tahlil, ssenariy) — to'xtatiladi
    const t = await q(`update agent_vazifalar set holat = 'bekor', updated_at = now(), zanjir = coalesce(zanjir,'{}'::jsonb) || '{"avto":"v5_otish"}'::jsonb
                       where brend_id = $1 and holat in ('navbatda','ishlanmoqda') and tur <> 'reja' returning id`, [bid]).catch(() => [] as any[]);
    // eski faol haftalik va oylik rejalar yopiladi (yillik maqsad qoladi)
    await q(`update loyiha_reja set holat = 'tugadi', tahlil = coalesce(tahlil,'') || E'\n[v5 o''tish 2026-11-30] eski tizim rejasi yopildi — yangi reja: seriyalar, ssenariy-v4, kamera v5.', updated_at = now()
             where brend_id = $1 and holat = 'faol' and davr in ('hafta','oy')`, [bid]).catch(() => {});
    const R = await import("./reja");
    const s = (await q(`select nom, sozlama from brendlar where id = $1`, [bid]))[0];
    const r: any = await R.rejaBuyurtma({ loyiha: bid, davr: "hafta", bosh: bugun, suhbat: s?.sozlama?.menejer_suhbat || null, manba: "menejer", almashtir: true, izoh: V5_IZOH }).catch((e) => ({ xato: (e as Error).message }));
    await jurnal(bid, `Yangi tizimga o'tish: ${n.length} ta eski band va ${t.length} ta eski ish arxivlandi; yangi haftalik reja ${r?.agent_id ? `#${r.agent_id}` : `xato — ${r?.xato}`}`, r?.agent_id ?? null);
    qator.push(`${s?.nom}: ${n.length} band, ${t.length} ish arxivlandi; yangi reja ${r?.agent_id ? `#${r.agent_id}` : "xato"}`);
  }
  await q(`insert into sozlamalar (kalit, qiymat) values ('v5_otish', $1::jsonb) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify({ sana: new Date().toISOString(), birinchi: oldin?.birinchi || oldin?.sana || new Date().toISOString(), qator })]).catch(() => {});
  if (qator.length) await xabar(`🧭 <b>Yangi tizimga o'tish</b>\n${qator.map((x) => `• ${x}`).join("\n")}`, null).catch(() => {});
  return { ok: true, qator };
}
