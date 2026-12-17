import { APP_URL } from "./url";
// MIJOZ bo'limi — nazoratchi ichidagi «tomoshabin» (egasi qarori, 2026-11-24). Alohida agent emas.
// Har loyihaga bitta doimiy shaxs (persona) — shu nishaning tipik tomoshabini. U:
//   1) joylashdan OLDIN — nazoratchining video tekshiruvida videoni «ko'radi» va birinchi taassurotini aytadi;
//   2) joylangandan 2 soat KEYIN — chiqqan videoni ko'radi, real ilk raqamlar va izohlar bilan solishtiriladi,
//      fikri nazoratchiga yoziladi (nazorat jadvali, tur = mijoz) va keyingi ssenariy/namuna/video tekshiruvlariga kiradi.
// Bu SIMULYATSIYA: persona hech qachon ochiq izoh, sharh yoki «mijoz fikri» sifatida e'lon qilinmaydi (qoida: soxta sharh yo'q).
import { q } from "./db";
import * as Z from "./zanjir";
import * as zernio from "./zernio";

export type Persona = { ism: string; kim: string; qachon: string; istaydi: string; ketadi: string; ulashadi: string; til: string };

// Brendbuklardagi «Auditoriya va mentalitet» bo'limi asosida (bilim/loyihalar/<papka>/brendbuk.md)
export const MIJOZLAR: Record<string, Persona> = {
  avtomobil: {
    ism: "Jasur", kim: "19 yosh, Samarqand, avtomaktabda o'qiydi, 3 haftadan keyin prava imtihoni", qachon: "kechqurun, imtihon savollarini telefonda yechayotganda",
    istaydi: "imtihonda tushadigan vaziyatni ko'z bilan ko'rib tushunish — «kim birinchi o'tadi», «bu chiziqni kesib o'tsa bo'ladimi», qaysi variant to'g'ri va nega (YHQ bandi)",
    ketadi: "ma'ruza, qo'rqitish, uzun kirish, IIV xodimini masxara, «balki» degan noaniq gap, raqamsiz video",
    ulashadi: "haydovchilar Telegram guruhiga, «buni bilmagan edim» desa", til: "o'zbekcha, oddiy, ozgina hazil bilan",
  },
  multik: {
    ism: "Aziz", kim: "27 yosh, Toshkent, ofis xodimi, oilali", qachon: "tushlik tanaffusida va kechqurun, tez skroll qiladi, ovozi yoqiq",
    istaydi: "1-soniyada «buni bilmagan ekanman» lahzasi, har kuni ko'radigan narsaning siri, uyda darhol sinab ko'rsa bo'ladigan foyda",
    ketadi: "sekin kirish, o'zimizda yo'q chet el narsasi, manbasiz da'vo, bolalarcha multfilm, tushunarsiz atama",
    ulashadi: "oila yoki do'stlar Telegram guruhiga «buni bilarmidingiz?» deb", til: "oddiy jonli o'zbekcha",
  },
  "ingliz-tili": {
    ism: "Madina", kim: "19 yosh, Samarqand, universitet 2-kurs, IELTS 6.5 ga tayyorlanyapti", qachon: "kechqurun, darsdan keyin, ko'pincha ovozsiz boshlaydi",
    istaydi: "uyalmasdan gapirish uchun tayyor ibora, to'g'ri talaffuz, «men ham shunday xato qilaman» hissi",
    ketadi: "grammatika ma'ruzasi, masxara, «o'zbeklar shunday xato qiladi» kamsitishi, juda tez inglizcha",
    ulashadi: "saqlab qo'yadi, kursdoshiga yuboradi", til: "o'zbekcha, yoshlar tili, hurmat bilan",
  },
  "qurilish-global": {
    ism: "Rustam aka", kim: "42 yosh, Andijon, o'z hovli uyi (g'isht), ikki farzand, qishda namlik va gaz puli tashvishi", qachon: "kechqurun va dam olish kuni, ta'mir qarori oldidan",
    istaydi: "muammo nega bo'ladi, aniq yechim, so'mda narx va metrda o'lcham, ustaga nima deyishni bilish",
    ketadi: "chet el uylari, dyuym/fut, chet el normalari, masxara, «bitta sir» va'dasi, vaqtni behuda olish",
    ulashadi: "saqlab qo'yadi, akasi yoki usta tanishiga yuboradi: «bizda ham shunday»", til: "hurmatli «siz»li, sodda o'zbekcha",
  },
  kino: {
    ism: "Jasur", kim: "22 yosh, Namangan, IT kurs talabasi, kino ishqibozi", qachon: "kechasi, uxlashdan oldin, nima ko'rishni qidiradi",
    istaydi: "«nima ko'raman?» ga tez javob, spoilersiz qiziqtirish, kadr ortidagi sir, halol baho",
    ketadi: "spoiler, uzun qayta hikoya, bo'sh maqtov, 18+ sahna",
    ulashadi: "do'stiga «shuni ko'ramiz» deb yuboradi", til: "jonli o'zbekcha, ozgina kinoya",
  },
  "qurilish-uz": {
    ism: "Akmal aka", kim: "44 yosh, Farg'ona, uy qurayapti, kichik do'kon egasi", qachon: "kechqurun, Telegram va Instagram'da, ustaga pul berishdan oldin",
    istaydi: "pulni behuda sarflamaslik, «usta aldamasin», norma va raqam bilan aniq javob, oilasi uchun xavfsiz uy",
    ketadi: "bolalarcha uslub, mem, «hamma usta firibgar» degan umumlashtirish, ruscha atamalar ko'pligi",
    ulashadi: "oilaviy va ish guruhlariga yuboradi, ro'yxatni saqlaydi", til: "hurmatli o'zbekcha, «siz» bilan",
  },
};

export function persona(papka?: string | null, nom?: string | null): Persona | null {
  const k = String(papka || "").toLowerCase();
  if (MIJOZLAR[k]) return MIJOZLAR[k];
  const n = String(nom || "").toLowerCase();
  if (/avto/.test(n)) return MIJOZLAR.avtomobil;
  if (/multik|scam|inkframe/.test(n)) return MIJOZLAR.multik;
  if (/ingliz/.test(n)) return MIJOZLAR["ingliz-tili"];
  if (/qurilish.*global|global/.test(n)) return MIJOZLAR["qurilish-global"];
  if (/qurilish/.test(n)) return MIJOZLAR["qurilish-uz"];
  if (/kino/.test(n)) return MIJOZLAR.kino;
  return null;
}

export function mijozQator(papka?: string | null, nom?: string | null): string {
  const p = persona(papka, nom);
  if (!p) return "";
  return `MIJOZ (shu loyihaning doimiy tomoshabini — SIMULYATSIYA, hech qayerda e'lon qilinmaydi): ${p.ism}, ${p.kim}. Qachon ko'radi: ${p.qachon}. Nima istaydi: ${p.istaydi}. Nimadan skroll qilib ketadi: ${p.ketadi}. Qachon ulashadi: ${p.ulashadi}. Gapi: ${p.til}.`;
}

// Oxirgi mijoz fikrlari — nazoratchining ssenariy, namuna va video tekshiruvlariga kiradi
export async function oxirgiFikrlar(brend: number, n = 3): Promise<string> {
  const r = await q(`select to_char(created_at at time zone 'Asia/Tashkent','DD.MM') s, baho, xulosa, video_id from nazorat where brend_id = $1 and tur = 'mijoz' order by id desc limit $2`, [brend, n]).catch(() => []);
  return r.length ? `MIJOZ BO'LIMINING OXIRGI FIKRLARI (chiqqan videolar, real ilk raqamlar bilan): ${r.map((x: any) => `${x.s} #${x.video_id ?? "?"} ${x.baho ?? "?"}/10 — ${String(x.xulosa || "").slice(0, 220)}`).join(" | ")}` : "";
}

const API = `${APP_URL}/api/os`;
const agentApi = (misol: string) => `curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" -d '${misol}'`;

// Joylangandan 2 soat keyin: mijoz videoni ko'radi, real ilk natija bilan solishtiriladi
export async function fikrBuyurtma(vid: number) {
  const v = (await q(`select v.id, v.brend_id, v.suhbat_id, v.kontent_id, v.natija, v.zanjir, b.nom, b.sozlama from agent_vazifalar v left join brendlar b on b.id = v.brend_id where v.id = $1`, [vid]))[0];
  if (!v) throw new Error("Video topilmadi");
  const n = v.natija || {}, j = n.joylash || {}, ss = v.zanjir?.ssenariy || {};
  const pq = mijozQator(v.sozlama?.bilim, v.nom);
  const [pt, izohlar, oldin] = await Promise.all([
    zernio.postlarTahlil(v.brend_id, 10).catch(() => null),
    j.post_id ? zernio.postIzohlar(v.brend_id, String(j.post_id)).catch(() => []) : Promise.resolve([]),
    q(`select tafsilot->'mijoz' m, baho from nazorat where brend_id = $1 and tur = 'video' and video_id = $2 order by id desc limit 1`, [v.brend_id, v.id]).catch(() => []),
  ]);
  const yangi = pt?.yangi || [];
  const bu = yangi.filter((p: any) => j.post_id && String(p.post_id || "") === String(j.post_id));
  const boshqa = yangi.filter((p: any) => !bu.includes(p));
  const ort = (k: string) => (boshqa.length ? Math.round(boshqa.reduce((s: number, p: any) => s + Number(p[k] || 0), 0) / boshqa.length) : null);
  const raqam = bu.length ? bu.map((p: any) => `${p.platforma}: ${p.korish} ko'rish, ${p.layk} layk, ${p.izoh} izoh, ${p.saqlash} saqlash${p.skip != null ? `, boshida o'tkazib yuborish ${p.skip}%` : ""}${p.tomosha_ms ? `, o'rtacha tomosha ${(p.tomosha_ms / 1000).toFixed(1)} s` : ""}`).join(" · ") : "Zernio'da hali raqam yo'q (2 soatda kechikishi mumkin)";
  const hav = Array.isArray(j.havolalar) ? j.havolalar.map((h: any) => `${h.platforma}: ${h.havola}`).join(" , ") : "";
  const buyruq = `Studiya OS chatidan NAZORAT MIJOZ: «${String(ss.nom || n.sarlavha || `#${v.id}`).slice(0, 100)}» (video #${v.id})
Loyiha: ${v.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHINING MIJOZ BO'LIMI. Video chiqqaniga ~2 soat bo'ldi. Bu yerda faqat fikr bildirasan va nazoratchiga yozasan — videoni o'chirma, qayta yasatma, kanalga hech narsa yozma.
${pq || "MIJOZ: shu nishaning tipik tomoshabini (brendbukdagi auditoriya)."}

VIDEO: ${n.toliq_url || n.media_url || "?"}${hav ? ` · chiqdi: ${hav}` : ""}
Sarlavha: ${String(n.matnlar?.youtube?.sarlavha || n.sarlavha || "").slice(0, 120)} · Caption: ${String(n.caption || "").slice(0, 300)}
Hook (ssenariy): ${String(ss.hook || "?").slice(0, 300)}
REAL ILK NATIJA (2 soat): ${raqam}
Kanal o'rtachasi (oxirgi postlar): ${ort("korish") ?? "?"} ko'rish, ${ort("layk") ?? "?"} layk
REAL IZOHLAR: ${izohlar.length ? izohlar.slice(0, 15).map((x: any) => `«${String(x.matn).slice(0, 160)}»${x.muallif ? ` — ${x.muallif}` : ""}`).join(" | ") : "yo'q"}
${oldin[0]?.m ? `Joylashdan oldin mijoz shunday degan edi: ${JSON.stringify(oldin[0].m).slice(0, 700)}` : ""}

QADAMLAR:
1. Videoni yukla va KO'R (mijoz ko'zi bilan, telefonda skroll qilayotgandek): ffmpeg bilan birinchi 3 soniyadan 6 kadr (fps=2) va butun videodan kontakt varag'i (fps=1, tile 6x6) — o'zing ko'r.
2. ESHIT (Gemini'siz, 2026-12-14): ${"curl -s -H \"Authorization: Bearer agent:<STUDIYA_AGENT_KEY>\" \"${APP_URL}/api/bilim?f=media-kit/eshit.py\" -o eshit.py"} ; python3 eshit.py --ovoz video.mp4 --til ${/ingliz|engl|^en/i.test(String(ss.til || "")) ? "en" : "uz"} --json eshit.json — transkript, birinchi so'z vaqti (hook_ovoz) va xatolar (soniyasi bilan) mijoz fikriga asos. (faster-whisper o'rnatilmasa — o'tkazib yubor va yoz.)
3. MIJOZ FIKRI — birinchi shaxsda, mijozning o'z tilida, 3–5 gap: qaysi soniyada to'xtadi yoki ketardi, nima his qildi (qiziqish, zerikish, ishonmaslik, kulgi), nimani tushunmadi, ulashardimi / saqlardimi / obuna bo'lardimi va NEGA. Halol bo'l: yoqmasa — yoqmadi de.
4. NAZORATCHIGA XULOSA (o'zbekcha): mijoz taxmini real ilk raqamlar va izohlarga mosmi (masalan «boshida ketaman» degan — skip ham yuqori); keyingi videoda nimani o'zgartirish kerak — aniq 1–3 band (hook, vizual, ovoz, uzunlik, mavzu).
5. Yoz: ${agentApi(`{"action":"nazoratYoz","brend_id":${v.brend_id},"tur":"mijoz","agent_id":<shu vazifa id>,"video_id":${v.id},"baho":<1-10 mijoz bahosi>,"qaror":"<ok — yoqdi | qayta — yoqmadi>","xulosa":"<2-3 gap: mijoz nima dedi va real raqam nimani ko'rsatdi>","tafsilot":{"mijoz_fikri":"...","toxtadi_s":0,"ketardi_s":null,"emotsiya":"...","ulashadi":false,"saqlaydi":false,"obuna":false,"real":"...","mos":"ha|yo'q|qisman","keyingi":["..."],"gemini":{}}}`)}
   Saboq (keyingi ssenariylar oladi): ${agentApi(`{"action":"xotiraYoz","brend_id":${v.brend_id},"yozuvlar":[{"tur":"saboq","matn":"[mijoz] #${v.id}: <bitta aniq saboq>"}]}`)}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Mijoz fikri\\n...\\n### Real ilk natija\\n...\\n### Keyingi videoga","qisqa":"Mijoz: baho va bir jumla","takliflar":[]}`;
  const id = await Z.navbat({ tur: "tahlil", bosqich: "nazorat_mijoz", buyruq, brend: v.brend_id, rejim: "toliq", suhbat: v.suhbat_id || v.sozlama?.menejer_suhbat || null, ota: v.id, kontent: v.kontent_id, taxmin: 8, zanjir: { video_id: v.id, nazorat: "mijoz" } });
  await q(`update agent_vazifalar set natija = coalesce(natija,'{}'::jsonb) || jsonb_build_object('mijoz', jsonb_build_object('agent_id', $2::int, 'sana', now())) where id = $1`, [v.id, id]);
  return id;
}

// Avtopilot tick'ida: chiqqaniga 2 soatdan oshgan (3 kundan yosh) videolar — har biriga bitta mijoz fikri
export async function tick(qulf: (k: string, soat: number) => Promise<boolean>): Promise<string[]> {
  const out: string[] = [];
  const vaqt = `coalesce(((v.natija->'joylash'->>'vaqt') || '+05:00')::timestamptz, (v.natija->'joylash'->>'sana')::timestamptz)`;
  const l = await q(`select v.id, b.nom from agent_vazifalar v join brendlar b on b.id = v.brend_id
                     where v.tur = 'video' and v.natija->'joylash'->>'post_id' is not null
                       and coalesce((v.natija->'joylash'->>'chiqdi')::boolean, false) = true
                       and v.natija->'mijoz' is null
                       and ${vaqt} < now() - interval '2 hours' and ${vaqt} > now() - interval '3 days'
                       and coalesce((b.sozlama->>'arxiv')::boolean, false) = false
                     order by v.id limit 3`).catch(() => [] as any[]);
  for (const v of l) {
    if (!(await qulf(`mijoz_${v.id}`, 48))) continue;
    const id = await fikrBuyurtma(v.id).catch((e) => { console.error("mijoz", v.id, e); return null; });
    if (id) out.push(`${v.nom}: mijoz fikri #${id} (video #${v.id})`);
  }
  return out;
}
