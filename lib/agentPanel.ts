// «Avtonom agent» paneli (bosh menyu): har loyiha bo'yicha agent nima qildi, maqsadlari, hozir nima qilyapti,
// keyingi qadamlari, nimani o'zgartirmoqchi (vizual, ovoz, uslub…) va unga nima kerak. Ma'lumot: rejalar, kalendar,
// agent vazifalari, menejer jurnali va loyiha xotirasi (niyat / kerak / saboq).
import { q } from "./db";
import * as X from "./xotira";
import * as R from "./reja";
import * as US from "./uslubKutubxona";
import { hozirToshkent } from "./v2";
import { keyingiOyna, joriyOyna, ritmMatn, oynaTolik } from "./ritm";
import { jadvalLoyihalar } from "./jadval";
import * as N from "./nazorat";
import * as O from "./ochirish";

const kunQosh = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const BOSQICH: Record<string, string> = { reja: "🗓 Reja", ssenariy: "📝 Ssenariy", kadr: "🖼 Kadr namunasi", namuna: "🎨 Namuna: uslub, 2 kadr, ovoz", nazorat_ssenariy: "🔍 Nazorat: ssenariy", nazorat_namuna: "🔍 Nazorat: kadr va ovoz", nazorat_video: "🔍 Nazorat: video va matnlar", nazorat_holat: "🔍 Nazorat: loyiha holati", nazorat_tekshiruv: "🔍 Nazorat: vazifalaringiz", video: "🎬 Video", video_tahlil: "📊 Video tahlili", reja_tahlil: "📊 Reja tahlili", lab: "🧪 Laboratoriya" , nazorat_xato: "🛠 Nazorat: xato tahlili", nazorat_boshqaruv: "🧭 Nazorat: kunlik boshqaruv", nazorat_mijoz: "👤 Nazorat: mijoz fikri" };
const nomi = (buyruq: string) => String(buyruq || "").split("\n")[0].replace(/^Studiya OS chatidan( [A-Z' ]+?)?:\s*/, "").replace(/\s+/g, " ").slice(0, 120);
const bosqichi = (v: any) => (v.bosqich === "reja" && String(v.buyruq || "").startsWith("Studiya OS chatidan TAHLIL") ? "reja_tahlil" : v.bosqich || v.tur);

function rejaQisqa(r: any) {
  if (!r) return null;
  return {
    id: r.id, davr: r.davr, nom: r.nom, bosh: r.bosh, oxir: r.oxir, holati: r.holati ?? null, umumiy_foiz: r.umumiy_foiz ?? null, vaqt_foiz: r.vaqt_foiz ?? null,
    maqsadlar: (r.maqsadlar || []).slice(0, 5).map((m: any) => ({ nom: m.nom, maqsad: m.maqsad, hozir: m.hozir ?? null, foiz: m.foiz ?? null, birlik: m.birlik || "" })),
    // Strategiya matnidan qisqa parcha (yillik reja — kanal maqsadi va auditoriya)
    matn: String(r.matn || "").replace(/\r/g, "").slice(0, 1600),
  };
}

async function loyiha(b: any) {
  const id = b.id as number;
  const s = b.sozlama || {};
  const bugun = hozirToshkent().sana;
  const h = hozirToshkent();
  const [rl, hozir, tugagan, jurnal, kal, xot, usl, joyl, keyPost, kutOch] = await Promise.all([
    R.rejalar(id, true).then((x) => x.items).catch(() => [] as any[]),
    q(`select id, tur, bosqich, holat, buyruq, joriy, reja, updated_at from agent_vazifalar where brend_id = $1 and holat in ('navbatda','ishlanmoqda') and created_at > now() - interval '3 days' order by id`, [id]),
    q(`select id, tur, bosqich, holat, buyruq, natija->>'qisqa' qisqa, natija->'joylash' joylash, natija->>'sarlavha' sarlavha, zanjir->>'avto' avto, updated_at
       from agent_vazifalar where brend_id = $1 and holat in ('bajarildi','joylandi','tasdiq','tasdiqlandi','xato') and updated_at > now() - interval '14 days' order by updated_at desc limit 14`, [id]),
    q(`select to_char(sana,'YYYY-MM-DD') sana, created_at vaqt, amal, matn, agent_id from menejer_jurnal where brend_id = $1 and amal <> 'tekshiruv' order by id desc limit 12`, [id]).catch(() => []),
    q(`select k.id, k.nom, k.holat, to_char(k.sana,'YYYY-MM-DD') sana, to_char(k.vaqt,'HH24:MI') vaqt, k.format, coalesce(k.turi,'video') turi,
         (select json_build_object('bosqich', v.bosqich, 'holat', v.holat, 'vaqt', v.natija->'joylash'->>'vaqt', 'havola', v.natija->'joylash'->'havolalar'->0->>'havola') from agent_vazifalar v where v.kontent_id::text = k.id::text and v.holat <> 'bekor' order by (v.natija ? 'joylash') desc, v.id desc limit 1) oxirgi
       from kontent_reja k where k.brend_id = $1 and k.sana >= $2 and k.holat not in ('bekor') and coalesce(k.turi,'video') = 'video' order by k.sana, k.vaqt nulls last limit 8`, [id, bugun]).catch(() => []),
    q(`select tur, matn, manba, to_char(created_at,'YYYY-MM-DD') sana from loyiha_xotira where brend_id = $1 and tur in ('niyat','kerak','saboq','qoida') order by id desc limit 60`, [id]).catch(() => []),
    US.loyihaUslublari(id).catch(() => ({} as any)),
    q(`select count(*) filter (where (natija->'joylash'->>'sana')::timestamptz > now() - interval '7 days')::int h, count(*) filter (where (natija->'joylash'->>'sana')::timestamptz > now() - interval '30 days')::int o
       from agent_vazifalar where brend_id = $1 and tur = 'video' and holat = 'joylandi'`, [id]).catch(() => [{ h: 0, o: 0 }]),
    // Eng yaqin rejali post (joylash vaqti Toshkent vaqtida "YYYY-MM-DDTHH:MM:SS")
    q(`select min(natija->'joylash'->>'vaqt') vaqt from agent_vazifalar where brend_id = $1 and zanjir->>'avto' = 'joylandi'
         and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false and natija->'joylash'->>'vaqt' > $2`, [id, `${h.sana}T${h.vaqt}:00`]).catch(() => []),
    q(`select count(*)::int n from ochirish_sorov where brend_id = $1 and holat = 'kutilmoqda'`, [id]).catch(() => [{ n: 0 }]),
  ]);
  // Nazoratchi va egasi vazifalari
  const [nzH, nzV, vazL] = await Promise.all([
    q(`select id, tur, baho, qaror, xulosa, tafsilot, yonalish, created_at from nazorat where brend_id = $1 and tur in ('holat','tekshiruv') order by id desc limit 3`, [id]).catch(() => []),
    q(`select n.id, n.tur, n.video_id, n.baho, n.qaror, n.xulosa, n.created_at, v.natija->>'sarlavha' sarlavha, coalesce(v.zanjir->'ssenariy'->>'nom', v.zanjir->>'mavzu') nom,
         v.natija->'uslub_karta'->>'nom' uslub, case when n.tur = 'namuna' then v.natija->'media_urls'->>0 end kadr
       from nazorat n left join agent_vazifalar v on v.id = n.video_id where n.brend_id = $1 and n.tur in ('ssenariy','namuna','video') order by n.id desc limit 8`, [id]).catch(() => []),
    q(`select id, matn, sabab, muddat, holat, bajarildi_at from egasi_vazifa where brend_id = $1 and (holat = 'ochiq' or bajarildi_at > now() - interval '3 days') order by holat = 'ochiq' desc, id`, [id]).catch(() => []),
  ]);
  const faol = (d: string) => rl.find((r: any) => r.holat === "faol" && r.davr === d && r.bosh <= bugun && r.oxir >= bugun) || rl.find((r: any) => r.holat === "faol" && r.davr === d);
  const hafta = faol("hafta");

  // Keyingi qadamlar: kalendar bandlari bosqichi bilan + rejadagi tahlil va qayta rejalash nuqtalari
  const keyingi: Array<{ sana: string; matn: string; holat?: string }> = [];
  for (const k of kal) {
    const o = k.oxirgi || {};
    const holat = k.holat === "chiqdi" ? (o.vaqt && o.vaqt > new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 16) ? `rejalandi ${String(o.vaqt).slice(8, 10)}.${String(o.vaqt).slice(5, 7)} ${String(o.vaqt).slice(11, 16)}` : o.havola ? `chiqdi · ${o.havola}` : "joylandi")
      : o.bosqich === "video" ? (o.holat === "xato" ? "video xato" : ["bajarildi", "tasdiq"].includes(o.holat) ? "video tayyor" : "video yasalmoqda")
      : o.bosqich === "namuna" ? (o.holat === "xato" ? "namuna xato" : ["bajarildi", "tasdiq"].includes(o.holat) ? "namuna nazoratda" : "namuna: uslub, kadr, ovoz")
      : String(o.bosqich || "").startsWith("nazorat") ? (o.holat === "xato" ? "nazorat xato — operator qayta so'raydi" : ["bajarildi", "tasdiq"].includes(o.holat) ? "nazorat tugadi — keyingi qadam 10 daqiqa ichida" : "nazoratchi tekshiryapti")
      : o.bosqich === "ssenariy" ? (o.holat === "xato" ? "ssenariy xato" : ["bajarildi", "tasdiq"].includes(o.holat) ? "ssenariy tayyor" : "ssenariy yozilmoqda")
      : k.sana <= kunQosh(bugun, 2) ? "ssenariy bugun-ertaga" : `ssenariy ${kunQosh(k.sana, -2)} da`;
    keyingi.push({ sana: k.sana, matn: `🎬 ${k.nom}${k.vaqt ? ` · ${k.vaqt}` : ""}${k.format ? ` · ${k.format === "uzun" ? "16:9" : "9:16"}` : ""}`, holat });
  }
  const tahlilsiz = await q(`select id, buyruq, natija->>'sarlavha' s, zanjir->'ssenariy'->>'nom' n, coalesce(((natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (natija->'joylash'->>'sana')::timestamptz) t
                              from agent_vazifalar where brend_id = $1 and tur = 'video' and holat = 'joylandi' and coalesce(zanjir->>'tahlil','') = '' and (natija->'joylash'->>'sana')::timestamptz > now() - interval '21 days' order by id limit 3`, [id]).catch(() => []);
  // Menejer tahlilni har kuni 08:00 da boshlaydi: muddati kelgan bo'lsa — keyingi 08:00
  const keyingi08 = hozirToshkent().vaqt < "08:00" ? bugun : kunQosh(bugun, 1);
  for (const v of tahlilsiz) {
    const t = new Date(new Date(v.t).getTime() + 48 * 3600e3 + 5 * 3600e3).toISOString().slice(0, 10);
    keyingi.push({ sana: t < keyingi08 ? keyingi08 : t, matn: `📊 «${String(v.s || v.n || nomi(v.buyruq) || `#${v.id}`).slice(0, 70)}» natijasini tahlil qilish (08:00)` });
  }
  if (hafta) keyingi.push({ sana: kunQosh(hafta.oxir, 1) < keyingi08 ? keyingi08 : kunQosh(hafta.oxir, 1), matn: "📊 Hafta natijasi tahlili → keyingi haftalik reja" });
  const oy = faol("oy");
  if (oy?.holati === "xavf") keyingi.push({ sana: bugun, matn: `⚠️ Oylik reja orqada (${oy.umumiy_foiz ?? "?"}% / vaqt ${oy.vaqt_foiz}%) — qayta rejalash navbatda` });
  // Ritm: keyingi ish oynasi (to'liq avtonom)
  // Jadval v6: oyna «Boshqaruv → Jadval» sozlamasidan (chastota, vaqt) hisoblanadi
  const JLs = s.rejim === "toliq" ? await jadvalLoyihalar().catch(() => []) : [];
  const ko = s.rejim === "toliq" ? keyingiOyna(b.id, JLs) : null;
  const slot = null;
  if (ko) keyingi.push({ sana: ko.sana, matn: ko.hozir ? `⚙️ Hozir shu loyihaning ish oynasi (${oynaTolik(ko)}) — tahlil, raqobatchilar, ssenariy, video; joylash ${ko.nashr}` : `⚙️ Keyingi ish oynasi ${oynaTolik(ko)} — tahlil, raqobatchilar, ssenariy, video; joylash ${ko.nashr}` });
  keyingi.sort((a, z) => a.sana.localeCompare(z.sana));

  const xt = (t: string, n: number) => xot.filter((x: any) => x.tur === t).slice(0, n).map((x: any) => ({ matn: x.matn, sana: x.sana, manba: x.manba }));
  const kerak = xt("kerak", 5);
  if (!b.zernio) kerak.unshift({ matn: "Zernio akkaunti ulanmagan — videolar yasaladi, lekin joylanmaydi (Tizim holati → Loyihalar)", sana: bugun, manba: "tizim" });
  if (s.rejim === "toliq" && !s.menejer) kerak.unshift({ matn: "Menejer o'chiq — kundalik 08:00 tekshiruvi ishlamaydi", sana: bugun, manba: "tizim" });

  const uslublar: Record<string, string[]> = {};
  for (const [t, l] of Object.entries(usl || {})) if (Array.isArray(l) && l.length) uslublar[t] = (l as any[]).map((u) => u.nom);

  // Bir jumlali holat xulosasi (panel tepasida)
  const ochiq = vazL.filter((v: any) => v.holat === "ochiq").length;
  const oxH = nzH[0];
  const keyVideo = kal.find((k: any) => k.holat !== "chiqdi");
  // «Keyingi video» — kanalga eng yaqin chiqadigan post (rejalangan bo'lsa), bo'lmasa kalendardagi keyingi band
  const kpv = String(keyPost[0]?.vaqt || "");
  const keyMatn = kpv ? `${kpv.slice(8, 10)}.${kpv.slice(5, 7)} ${kpv.slice(11, 16)}` : keyVideo ? `${keyVideo.sana.slice(8, 10)}.${keyVideo.sana.slice(5, 7)}${keyVideo.vaqt ? " " + keyVideo.vaqt : ""}` : "";
  // «Sizdan» — egasi vazifalari, o'chirish ruxsatlari va ochiq ehtiyojlar (faqat vazifalarni sanab «hech narsa kerak emas» deyilmasin)
  const ochN = Number(kutOch[0]?.n || 0), kerakN = kerak.filter((k: any) => k.manba !== "tizim").length;
  const sizdan = [ochiq ? `${ochiq} ta vazifa` : "", ochN ? `${ochN} ta o'chirish ruxsati` : "", kerakN ? `${kerakN} ta ehtiyoj` : ""].filter(Boolean);
  const xulosa = s.rejim !== "toliq" ? (s.rejim === "avtonom" ? "⚡ Yarim avtonom — ssenariyni siz tanlaysiz, joylashni siz tasdiqlaysiz." : "🛂 Qo'lda — agent faqat siz buyurganda ishlaydi.")
    : s.avto_holat === "pauza" ? `⏸ Pauza — nazoratchi kontent yo'nalishini o'zgartirmoqda. Sizdan ${ochiq} ta vazifa kutilmoqda.`
    : s.avto_holat === "toxtat_taklifi" ? "🛑 Nazoratchi loyihani to'xtatishni taklif qilmoqda — qaror bering."
    : `🤖 Ishlayapti${keyMatn ? ` · keyingi video ${keyMatn}` : ""}${oxH?.baho ? ` · nazoratchi bahosi ${oxH.baho}/10` : ""}${sizdan.length ? ` · sizdan: ${sizdan.join(", ")}` : " · sizdan hech narsa kerak emas"}`;

  return {
    id, nom: b.nom, rang: b.rang, rejim: s.rejim || "nazorat", avto_holat: s.avto_holat || (s.rejim === "toliq" ? "ishlayapti" : null), xulosa, pivot: s.pivot || null,
    nazorat: { holat: nzH.map((x: any) => ({ ...x, tafsilot: x.tafsilot || {} })), video: nzV },
    vazifalar: vazL, menejer: !!s.menejer, ulangan: !!b.zernio, toliq_sana: s.toliq_sana || null,
    kun: s.kun || null, vaqt: s.vaqt || null, suhbat: s.menejer_suhbat || null, slot, oyna: ko ? oynaTolik(ko) : null, oynada: Boolean(ko?.hozir), ritm: s.rejim === "toliq" ? ritmMatn(s) : null, jadval: s.jadval !== false,
    statistika: { joylandi_7: joyl[0]?.h ?? 0, joylandi_30: joyl[0]?.o ?? 0 },
    rejalar: { yil: rejaQisqa(faol("yil")), oy: rejaQisqa(oy), hafta: rejaQisqa(hafta) },
    hozir: hozir.map((v: any) => ({ id: v.id, bosqich: BOSQICH[bosqichi(v)] || v.bosqich, holat: v.holat, nom: nomi(v.buyruq), qadam: Array.isArray(v.reja) && v.joriy != null ? v.reja[v.joriy] ?? null : null, sana: v.updated_at })),
    qildi: tugagan.map((v: any) => ({
      id: v.id, bosqich: BOSQICH[bosqichi(v)] || v.bosqich, holat: v.holat, nom: v.sarlavha || nomi(v.buyruq), qisqa: String(v.qisqa || "").slice(0, 300), sana: v.updated_at,
      joylash: v.joylash ? { vaqt: v.joylash.vaqt || null, sana: v.joylash.sana || null, havolalar: Array.isArray(v.joylash.havolalar) ? v.joylash.havolalar : [] } : null, avto: v.avto || null,
    })),
    jurnal,
    keyingi: keyingi.slice(0, 10),
    niyatlar: xt("niyat", 8), kerak, saboqlar: xt("saboq", 6), qoidalar: xt("qoida", 3),
    uslublar,
  };
}

export async function panel() {
  await X.jadval();
  await N.jadval();
  const br = await q(`select id, nom, rang, sozlama, zernio is not null zernio from brendlar
                      where coalesce((sozlama->>'arxiv')::boolean, false) = false and coalesce((sozlama->>'toifasiz')::boolean, false) = false
                      order by case sozlama->>'rejim' when 'toliq' then 0 when 'avtonom' then 1 else 2 end, tartib, id`);
  const [l, ochirish] = await Promise.all([
    Promise.all(br.map((b: any) => loyiha(b).catch((e) => ({ id: b.id, nom: b.nom, xato: (e as Error).message })))),
    // O'chirishga ruxsat so'rovlari (egasi «Sizdan kerak»da Ha / Yo'q bosadi)
    O.royxat({ kun: 3 }).catch(() => ({ kutilmoqda: [], oxirgi: [] })),
  ]);
  const jo = joriyOyna(await jadvalLoyihalar().catch(() => []));
  return { vaqt: new Date().toISOString(), joriy_slot: null, joriy_oyna: jo.oyna, oynalar: jo.oynalar, ritm: "Boshqaruv → Jadval", loyihalar: l, ochirish };
}
