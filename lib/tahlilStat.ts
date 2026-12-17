// Tahlil bo'limi: (1) loyihalar natijalari — tayyor videolar qayerga ketdi (joylandi / navbatda / qolib ketgan / eski versiya / rad / arxiv),
//     nechta video chiqdi (platforma postlari videolarga guruhlanadi), takror va eskirgan raqamlar, har post nima olib keldi, eng yaxshi videolar;
// (2) cheklangan resurslar — stok kalitlari limiti (Pixabay, Unsplash, Openverse), ishlatilgan media, AI, agent, Neon, Zernio.
import { q } from "./db";
import * as zernio from "./zernio";
import * as stok from "./stok";
import { aiStat } from "./ailog";
import * as H from "./tahlilHisob";

let tayyor: Promise<unknown> | null = null;
const jadval = () => (tayyor ??= q(`create table if not exists tahlil_kesh (kalit text primary key, data jsonb not null, vaqt timestamptz not null default now())`).catch((e) => { tayyor = null; throw e; }));
const MEDIA = `(natija ? 'media_url' or natija ? 'toliq_url' or natija ? 'media_urls')`;

export async function natijalar(kunX: number, yangila = false) {
  const kun = Math.min(90, Math.max(7, Number(kunX) || 30));
  const kalit = `natija2_${kun}`;
  await jadval();
  if (!yangila) {
    const k = (await q(`select data, vaqt from tahlil_kesh where kalit = $1 and vaqt > now() - interval '30 minutes'`, [kalit]))[0];
    if (k) return { ...k.data, kesh_vaqt: k.vaqt };
  }
  const bosh = new Date(Date.now() - kun * 864e5).toISOString().slice(0, 10);
  const bl = (await zernio.brendlar()).filter((b) => !b.toifasiz);
  // Video vazifalari: bosqich «video» — yakuniy video; «namuna» — kadr namunasi (2 ta PNG / kadrlar varag'i, video emas);
  // «sinov» — hook sinovi variantlari. Avval uchalasi ham «tayyor video» deb sanalardi, davr esa updated_at bo'yicha edi.
  const BOSQICH = `coalesce(nullif(bosqich, ''), 'video')`;
  const [davrda, jami, bizniki, sinovPost, media] = await Promise.all([
    q(`select id, brend_id, ${BOSQICH} bosqich, holat, zanjir->>'avto' avto, natija->'joylash' joylash, (natija ? 'almashtirildi') almash, created_at,
         natija->>'media_url' media_url, natija->>'toliq_url' toliq_url
       from agent_vazifalar where tur = 'video' and brend_id is not null and ${MEDIA} and created_at >= $1::date`, [bosh]),
    q(`select brend_id, count(*)::int jami_tayyor, count(*) filter (where holat = 'joylandi')::int jami_joylandi
       from agent_vazifalar where tur = 'video' and brend_id is not null and ${MEDIA} and ${BOSQICH} = 'video' group by 1`),
    // Postni videoga bog'lash: joylash.post_id, keyin ulangan akkauntlarga qo'shimcha postlar, media havolasi
    q(`select id, brend_id, coalesce(natija->>'sarlavha', zanjir->'ssenariy'->>'nom', left(buyruq, 90)) nom, natija->'joylash'->>'post_id' post_id,
         natija->'joylash'->'qoshimcha' qosh, natija->>'media_url' media_url, natija->>'toliq_url' toliq_url
       from agent_vazifalar where tur = 'video' and brend_id is not null and ${BOSQICH} = 'video'
         and (natija->'joylash'->>'post_id' is not null or created_at > now() - interval '120 days') and ${MEDIA}`),
    q(`select s.brend_id, s.ota_id, v->>'post_id' post_id from sinovlar s, jsonb_array_elements(coalesce(s.variantlar, '[]'::jsonb)) v where v->>'post_id' is not null`).catch(() => []),
    stok.jadval().then(() => q(`select brend_id, count(*)::int n from stok_log where amal = 'ishlatildi' and vaqt >= $1::date group by 1`, [bosh])).catch(() => []),
  ]);
  const hozir = Date.now();
  const items = await Promise.all(bl.map(async (b) => {
    const mening = (bizniki as any[]).filter((z) => z.brend_id === b.id);
    const postVazifa = new Map<string, any>();
    for (const z of mening) {
      if (z.post_id) postVazifa.set(String(z.post_id), z);
      for (const x of Array.isArray(z.qosh) ? z.qosh : []) if (x?.post_id) postVazifa.set(String(x.post_id), z);
    }
    const sinovlar = new Map<string, number>((sinovPost as any[]).filter((x) => x.brend_id === b.id).map((x) => [String(x.post_id), Number(x.ota_id)]));
    const urlVazifa = new Map<string, any>();
    for (const z of mening) for (const u of [z.media_url, z.toliq_url]) if (u) urlVazifa.set(String(u), z);
    let postlar: any[] = [], xato: string | null = null, obunachi: any = null;
    if (b.ulangan) {
      try {
        const [p, st, pm] = await Promise.all([zernio.davrAnalitika(b.id, bosh), zernio.loyihaStat(b.id, kun).catch(() => null), zernio.postMedia(b.id).catch(() => new Map<string, string[]>())]);
        postlar = p.map((x) => {
          const pid = x.post_id ? String(x.post_id) : null;
          // 1) Studiya joylagan; 2) sinov varianti; 3) chatdan yoki boshqa yo'l bilan joylangan — media havolasi Studiya videosiniki
          let z = (pid && postVazifa.get(pid)) || postVazifa.get(x.id) || null;
          const sinovOta = pid ? sinovlar.get(pid) ?? null : null;
          let manba: "studiya" | "bogland" | "sinov" | "tashqi" = z ? "studiya" : sinovOta ? "sinov" : "tashqi";
          if (!z && !sinovOta && pid) {
            const u = (pm.get(pid) || []).find((u) => urlVazifa.has(u));
            if (u) { z = urlVazifa.get(u); manba = "bogland"; }
          }
          return { ...x, vazifa: z?.nom ?? null, vazifa_id: z?.id ?? sinovOta ?? null, manba, sinov: manba === "sinov", eskirgan: H.eskirganmi(x, hozir) };
        });
        const f: any = st?.obunachi;
        obunachi = f ? { jami: f.current ?? null, osdi: f.gained ?? null } : null;
      } catch (e) { xato = String((e as Error).message).slice(0, 160); }
    }
    // Tayyor videolar: sinflarga bo'linadi (Zernio orqali videoga bog'langan post ham «joylandi»)
    const boglangan = new Set(postlar.filter((p) => p.vazifa_id && p.manba !== "sinov").map((p) => Number(p.vazifa_id)));
    const qator = (davrda as any[]).filter((r) => r.brend_id === b.id);
    const yakuniy = qator.filter((r) => r.bosqich === "video");
    const sinf = H.sinflarSoni(yakuniy.map((r) => H.videoSinf(r, boglangan.has(Number(r.id)), hozir)));
    const jm: any = (jami as any[]).find((x) => x.brend_id === b.id) || {};
    // Chiqishlar: platforma postlari → videolar (bitta video IG + YT = 1)
    const g = H.chiqishlar(postlar.map((p) => ({ ...p, vaqt: p.vaqt || p.sana })));
    const tk = H.takrorlar(g).map((t) => {
      const nom = (x: any[]) => (x.find((p) => p.vazifa) || x[0])?.vazifa || H.birinchiQator((x.find((p) => p.platforma === "youtube") || x[0])?.matn).slice(0, 70);
      const vaqt = (x: any[]) => x.map((p) => p.vaqt || p.sana).sort()[0];
      return { a: nom(g[t.a]), a_vaqt: vaqt(g[t.a]), b: nom(g[t.b]), b_vaqt: vaqt(g[t.b]), platforma: t.platforma, oxshash: Math.round(t.oxshash * 100) };
    });
    const esk = postlar.filter((p) => p.eskirgan);
    const jam = (k: string) => postlar.reduce((a, p) => a + (Number(p[k]) || 0), 0);
    const korish = jam("korish"), faol = jam("layk") + jam("izoh") + jam("ulashish") + jam("saqlash");
    const tartib = [...postlar].sort((a, c) => c.korish - a.korish);
    const chiqish = {
      soni: g.length,
      studiya: g.filter((x) => x.some((p) => p.manba === "studiya" || p.manba === "bogland")).length,
      sinov: g.filter((x) => x.some((p) => p.manba === "sinov")).length,
      tashqi: g.filter((x) => x.every((p) => p.manba === "tashqi")).length,
    };
    return {
      id: b.id, nom: b.nom, rang: b.rang, ulangan: b.ulangan, xato,
      videolar: {
        tayyor: yakuniy.length, ...sinf,
        namuna: qator.filter((r) => r.bosqich === "namuna").length, sinov: qator.filter((r) => r.bosqich === "sinov").length,
        jami_tayyor: jm.jami_tayyor || 0, jami_joylandi: jm.jami_joylandi || 0,
      },
      chiqish, takror: tk,
      eskirgan: esk.length ? { soni: esk.length, eng_eski: esk.map((p) => p.yangilandi).filter(Boolean).sort()[0] ?? null } : null,
      postlar: postlar.length, korish, layk: jam("layk"), izoh: jam("izoh"), ulashish: jam("ulashish"), saqlash: jam("saqlash"),
      ortacha: postlar.length ? Math.round(korish / postlar.length) : 0, ortacha_video: g.length ? Math.round(korish / g.length) : 0,
      faollik: korish ? Math.round((faol / korish) * 1000) / 10 : null,
      obunachi, media: (media as any[]).find((m) => m.brend_id === b.id)?.n || 0,
      top: tartib.slice(0, 5),
    };
  }));
  const hamma = items.flatMap((i) => i.top.map((p: any) => ({ ...p, brend_id: i.id, brend: i.nom, rang: i.rang })));
  const s = (k: string) => items.reduce((a, i: any) => a + (Number(k.split(".").reduce((o: any, x) => o?.[x], i)) || 0), 0);
  const data = {
    davr: { bosh, kun },
    jami: {
      tayyor: s("videolar.tayyor"), joylandi: s("videolar.joylandi"), navbatda: s("videolar.navbatda"), qoldi: s("videolar.qoldi"),
      eski: s("videolar.eski"), rad: s("videolar.rad"), arxiv: s("videolar.arxiv"), namuna: s("videolar.namuna"), sinov: s("videolar.sinov"),
      chiqqan: s("chiqish.soni"), studiya: s("chiqish.studiya"), tashqi: s("chiqish.tashqi"),
      takror: items.reduce((a, i) => a + i.takror.length, 0), eskirgan: s("eskirgan.soni"),
      postlar: s("postlar"), korish: s("korish"), layk: s("layk"), saqlash: s("saqlash"), ulashish: s("ulashish"), izoh: s("izoh"), obunachi: s("obunachi.osdi"), media: s("media"),
    },
    items, top: hamma.sort((a, c) => c.korish - a.korish).slice(0, 15),
  };
  await q(`insert into tahlil_kesh (kalit, data, vaqt) values ($1, $2::jsonb, now()) on conflict (kalit) do update set data = excluded.data, vaqt = now()`, [kalit, JSON.stringify(data)]).catch(() => {});
  return { ...data, kesh_vaqt: new Date().toISOString() };
}

// Bepul tarif limitlari (manba va sana bilan — o'zgarsa shu yerda yangilanadi)
const LIMIT = {
  pixabay: { nom: "Pixabay", nima: "foto + video", limit: "100 so'rov / 60 s har kalit", oyna: 60, max: 100, izoh: "Javoblar 24 soat keshlanadi (Pixabay qoidasi) — takror so'rov limitni yemaydi", manba: "pixabay.com/api/docs" },
  unsplash: { nom: "Unsplash", nima: "foto", limit: "50 so'rov / soat har kalit (demo)", oyna: 3600, max: 50, izoh: "Production tasdig'idan keyin 5 000/soat; rasm fayllari limitga kirmaydi", manba: "unsplash.com/documentation" },
  openverse: { nom: "Openverse", nima: "foto + audio (CC)", limit: "kalitsiz — IP bo'yicha cheklov", oyna: 0, max: 0, izoh: "Ro'yxatdan o'tsa limit oshadi", manba: "api.openverse.org" },
} as const;

export async function resurslar() {
  await stok.jadval();
  const kunBosh = `date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'`;
  const [bugun, soat, minut, kalitlar, ishlat, ishlatLoy, oxirgi, agent, db, joylash, kunlik, ai, bl] = await Promise.all([
    q(`select manba, count(*) filter (where amal in ('qidiruv','yuklash'))::int sorov, count(*) filter (where amal = 'kesh')::int kesh,
         count(*) filter (where holat = 429)::int lim, count(*) filter (where amal = 'ishlatildi')::int ishlatildi from stok_log where vaqt >= ${kunBosh} group by 1`),
    q(`select manba, kalit, count(*)::int n from stok_log where amal in ('qidiruv','yuklash') and kalit is not null and vaqt > now() - interval '1 hour' group by 1, 2`),
    q(`select manba, kalit, count(*)::int n from stok_log where amal in ('qidiruv','yuklash') and kalit is not null and vaqt > now() - interval '60 seconds' group by 1, 2`),
    q(`select distinct on (manba, kalit) manba, kalit, holat, qolgan, limit_, vaqt from stok_log where kalit is not null order by manba, kalit, vaqt desc`),
    q(`select manba, count(*)::int n from stok_log where amal = 'ishlatildi' and vaqt > now() - interval '30 days' group by 1 order by 2 desc`),
    q(`select brend_id, count(*)::int n from stok_log where amal = 'ishlatildi' and vaqt > now() - interval '30 days' group by 1 order by 2 desc`),
    q(`select manba, tur, media_id, sahifa, muallif, litsenziya, korinish, brend_id, vaqt from stok_log where amal = 'ishlatildi' order by vaqt desc limit 12`),
    q(`select count(*) filter (where created_at >= date_trunc('week', now()))::int hafta, count(*) filter (where created_at >= date_trunc('month', now()))::int oy,
         count(*) filter (where tur = 'video' and created_at >= date_trunc('month', now()))::int video_oy, count(*) filter (where holat in ('navbatda','ishlanmoqda','olindi'))::int faol from agent_vazifalar`).catch(() => [{}]),
    q(`select pg_database_size(current_database())::bigint b`),
    q(`select brend_id, count(*)::int n from agent_vazifalar where holat = 'joylandi' and updated_at >= date_trunc('month', now()) group by 1`).catch(() => []),
    q(`select to_char(date_trunc('day', vaqt at time zone 'Asia/Tashkent'), 'MM-DD') kun, count(*) filter (where amal in ('qidiruv','yuklash'))::int sorov, count(*) filter (where amal = 'ishlatildi')::int ishlatildi
       from stok_log where vaqt > now() - interval '14 days' group by 1 order by 1`),
    aiStat().catch(() => null),
    zernio.brendlar().catch(() => []),
  ]);
  const kalitSoni: Record<string, number> = { pixabay: stok.pixabayKalitlar().length, unsplash: stok.unsplashKalitlar().length, openverse: 0 };
  const manbalar = (Object.keys(LIMIT) as Array<keyof typeof LIMIT>).map((id) => {
    const L = LIMIT[id], b: any = bugun.find((x: any) => x.manba === id) || {};
    const kl = Array.from({ length: kalitSoni[id] }, (_, i) => i + 1).map((n) => {
      const o: any = kalitlar.find((x: any) => x.manba === id && x.kalit === n) || {};
      const ish = L.oyna === 60 ? (minut.find((x: any) => x.manba === id && x.kalit === n) as any)?.n || 0 : (soat.find((x: any) => x.manba === id && x.kalit === n) as any)?.n || 0;
      // Qoldiq: oxirgi javob sarlavhasi (yangi bo'lsa), aks holda limit − shu oynadagi so'rovlar
      const yangi = o.vaqt && Date.now() - new Date(o.vaqt).getTime() < L.oyna * 1000;
      const qolgan = yangi && o.qolgan != null ? o.qolgan : Math.max(0, L.max - ish);
      return { kalit: n, holat: o.holat ?? null, qolgan, max: o.limit_ || L.max, oyna_sorov: ish, oxirgi: o.vaqt ?? null };
    });
    return { id, ...L, kalit_soni: kalitSoni[id], bugun: { sorov: b.sorov || 0, kesh: b.kesh || 0, lim: b.lim || 0, ishlatildi: b.ishlatildi || 0 }, kalitlar: kl,
      jami_qolgan: kl.reduce((a, k) => a + k.qolgan, 0), jami_max: kl.reduce((a, k) => a + k.max, 0) };
  });
  const nom = (id: number | null) => (bl as any[]).find((b) => b.id === id)?.nom ?? "Loyihasiz";
  const aiB = (ai?.bugun || []) as any[];
  const mb = Math.round(Number(db[0]?.b || 0) / 1048576 * 10) / 10;
  return {
    vaqt: new Date().toISOString(),
    manbalar,
    kunlik,
    ishlatildi: { manba: ishlat, loyiha: (ishlatLoy as any[]).map((x) => ({ ...x, nom: nom(x.brend_id) })) },
    oxirgi: (oxirgi as any[]).map((x) => ({ ...x, loyiha: x.brend_id ? nom(x.brend_id) : null })),
    ai: { sorov: aiB.reduce((a, r) => a + r.jami, 0), lim: aiB.reduce((a, r) => a + r.lim, 0), kalitlar: new Set(aiB.map((r) => r.kalit)).size, oxirgi429: ai?.oxirgi429?.length || 0 },
    agent: agent[0] || {},
    neon: { mb, limitMb: 1024, foiz: Math.round((mb / 1024) * 1000) / 10 },
    zernio: { limit: "har loyiha: 2 ta akkaunt bepul, postlar cheksiz, API 60 so'rov/daqiqa", loyihalar: (bl as any[]).map((b) => ({ id: b.id, nom: b.nom, rang: b.rang, ulangan: b.ulangan, joylandi_oy: (joylash as any[]).find((x) => x.brend_id === b.id)?.n || 0 })) },
  };
}
