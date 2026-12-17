// Uslublar kutubxonasi va laboratoriya (Sinov maydoni): 5 tur — ovoz, vizual, matn, ssenariy, montaj.
// Har uslub: nom, tavsif, parametrlar, namunalar (audio/video/rasm/matn) va egasining izohi/bahosi.
// Yoqqan uslub loyihaga biriktiriladi (har turdan 1–2 ta, montaj texnikalari — 6 tagacha) — agent buyruqlariga «LOYIHA USLUBLARI» bo'lib kiradi.
import { q } from "./db";
import { claudeChaqir, kutishMatni } from "./chaqir";
import * as zernio from "./zernio";

export type UslubTur = "ovoz" | "vizual" | "matn" | "ssenariy" | "montaj";
export const TURLAR: UslubTur[] = ["ovoz", "vizual", "matn", "ssenariy", "montaj"];
const turOk = (t: unknown): UslubTur | null => (TURLAR.includes(String(t) as UslubTur) ? (String(t) as UslubTur) : null);
export const MAX_LOYIHADA = 2;
// Montaj texnikalari (kamera, o'tish, effekt) — to'plam: agent mavzuga mosini tanlaydi, shuning uchun limit kattaroq
export const MAX_TUR: Record<UslubTur, number> = { ovoz: 2, vizual: 2, matn: 2, ssenariy: 2, montaj: 6 };

let tayyor: Promise<unknown> | null = null;
export const jadval = () => (tayyor ??= (async () => {
  await q(`create table if not exists uslub_kutubxona (id serial primary key, tur text not null, nom text not null, tavsif text, parametr jsonb not null default '{}'::jsonb,
    namunalar jsonb not null default '[]'::jsonb, holat text not null default 'sinov', izoh text, baho int, manba text, agent_id int,
    created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
  await q(`create table if not exists uslub_fayl (id uuid primary key default gen_random_uuid(), mime text not null, data bytea not null, created_at timestamptz not null default now())`);
  await q(`alter table brendlar add column if not exists sozlama jsonb`);
  await urug();
  await standartOvoz();
  await montajUrug();
})().catch((e) => { tayyor = null; throw e; }));

// Boshlang'ich uslublar: egasi tasdiqlagan «Tabiiy B» ovoz/miks + 3 yangi vizual taklif (egasi tasdig'ini kutadi)
async function urug() {
  const bor = (await q(`select count(*)::int n from uslub_kutubxona`))[0]?.n ?? 0;
  if (bor) return;
  const U = (tur: string, nom: string, tavsif: string, parametr: any, holat: string, namunalar: any[] = []) =>
    q(`insert into uslub_kutubxona (tur, nom, tavsif, parametr, holat, namunalar, manba) values ($1,$2,$3,$4::jsonb,$5,$6::jsonb,'urug')`, [tur, nom, tavsif, JSON.stringify(parametr), holat, JSON.stringify(namunalar)]);
  await U("ovoz", "Tabiiy hikoyachi (B)", "Navoiy TTS; har gapga mos hissiyot, tezlik 0.97–1.03, pauzalar 0.2–0.65 s turlicha; ovozga ishlov (EQ, de-esser, kompressor 2.5:1, xona akustikasi); musiqa −23 dB yumshoq ducking, atmosfera −27 dB, 2–4 ta haqiqiy SFX, −14 LUFS. Egasi tasdiqlagan (2026-11-22) — barcha loyihalarda standart.",
    { dvigatel: "navoiy", miks: "media-kit/ovoz-miks.py", hissiyot: "gapga mos", tezlik: "0.97–1.03", pauza: "0.2–0.65 s" }, "tayyor",
    [{ id: "b1", tur: "audio", url: "/uslub/namuna/ovoz-b-tabiiy.m4a", dvigatel: "Navoiy TTS + tabiiy miks", izoh_agent: "B — tasdiqlangan namuna" }, { id: "a1", tur: "audio", url: "/uslub/namuna/ovoz-a-hozirgi.m4a", dvigatel: "Navoiy TTS + eski miks", izoh_agent: "A — taqqoslash uchun (eski usul)" }]);
  await U("vizual", "ASCII matn-grafika", "Butun kadr belgilar to'ridan: tasvir yorug'lik zichligi belgilarga aylanadi, sarlavhalar mayda belgilardan yig'iladi va «dekodlanadi»; terminal subtitr yozilib boradi. Qora fon, sutrang belgilar, bitta aksent (amber), JetBrains Mono.",
    { kod: "bilim/media-kit/uslublar/ascii/video.html", shrift: "JetBrains Mono", ranglar: ["#0b0b0a", "#d8d4c8", "#ffb000", "#ff4d3d"], sfx: "klaviatura (sahna boshida)" }, "taklif",
    [{ id: "v1", tur: "video", url: "/uslub/namuna/vizual-ascii.mp4", poster: "/uslub/namuna/vizual-ascii.jpg", dvigatel: "HTML canvas → Playwright", izoh_agent: "10 s taklif namunasi (2026-11-22)" }]);
  await U("vizual", "Suyuq shader", "Kod bilan chiziladigan generativ suyuq rang oqimi (WebGL fbm domain-warp); katta so'zlar (Unbounded 900) shu oqim bilan to'ldiriladi, yumshoq yorug'lik; har sahnaga o'z palitrasi. Fotosiz, multfilmsiz, Blendersiz.",
    { kod: "bilim/media-kit/uslublar/shader/video.html", shrift: "Unbounded 900 + Space Grotesk", palitralar: "sahnaga mos (apelsin/feruza/qizil/binafsha)", sfx: "yengil whoosh (o'tishlarda)" }, "taklif",
    [{ id: "v2", tur: "video", url: "/uslub/namuna/vizual-shader.mp4", poster: "/uslub/namuna/vizual-shader.jpg", dvigatel: "WebGL → Playwright", izoh_agent: "10 s taklif namunasi (2026-11-22)" }]);
  await U("vizual", "Zarra-matn", "Minglab nur zarralari so'z va belgilarga yig'iladi, keyingi sahnaga oqib o'tadi (data-art); qorong'i fon, bloom, iz chiziqlari; so'zlar rangi ma'noga qarab.",
    { kod: "bilim/media-kit/uslublar/zarra/video.html", zarralar: 6500, shrift: "Unbounded 700 + Space Grotesk", sfx: "nozik «sparkle» (yig'ilishda)" }, "taklif",
    [{ id: "v3", tur: "video", url: "/uslub/namuna/vizual-zarra.mp4", poster: "/uslub/namuna/vizual-zarra.jpg", dvigatel: "HTML canvas → Playwright", izoh_agent: "10 s taklif namunasi (2026-11-22)" }]);
  // Matn va ssenariy: hozir ishlatilayotgan usullar — boshlang'ich nuqta
  await U("matn", "Qisqa urg'uli subtitr", "Ekrandagi matn: 2–4 so'zli bo'laklar, kalit so'z aksent rangda, raqamlar katta; jumla emas — urg'u. Sarlavha 1 qator, ≤5 so'z.",
    { bolak: "2–4 so'z", aksent: "kalit so'z", sarlavha: "≤5 so'z" }, "tayyor");
  await U("matn", "Savol-javob post matni", "Post/izoh: 1-qator savol yoki paradoks, 2–3 qisqa abzats, oxirida bitta aniq savol (izohga chaqiriq). Emoji ≤2, xeshteg ≤3.",
    { boshi: "savol/paradoks", oxiri: "aniq savol", emoji: "≤2", xeshteg: "≤3" }, "sinov");
  await U("ssenariy", "Hook → 3 zarba → burilish", "Short (35–45 s): birinchi gap — fakt/savol, kirishsiz; 8-soniyagacha ikkinchi ajablanish; 2–3 kuchayib boruvchi zarba; burilish; yakunda xulosa yoki savol.",
    { davomiylik: "35–45 s", hook: "≤3 s", zarbalar: "2–3", yakun: "savol yoki xulosa" }, "tayyor");
  await U("ssenariy", "Hikoya-sahna (kino uslubi)", "Bitta qahramon, bitta vaziyat: sahna → muammo → noto'g'ri qaror → oqibat → to'g'ri yo'l. Dialog 1–2 qator, hikoyachi yo'naltiradi.",
    { tuzilma: "sahna→muammo→xato→oqibat→yechim", dialog: "1–2 qator" }, "sinov");
}

// Egasi «Tabiiy B»ni hamma loyihaga qo'ydi (2026-11-22): ovoz uslubi tanlanmagan loyihalarga bir marta biriktiriladi
async function standartOvoz() {
  await q(`create table if not exists agent_sozlama (kalit text primary key, qiymat jsonb)`);
  if ((await q(`select 1 from agent_sozlama where kalit = 'uslub_b_standart'`)).length) return;
  const u = (await q(`select id from uslub_kutubxona where tur = 'ovoz' and nom = 'Tabiiy hikoyachi (B)' and holat <> 'arxiv' order by id limit 1`))[0];
  if (u) await q(`update brendlar set sozlama = coalesce(sozlama, '{}'::jsonb) || jsonb_build_object('uslub_tanlov', coalesce(sozlama->'uslub_tanlov', '{}'::jsonb) || jsonb_build_object('ovoz', jsonb_build_array($1::int)))
    where not coalesce((sozlama->>'toifasiz')::boolean, false) and coalesce(jsonb_array_length(sozlama->'uslub_tanlov'->'ovoz'), 0) = 0`, [u.id]);
  await q(`insert into agent_sozlama (kalit, qiymat) values ('uslub_b_standart', '{"t":1}'::jsonb) on conflict (kalit) do nothing`);
}

// Egasi tasdiqlagan 16 ta montaj/matn/vizual texnika (2026-11-23) — kutubxonaga bir marta qo'shiladi va o'z loyihalariga biriktiriladi.
// Loyiha id: 7 Avtomobil, 1 Multik, 8 Ingliz tili, 9 Qurilish Global, 5 Kino, 6 Qurilish (O'zbek). Retseptlar: bilim/media-kit/montaj/
const MONTAJ_16: Array<[string, UslubTur, string, string, Record<string, unknown>, number[]]> = [
  ["01", "montaj", "Speed ramp + whip pan", "Harakat sekinlashib (optik oqim, 4–6×) keyin keskin tezlashadi; sahnalar yo'nalishli harakat xiraligi bilan «qamchi» kabi almashadi, kesim musiqa zarbasiga tushadi. Mashina, sport, dinamik reveal uchun.",
    { kod: "bilim/media-kit/montaj/01-speed-ramp-whip-pan.py", texnika: "DIS optik oqim + yo'nalishli motion blur", davomiylik: "8–10 s blok", footage: "Pixabay 377567, 337432, 190482", sfx: "whoosh, driveby", qachon: "tezlik, kuch, reveal" }, [7]],
  ["02", "montaj", "Crash zoom + freeze-frame", "Nishonga 0.17 s ichida keskin zoom va radial blur, keyin o'tkir muzlagan kadr (oq-qora + grain), qahramon ismi zarb bilan, tavsif yozuv mashinkasidek. Qahramon/ishtirokchini tanishtirish uchun.",
    { kod: "bilim/media-kit/montaj/02-crash-zoom-freeze-frame.py", texnika: "zoom_nokta + zoom_blur, freeze + teg", footage: "4K ko'cha/odam (Pixabay 199623, 130410, 136740)", sfx: "boom, kamera shaqir, yozuv mashinkasi", qachon: "personaj tanishtiruvi" }, [5]],
  ["03", "montaj", "Dolly zoom (Vertigo)", "Odam o'lchami o'zgarmaydi, fon esa cho'ziladi yoki yaqinlashadi (AI niqob + inpaint). Anglash, qo'rquv, burilish lahzasi uchun.",
    { kod: "bilim/media-kit/montaj/03-dolly-zoom-vertigo.py", texnika: "rembg u2net_human_seg + inpaint + qatlamli masshtab", footage: "markazda odam, chuqur fon (Pixabay 202753)", sfx: "drone, atmosfera", qachon: "hikoyadagi burilish" }, [5]],
  ["04", "montaj", "Parallaks 2.5D (suratdan video)", "Bitta o'tkir kadr osmon, uzoq va yaqin qatlamlarga bo'linadi; har qatlam boshqa tezlikda siljiydi, qush va chang qo'shiladi. Arxiv surat, me'morchilik, hujjatli hikoya uchun.",
    { kod: "bilim/media-kit/montaj/04-parallaks-2-5d.py", texnika: "osmon niqobi + 3 qatlam masshtab", footage: "4K kadr (Pixabay 80965)", sfx: "yengil musiqa", qachon: "tarix, joy tanishtiruvi" }, [5]],
  ["05", "matn", "Masked text + zoom-through", "Footage katta harflar ichida ko'rinadi; kamera harfning eng qalin joyiga 55× gacha kirib, keyingi sahnaga (so'z kartasi) o'tadi. Kunlik so'z, sarlavha ochilishi uchun.",
    { kod: "bilim/media-kit/montaj/05-masked-text-zoom-through.py", shrift: "Anton + Playfair italic + Instrument Serif", footage: "Pixabay 19742, 19248", sfx: "whoosh, riser", qachon: "so'z/mavzu ochilishi" }, [8]],
  ["06", "montaj", "Match cut (shakl mosligi)", "Ketma-ket kadrlardagi o'xshash shakllar (g'ildirak → siferblat → oy → soat) bir joy va o'lchamda turadi; video loop bo'lib qaytadi. Vaqt, o'tish, taqqoslash g'oyalari uchun.",
    { kod: "bilim/media-kit/montaj/06-match-cut.py", texnika: "shakl markazi va o'lchami bo'yicha tekislash, loop", footage: "Pixabay 136740, 19742", sfx: "tik-tak, qo'ng'iroq", qachon: "vaqt/o'zgarish mavzusi" }, [5, 8]],
  ["07", "vizual", "Retro film / Super 8", "3-2-1 lider, 18 kadr/s, gate weave, halatsiya, chang va tirnalish, film burn, light leak va proyektor ovozi. Xotira, tarix, nostalgiya kayfiyati uchun.",
    { kod: "bilim/media-kit/montaj/07-retro-film-super8.py", texnika: "grade + grain + weave + film burn", footage: "Pixabay 80965, 125247, 1568", sfx: "proyektor", qachon: "o'tmish, xotira, eski kadrlar" }, [5, 1]],
  ["08", "vizual", "Glitch + negative matn", "RGB siljish, bo'lak siljishi, blok-datamosh; katta matn difference rejimida (ostidagi rang teskari). Glitch faqat zarbada 2–4 kadr. Texnologiya, kelajak shaharlari, keskin faktlar uchun.",
    { kod: "bilim/media-kit/montaj/08-glitch-negative-matn.py", texnika: "rgb_split + datamosh + difference", footage: "Pixabay 364320, 335582, 28860", sfx: "glitch", qachon: "texnologiya, keskin fakt" }, [9]],
  ["09", "vizual", "Kollaj / cutout stop-motion", "Qog'oz fon, ransom harflar, stiker kesmalar, washi tasma, label-lenta, marker chizig'i va yirtilish o'tishi; 12 kadr/s. Smeta, reja, maslahat, ro'yxatlar uchun qo'lbola ko'rinish.",
    { kod: "bilim/media-kit/montaj/09-kollaj-cutout.py", texnika: "rembg kesmalar + qog'oz teksturasi, 12 fps", footage: "Pixabay video 15356 + fotolar 1015125, 1636347, 4516177, 1474454", sfx: "qog'oz yirtilishi", qachon: "maslahat, hisob-kitob, ro'yxat" }, [6]],
  ["10", "matn", "Text behind subject", "Katta so'z fon bilan odam orasida turadi: odam matn oldidan o'tadi. Toza fon plastinasi bilan farq + AI niqob — niqob xato qilsa ham matn oldinga chiqmaydi (egasi topgan xato tuzatildi).",
    { kod: "bilim/media-kit/montaj/10-text-behind-subject.py", shrift: "Anton", texnika: "median plastina + phaseCorrelate + Lab farq + rembg", footage: "Pixabay 27539", sfx: "boom", qachon: "motivatsiya, sarlavha, qahramon" }, [7]],
  ["11", "matn", "So'zma-so'z (karaoke) subtitr", "Ovoz bilan sinxron: faol so'z sariq rangda yonadi va biroz sakraydi, 1–2 qator, eni ≤930 px, ekranning 20–70% balandligida. Ovoz — «Tabiiy B». Har gapga b-roll.",
    { kod: "bilim/media-kit/montaj/11-sozma-soz-subtitr.py", shrift: "Inter ExtraBold", rang: "oq + qora kontur, faol so'z sariq", footage: "Pixabay 232169, 133698, 336253, 12769", qachon: "har qanday hikoyachi videosi" }, [7]],
  ["12", "matn", "Kinetik tipografiya", "Matn — asosiy vizual: zoom-zarba, sakrovchi harflar, takroriy kontur matn, hisoblagich, niqobli ochilish; har zarbada yangi harakat va rang. Ovozsiz ko'rilganda ham tushunarli.",
    { kod: "bilim/media-kit/montaj/12-kinetik-tipografiya.py", shrift: "Anton", texnika: "faqat tipografiya, zarbaga bog'langan", sfx: "boom, whoosh, tik", qachon: "raqam, qoida, seriya e'loni" }, [8]],
  ["13", "montaj", "Kino opener", "Kino barlari, sarlavha chaqmoq yorug'ida ko'rinadi, harflar oralig'i animatsiyasi, day-for-night grade, kreditlar. Seriya boshi, katta hikoya, treyler kayfiyati uchun.",
    { kod: "bilim/media-kit/montaj/13-kino-opener.py", texnika: "chaqmoq kadrida sarlavha + tracking", footage: "Pixabay 370046 (chaqmoq), 80965", sfx: "momaqaldiroq, drone", qachon: "seriya/epizod boshi" }, [5]],
  ["14", "montaj", "Split-screen + oldin/keyin", "Ikki panel yonma-yon, keyin tutqichli slayder oldin → keyin holatni ochadi; oxiri izohga savol. Ta'mir, qurilish, natijani ko'rsatish uchun.",
    { kod: "bilim/media-kit/montaj/14-split-screen-oldin-keyin.py", texnika: "ikki panel + slayder niqobi", footage: "Pixabay 141636, 15356", sfx: "whoosh, tik", qachon: "oldin/keyin, taqqoslash" }, [6, 9]],
  ["15", "montaj", "Border break / 3D pop-out", "Kadr yumaloq kartochkaga aylanadi, obyekt (mashina) niqob bilan kartochka chegarasidan tashqariga chiqadi — Pinterest'dagi 3D effekt. Mahsulot, mashina, asosiy obyektni ajratish uchun.",
    { kod: "bilim/media-kit/montaj/15-border-break-popout.py", texnika: "rounded_mask + obyekt niqobi kartochka ustida", footage: "Pixabay 377567", sfx: "driveby", qachon: "obyekt reveal, muqova" }, [7]],
  ["16", "vizual", "Komiks / halftone", "Footage komiksga aylanadi: posterizatsiya, siyoh chiziq, halftone va Ben-Day nuqtalar, panellar, nutq pufagi va tovush yozuvi (URRRM!). Hikoya, hazil, bolalar va kino sharhlari uchun.",
    { kod: "bilim/media-kit/montaj/16-komiks-halftone.py", texnika: "bilateral + posterize + halftone + panellar", footage: "Pixabay 199623, 130410, 136740", sfx: "driveby, boom", qachon: "hikoya, hazil" }, [5, 1]],
];
async function montajUrug() {
  if ((await q(`select 1 from agent_sozlama where kalit = 'uslub_montaj_2026_11'`)).length) return;
  const b = (await q(`select id, coalesce(sozlama->'uslub_tanlov', '{}'::jsonb) t from brendlar`)) as any[];
  const tanlov = new Map<number, any>(b.map((x) => [Number(x.id), x.t || {}]));
  for (const [n, tur, nom, tavsif, parametr, loyihalar] of MONTAJ_16) {
    let id = (await q(`select id from uslub_kutubxona where manba = 'montaj-2026-11' and nom = $1 limit 1`, [nom]))[0]?.id;
    if (!id) {
      const nm = [{ id: `m${n}`, tur: "video", url: `/uslub/namuna/m${n}.mp4`, poster: `/uslub/namuna/m${n}.jpg`, dvigatel: "Python kit.py (OpenCV, rembg) → ffmpeg", izoh_agent: "Egasi tasdiqlagan namuna (2026-11-23), 480×854 kichik nusxa", izoh: null, baho: null, sana: "2026-11-23T00:00:00.000Z" }];
      id = (await q(`insert into uslub_kutubxona (tur, nom, tavsif, parametr, holat, namunalar, manba, izoh) values ($1,$2,$3,$4::jsonb,'tayyor',$5::jsonb,'montaj-2026-11','Egasi tasdiqladi (2026-11-23)') returning id`,
        [tur, nom, tavsif, JSON.stringify(parametr), JSON.stringify(nm)]))[0].id;
    }
    for (const l of loyihalar) {
      const t = tanlov.get(l); if (!t) continue;
      const ar: number[] = (Array.isArray(t[tur]) ? t[tur] : []).map(Number);
      if (!ar.includes(id) && ar.length < MAX_TUR[tur]) t[tur] = [...ar, id];
    }
  }
  for (const [id, t] of tanlov) await q(`update brendlar set sozlama = coalesce(sozlama, '{}'::jsonb) || jsonb_build_object('uslub_tanlov', $2::jsonb) where id = $1`, [id, JSON.stringify(t)]);
  await q(`insert into agent_sozlama (kalit, qiymat) values ('uslub_montaj_2026_11', '{"t":1}'::jsonb) on conflict (kalit) do nothing`);
}

export async function royxat(tur?: string) {
  await jadval();
  const t = turOk(tur);
  return { items: await q(`select * from uslub_kutubxona where holat <> 'arxiv' and ($1::text is null or tur = $1) order by (holat = 'tayyor') desc, updated_at desc limit 200`, [t]) };
}

export async function saqla(id: number | null, x: any) {
  await jadval();
  if (id) {
    const r = await q(`update uslub_kutubxona set nom = coalesce($2, nom), tavsif = coalesce($3, tavsif), parametr = coalesce($4::jsonb, parametr), holat = coalesce($5, holat),
      izoh = coalesce($6, izoh), baho = coalesce($7, baho), updated_at = now() where id = $1 returning *`,
      [id, x.nom ?? null, x.tavsif ?? null, x.parametr ? JSON.stringify(x.parametr) : null, ["taklif", "sinov", "tayyor", "arxiv"].includes(x.holat) ? x.holat : null, x.izoh ?? null, x.baho == null ? null : Math.max(0, Math.min(5, Number(x.baho)))]);
    return r[0] ?? { xato: "Uslub topilmadi" };
  }
  const t = turOk(x.tur); if (!t) return { xato: "Tur noto'g'ri" };
  const r = await q(`insert into uslub_kutubxona (tur, nom, tavsif, parametr, holat, manba) values ($1,$2,$3,$4::jsonb,$5,$6) returning *`,
    [t, String(x.nom || "Yangi uslub").slice(0, 120), x.tavsif ? String(x.tavsif).slice(0, 4000) : null, JSON.stringify(x.parametr || {}), x.holat === "taklif" ? "taklif" : "sinov", x.manba || "qo'lda"]);
  return r[0];
}

// Namuna qo'shish (brauzerda yasalgan audio — bazaga; agent natijasi — URL)
export async function namunaQosh(id: number, n: any) {
  await jadval();
  let url = n.url ? String(n.url) : null;
  if (!url && n.base64) {
    const buf = Buffer.from(String(n.base64), "base64");
    if (buf.length > 3 * 1024 * 1024) return { xato: "Fayl 3 MB dan katta" };
    const f = await q(`insert into uslub_fayl (mime, data) values ($1, $2) returning id`, [String(n.mime || "audio/wav").slice(0, 60), buf]);
    url = `/api/media?uf=${f[0].id}`;
  }
  if (!url && !n.matn) return { xato: "Namuna bo'sh" };
  const el = { id: Math.random().toString(36).slice(2, 10), tur: n.tur || (url ? "audio" : "matn"), url, matn: n.matn ? String(n.matn).slice(0, 8000) : null, dvigatel: n.dvigatel ? String(n.dvigatel).slice(0, 120) : null, izoh_agent: n.izoh_agent ? String(n.izoh_agent).slice(0, 600) : null, izoh: null, baho: null, sana: new Date().toISOString() };
  const r = await q(`update uslub_kutubxona set namunalar = namunalar || $2::jsonb, holat = case when holat = 'taklif' then 'sinov' else holat end, updated_at = now() where id = $1 returning *`, [id, JSON.stringify([el])]);
  return r[0] ?? { xato: "Uslub topilmadi" };
}

// Namunaga izoh/baho (egasi tahlili)
export async function namunaIzoh(id: number, nid: string, x: { izoh?: string; baho?: number; ochir?: boolean }) {
  await jadval();
  const u = (await q(`select namunalar from uslub_kutubxona where id = $1`, [id]))[0];
  if (!u) return { xato: "Uslub topilmadi" };
  const l = (u.namunalar || []).filter((n: any) => !(x.ochir && n.id === nid)).map((n: any) => (n.id === nid ? { ...n, izoh: x.izoh ?? n.izoh, baho: x.baho ?? n.baho } : n));
  return (await q(`update uslub_kutubxona set namunalar = $2::jsonb, updated_at = now() where id = $1 returning *`, [id, JSON.stringify(l)]))[0];
}

export async function fayl(id: string) {
  await jadval();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return (await q(`select mime, data from uslub_fayl where id = $1`, [id]))[0] ?? null;
}

// ---------- Loyihaga biriktirish (har turdan 1–2 ta) ----------
export async function loyihaUslublari(brendId: number) {
  await jadval();
  const s = (await q(`select sozlama->'uslub_tanlov' t from brendlar where id = $1`, [brendId]))[0]?.t || {};
  const ids = TURLAR.flatMap((t) => (Array.isArray(s[t]) ? s[t] : [])).map(Number).filter(Boolean);
  const l = ids.length ? await q(`select * from uslub_kutubxona where id = any($1::int[])`, [ids]) : [];
  return Object.fromEntries(TURLAR.map((t) => [t, (Array.isArray(s[t]) ? s[t] : []).map((i: any) => l.find((u: any) => u.id === Number(i))).filter(Boolean)]));
}
export async function biriktir(brendId: number, uslubId: number, olib = false) {
  await jadval();
  const u = (await q(`select id, tur, nom from uslub_kutubxona where id = $1`, [uslubId]))[0];
  if (!u) return { xato: "Uslub topilmadi" };
  const s = (await q(`select coalesce(sozlama->'uslub_tanlov', '{}'::jsonb) t from brendlar where id = $1`, [brendId]))[0]?.t || {};
  let l: number[] = (Array.isArray(s[u.tur]) ? s[u.tur] : []).map(Number).filter((x: number) => x !== u.id);
  const mx = MAX_TUR[u.tur as UslubTur] ?? MAX_LOYIHADA;
  if (!olib) { if (l.length >= mx) return { xato: `Bu loyihada ${u.tur} uslublari ${mx} ta — avval bittasini olib tashlang` }; l = [...l, u.id]; }
  s[u.tur] = l;
  await q(`update brendlar set sozlama = coalesce(sozlama, '{}'::jsonb) || jsonb_build_object('uslub_tanlov', $2::jsonb) where id = $1`, [brendId, JSON.stringify(s)]);
  if (!olib) await q(`update uslub_kutubxona set holat = 'tayyor', updated_at = now() where id = $1 and holat <> 'tayyor'`, [u.id]);
  return { ok: true, uslublar: await loyihaUslublari(brendId) };
}

// Agent buyruqlari uchun: loyihaga biriktirilgan uslublar (qisqa)
export async function kontekstQator(brendId: number, turlar: UslubTur[] = TURLAR): Promise<string> {
  try {
    const u = await loyihaUslublari(brendId);
    const q2 = turlar.flatMap((t) => (u[t] || []).map((x: any) => `- ${t.toUpperCase()}: «${x.nom}» (#${x.id}) — ${String(x.tavsif || "").slice(0, t === "montaj" ? 260 : 400)}${x.parametr && Object.keys(x.parametr).length ? ` · parametrlar: ${JSON.stringify(x.parametr).slice(0, 400)}` : ""}${x.izoh ? ` · egasining izohi: ${String(x.izoh).slice(0, 300)}` : ""}`));
    const mt = turlar.includes("montaj") && (u.montaj || []).length ? `\nMONTAJ texnikalari — to'plam: har videoda mavzu va sahnaga mos 1–3 tasini ishlat (hammasini bir videoga tiqma), qaysilarini ishlatganingni natijada ayt. Retsept va tayyor kod: parametr.kod (bilim/media-kit/montaj/, README — muhit va footage).` : "";
    return q2.length ? `LOYIHA USLUBLARI (egasi tanlagan — shularga amal qil, bittasi bo'lsa — shu; ikkitasi bo'lsa — mavzuga mosini tanla va natijada ayt):\n${q2.join("\n")}${mt}` : "";
  } catch { return ""; }
}

// ---------- Laboratoriya: agentdan namuna so'rash (ovoz dvigatellari, vizual, ssenariy) ----------
export const OVOZ_DVIGATELLAR: Array<{ id: string; nom: string; til: string; litsenziya: string; izoh: string }> = [
  { id: "navoiy", nom: "Navoiy TTS (CosyVoice2)", til: "uz", litsenziya: "Apache 2.0", izoh: "hozirgi; klon + hissiyotlar" },
  { id: "chatterbox-uz", nom: "Chatterbox Uzbek (UAzimov)", til: "uz", litsenziya: "MIT", izoh: "LoRA fine-tune, klon" },
  { id: "chatterbox-mtl-uz", nom: "Chatterbox MTL Uzbek (Tohirju)", til: "uz", litsenziya: "MIT (ma'lumot CC0)", izoh: "namuna wav shart, language_id=tr" },
  { id: "cosyvoice3-ca", nom: "CosyVoice3 Central-Asian (Tohirju)", til: "uz", litsenziya: "tekshirilsin", izoh: "tojik/o'zbek/qozoq bitta modelda" },
  { id: "f5-uz", nom: "F5-TTS Uzbek (mrmuminov)", til: "uz", litsenziya: "tekshirilsin (F5 og'irliklari NC bo'lishi mumkin)", izoh: "faqat sinov" },
  { id: "mms-uz", nom: "Meta MMS uzb (kirill)", til: "uz", litsenziya: "CC-BY-NC — faqat sinov", izoh: "matn kirillga o'giriladi" },
  { id: "kokoro", nom: "Kokoro-82M", til: "en", litsenziya: "Apache 2.0", izoh: "hozirgi ingliz; tez, tekisroq" },
  { id: "chatterbox-en", nom: "Chatterbox (Resemble AI)", til: "en", litsenziya: "MIT", izoh: "exaggeration — ifoda kuchi" },
];

const QAYTAR = (id: number, agentUrl: string) => `NATIJANI QAYTARISH (majburiy): har bir namunani yuklagach (Zernio media_get_media_presigned_url → curl PUT → publicUrl) Studiya OS'ga yoz:
curl -s -X POST ${agentUrl}/api/os -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" -H 'Content-Type: application/json' -d '{"action":"labNamuna","uslub_id":${id},"tur":"audio|video|rasm|matn","url":"<publicUrl>","dvigatel":"<nima bilan>","izoh_agent":"<1–2 qator: sozlamalar, tezlik, sifat haqida halol fikr>"}'
Keyin oddiy natija: {"amal":"natija",...,"matn":"har namuna 1 qator","qisqa":"2 qator"} — takliflar: [].`;

export async function labBuyurtma(a: { uslub_id: number; tur: UslubTur; matn?: string; dvigatellar?: string[]; izoh?: string; suhbat?: string | null }) {
  await jadval();
  const u = (await q(`select * from uslub_kutubxona where id = $1`, [a.uslub_id]))[0];
  if (!u) return { xato: "Uslub topilmadi" };
  const retsept = /media-kit\/montaj\//.test(String(u.parametr?.kod || ""));
  const vid = u.tur === "vizual" || u.tur === "montaj" || retsept;
  const sinov = await zernio.sinovOl();
  const host = (process.env.APP_URL || "https://personal-02.vercel.app").replace(/\/+$/, "");
  let vazifa = "";
  if (u.tur === "ovoz") {
    const dv = (a.dvigatellar?.length ? a.dvigatellar : ["navoiy"]).map((d) => OVOZ_DVIGATELLAR.find((x) => x.id === d)).filter(Boolean) as typeof OVOZ_DVIGATELLAR;
    vazifa = `OVOZ SINOVI — bir xil matnni har dvigatelda ovozlashtir, keyin HAR BIRINI media-kit/ovoz-miks.py bilan tabiiy ishlovdan o'tkaz (musiqasiz, faqat ovoz ishlovi; --xona 1). Har biri alohida m4a (aac 160k).
MATN: «${String(a.matn || "").slice(0, 600)}»
USLUB: «${u.nom}» — ${u.tavsif || ""}${u.parametr && Object.keys(u.parametr).length ? ` · parametrlar: ${JSON.stringify(u.parametr)}` : ""}
DVIGATELLAR (o'rnatish — HuggingFace/pip, CPU; 15 daqiqada o'rnatib bo'lmasa — o'sha dvigatelni o'tkazib yubor va izohda sababini yoz):
${dv.map((d) => `- ${d.id}: ${d.nom} · til ${d.til} · litsenziya ${d.litsenziya} · ${d.izoh}`).join("\n")}
Klon kerak bo'lsa — Navoiy demo namunasi (navoiy/demo/warm_agent.wav) yoki egasi bergan yozuv; begona real odam ovozini klonlama.`;
  } else if (vid) {
    vazifa = `${u.tur === "montaj" ? "MONTAJ" : u.tur === "matn" ? "MATN TEXNIKASI" : "VIZUAL"} SINOV — shu uslubda 1080×1920 namuna yasa: 1 ta kadr (JPG) + 8–10 s video (MP4, ovoz: media-kit/ovoz-miks.py bilan «Tabiiy B», matn quyida).
USLUB: «${u.nom}» — ${u.tavsif || ""}${u.parametr && Object.keys(u.parametr).length ? ` · parametrlar: ${JSON.stringify(u.parametr)}` : ""}
MAVZU/MATN: «${String(a.matn || "Sariq chiroq yondi… Siz esa chorrahaga yetib qoldingiz. Xo‘sh — to‘xtaysizmi, o‘tib ketasizmi?").slice(0, 600)}»
Quvur: ${retsept ? "bilim/media-kit/montaj/README.md (kit.py + Pixabay real footage + rembg/OpenCV); parametr.kod — tayyor retsept, footage va matnni mavzuga almashtir." : "17-kod-video-tizimi.md 0-bo'lim (HTML window.kadr(t) → kadrlar.mjs → ffmpeg). Uslub kodi bor bo'lsa (parametr.kod) — o'shandan boshla."} 2D multfilm, Blender va stok foto — faqat uslub shuni talab qilsa.`;
  } else {
    vazifa = `${u.tur === "ssenariy" ? "SSENARIY" : "MATN"} SINOVI (Opus) — shu uslubda 3 ta variant yoz, har biri alohida namuna (tur "matn").
USLUB: «${u.nom}» — ${u.tavsif || ""}${u.parametr && Object.keys(u.parametr).length ? ` · parametrlar: ${JSON.stringify(u.parametr)}` : ""}
MAVZU: «${String(a.matn || "").slice(0, 600)}»`;
  }
  const buyruq = `Studiya OS chatidan LAB: ${u.tur} · «${u.nom}» (#${u.id})
Loyiha: Sinov maydoni (brend_id ${sinov.id}) — HECH QAYERGA JOYLANMAYDI.
${vazifa}
${a.izoh ? `EGASINING ISTAGI: ${a.izoh}\n` : ""}${QAYTAR(u.id, host)}`;
  const r = await q(`insert into agent_vazifalar (loyiha, tur, buyruq, holat, taxmin_daq, brend_id, rejim, bosqich, suhbat_id, zanjir) values ('studiya', $1, $2, 'navbatda', $3, $4, 'nazorat', 'lab', $5, $6) returning id`,
    [vid || u.tur === "ovoz" ? "video" : "tahlil", buyruq, vid ? 30 : 20, sinov.id, a.suhbat ?? null, JSON.stringify({ lab: { uslub_id: u.id, tur: u.tur } })]);
  await q(`update uslub_kutubxona set agent_id = $2, holat = case when holat = 'taklif' then 'sinov' else holat end, updated_at = now() where id = $1`, [u.id, r[0].id]);
  await claudeChaqir("lab", vid || u.tur === "ovoz" ? "video" : "tahlil");
  return { agent_id: r[0].id, ...kutishMatni(vid ? "video" : "matn") };
}

// ---------- Matn / ssenariy laboratoriyasi (server, Gemini — bepul, tez) ----------
export async function labMatn(a: { uslub_id: number; mavzu: string; soni?: number; izoh?: string }) {
  await jadval();
  const u = (await q(`select * from uslub_kutubxona where id = $1`, [a.uslub_id]))[0];
  if (!u) return { xato: "Uslub topilmadi" };
  if (u.tur !== "matn" && u.tur !== "ssenariy") return { xato: "Bu laboratoriya matn va ssenariy uslublari uchun" };
  if (/media-kit\/montaj\//.test(String(u.parametr?.kod || ""))) return { xato: "Bu matn texnikasi videoda sinaladi — «Agentda yasash»ni bosing" };
  const soni = Math.min(3, Math.max(1, Number(a.soni) || 2));
  const mavzu = String(a.mavzu || "").trim().slice(0, 800);
  if (mavzu.length < 3) return { xato: "Mavzu yozing" };
  const { geminiJson } = await import("./ai");
  const ssen = u.tur === "ssenariy";
  const prompt = `Sen kontent studiyasi muallifisan. Quyidagi ${ssen ? "SSENARIY" : "MATN"} USLUBIDA ${soni} ta bir-biridan farqli variant yoz.
USLUB: «${u.nom}» — ${u.tavsif || ""}
PARAMETRLAR: ${JSON.stringify(u.parametr || {})}
${u.izoh ? `EGASINING IZOHI (uslub haqida): ${u.izoh}\n` : ""}MAVZU: ${mavzu}
${a.izoh ? `QO'SHIMCHA ISTAK: ${String(a.izoh).slice(0, 600)}\n` : ""}Til — mavzu tilida (o'zbekcha bo'lsa lotin). Fakt o'ylab topma: aniq bo'lmagan raqamni yozma.
${ssen ? "Ssenariy: sahnalar bo'yicha — vaqt · kadr · hikoyachi matni · ekrandagi yozuv. Hikoyachi matni gapirish uchun: qisqa gaplar, raqamlar so'z bilan." : "Matn: tayyor holda (ekranga yoki postga qo'yiladigan)."}
Har variantga 1 qator «nima uchun shunday» izohi.`;
  const { natija, model } = await geminiJson(prompt, { type: "ARRAY", items: { type: "OBJECT", properties: { sarlavha: { type: "STRING" }, matn: { type: "STRING" }, izoh: { type: "STRING" } }, required: ["sarlavha", "matn"] } }, 90000);
  let oxirgi: any = u;
  for (const v of (Array.isArray(natija) ? natija : []).slice(0, soni))
    oxirgi = await namunaQosh(u.id, { tur: "matn", matn: `### ${v.sarlavha}\n${v.matn}`, dvigatel: `Gemini (${model})`, izoh_agent: `${v.izoh || ""}${v.izoh ? " · " : ""}mavzu: ${mavzu.slice(0, 120)}` });
  return oxirgi;
}

// ---------- 1–2 so'z bilan yangi uslub qidirish (Gemini + Google qidiruv) ----------
export async function uslubQidir(a: { soz: string; tur: string }) {
  await jadval();
  const t = turOk(a.tur); if (!t) return { xato: "Tur noto'g'ri" };
  const soz = String(a.soz || "").trim().slice(0, 80);
  if (soz.length < 2) return { xato: "1–2 so'z yozing" };
  const { research, geminiJson } = await import("./ai");
  const bor = (await q(`select nom from uslub_kutubxona where tur = $1`, [t])).map((r: any) => r.nom).join(", ");
  const SAVOL: Record<UslubTur, string> = {
    ovoz: `"${soz}" — voiceover / narration style for short-form video (TikTok, YouTube Shorts) in 2026: delivery, pacing, emotion, mixing (music level, ambience, SFX). Which free/open TTS engines can do it (Uzbek or English)?`,
    vizual: `"${soz}" — visual style for short vertical videos in 2026 that can be generated with code (HTML canvas/WebGL/SVG, ffmpeg) without photos, 2D cartoons or Blender. Examples, typography, palette, motion.`,
    matn: `"${soz}" — on-screen text / caption / post copywriting style for short-form video in 2026: structure, length, tone, examples.`,
    montaj: `"${soz}" — editing / camera move / transition / VFX technique for short vertical videos in 2026 (TikTok, Reels, Shorts, film trailers): how it looks, when it works, how editors build it (CapCut/After Effects/DaVinci) and how to reproduce it with code (Python OpenCV, ffmpeg, background removal) on real stock footage.`,
    ssenariy: `"${soz}" — script structure / storytelling format for short-form video (30–60 s) and YouTube in 2026: beats, hook, pacing, examples of channels using it.`,
  };
  const r = await research(SAVOL[t]).catch((e) => ({ matn: "", manbalar: [], xato: (e as Error).message } as any));
  const { natija } = await geminiJson(`Quyidagi tadqiqot asosida "${soz}" so'rovi bo'yicha 3 ta ANIQ ${t} uslubi taklif qil (o'zbekcha, lotin). Kutubxonada borlari (takrorlama): ${bor || "yo'q"}.
Har uslub: nom (2–4 so'z), tavsif (2–4 gap: qanday ko'rinadi/eshitiladi, qachon ishlaydi), parametr (qisqa kalit-qiymatlar: ${t === "ovoz" ? "dvigatel, tezlik, hissiyot, pauza, musiqa_db, atmosfera" : t === "vizual" ? "texnika, shrift, ranglar, harakat, sfx" : t === "montaj" ? "texnika, davomiylik, footage, sfx, qachon" : "uzunlik, tuzilma, ohang"}), qanday (bizning quvurda qanday yasaladi — 1–2 gap), manba (bitta URL — tadqiqotdagi manbalardan, bo'lmasa bo'sh).
TADQIQOT:\n${String(r.matn || "").slice(0, 6000)}\nMANBALAR:\n${(r.manbalar || []).map((m: any) => `${m.nom} — ${m.url}`).join("\n")}`,
    { type: "ARRAY", items: { type: "OBJECT", properties: { nom: { type: "STRING" }, tavsif: { type: "STRING" }, parametr: { type: "OBJECT", properties: { a: { type: "STRING" } } }, qanday: { type: "STRING" }, manba: { type: "STRING" } }, required: ["nom", "tavsif"] } }, 60000, 0.7)
    .catch(async () => {
      // parametr sxemasi qattiq bo'lsa — matn sifatida
      return geminiJson(`"${soz}" bo'yicha 3 ta ${t} uslubi (o'zbekcha): nom, tavsif, parametr (matn), qanday, manba. Tadqiqot: ${String(r.matn || "").slice(0, 4000)}`,
        { type: "ARRAY", items: { type: "OBJECT", properties: { nom: { type: "STRING" }, tavsif: { type: "STRING" }, parametr: { type: "STRING" }, qanday: { type: "STRING" }, manba: { type: "STRING" } }, required: ["nom", "tavsif"] } }, 60000, 0.7);
    });
  const l = (Array.isArray(natija) ? natija : []).slice(0, 3).map((x: any) => ({ tur: t, nom: String(x.nom || "").slice(0, 120), tavsif: String(x.tavsif || "").slice(0, 1500), parametr: typeof x.parametr === "object" && x.parametr ? x.parametr : x.parametr ? { izoh: String(x.parametr) } : {}, qanday: String(x.qanday || ""), manba: String(x.manba || "") }));
  return { soz, tur: t, nomzodlar: l, manbalar: (r.manbalar || []).slice(0, 6) };
}

// Uslubni o'chirish (arxivga) — loyihalardan ham olinadi
export async function arxivla(id: number) {
  await jadval();
  await q(`update uslub_kutubxona set holat = 'arxiv', updated_at = now() where id = $1`, [id]);
  const l = await q(`select id, sozlama->'uslub_tanlov' t from brendlar where sozlama ? 'uslub_tanlov'`);
  for (const b of l) {
    const t = b.t || {}; let o = false;
    for (const k of TURLAR) if (Array.isArray(t[k]) && t[k].map(Number).includes(id)) { t[k] = t[k].map(Number).filter((x: number) => x !== id); o = true; }
    if (o) await q(`update brendlar set sozlama = sozlama || jsonb_build_object('uslub_tanlov', $2::jsonb) where id = $1`, [b.id, JSON.stringify(t)]);
  }
  return { ok: true };
}

// Loyihaga biriktirilgan vizual kutubxona uslublari (chatdagi «Real / 2D / ✨ uslub» tugmalari uchun)
export async function vizualTugmalar(brendId: number | null, nima: string) {
  if (!brendId) return [];
  try {
    const u = await loyihaUslublari(brendId);
    return (u.vizual || []).map((x: any) => ({ matn: `✨ ${x.nom}`, buyruq: `🎨 2D bilan, faqat «${x.nom}» kutubxona uslubida (#${x.id}): ${nima}`.slice(0, 2000) }));
  } catch { return []; }
}

// ---------------- To'liq avtonom: agent uslubni o'zi almashtiradi (faqat egasi tasdiqlagan «tayyor» uslublar orasida) ----------------
export async function tasdiqlanganMatn(brendId: number) {
  await jadval();
  const l = await q(`select id, tur, nom from uslub_kutubxona where holat = 'tayyor' order by tur, id`);
  const s = (await q(`select sozlama->'uslub_tanlov' t from brendlar where id = $1`, [brendId]))[0]?.t || {};
  return TURLAR.map((t) => {
    const bor = new Set((Array.isArray(s[t]) ? s[t] : []).map(Number));
    const x = l.filter((u: any) => u.tur === t);
    return x.length ? `- ${t} (loyihada ko'pi bilan ${MAX_TUR[t]}): ${x.map((u: any) => `${bor.has(u.id) ? "✓" : ""}#${u.id} ${u.nom}`).join(", ")}` : "";
  }).filter(Boolean).join("\n");
}

export async function avtoUslub(x: { brend_id: unknown; qosh?: unknown; olib?: unknown; sabab?: unknown }) {
  await jadval();
  const brendId = Number(x.brend_id);
  const b = (await q(`select id, nom, sozlama from brendlar where id = $1`, [brendId]))[0];
  if (!b) return { xato: "Loyiha topilmadi" };
  if (b.sozlama?.rejim !== "toliq") return { xato: "Uslubni agent faqat «To'liq avtonom» loyihada o'zgartiradi" };
  const sabab = String(x.sabab || "").trim().slice(0, 400);
  if (!sabab) return { xato: "sabab kerak (qaysi natijaga asoslanib)" };
  const natija: string[] = [];
  for (const [id, olib] of [[Number(x.olib), true], [Number(x.qosh), false]] as Array<[number, boolean]>) {
    if (!id) continue;
    const u = (await q(`select id, tur, nom, holat from uslub_kutubxona where id = $1`, [id]))[0];
    if (!u) return { xato: `Uslub #${id} topilmadi` };
    if (!olib && u.holat !== "tayyor") return { xato: `«${u.nom}» egasi tasdiqlamagan (holat: ${u.holat}) — faqat «tayyor» uslublar` };
    const r: any = await biriktir(brendId, id, olib);
    if (r?.xato) return r;
    natija.push(`${olib ? "−" : "+"} ${u.tur}: «${u.nom}»`);
  }
  if (!natija.length) return { xato: "qosh yoki olib (uslub id) kerak" };
  await q(`insert into loyiha_xotira (brend_id, tur, matn, manba) values ($1, 'saboq', $2, 'agent')`, [brendId, `Uslub o'zgartirildi (avtonom): ${natija.join("; ")} — ${sabab}`]).catch(() => {});
  return { ok: true, ozgardi: natija };
}
