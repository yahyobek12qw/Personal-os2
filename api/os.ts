// Studiya OS API: bitta POST nuqta, `action` bo'yicha. Kirish — sessiya tokeni yoki Telegram initData.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import crypto from "node:crypto";
import * as v2 from "../lib/v2";
import * as P from "../lib/platforma";
import * as zernio from "../lib/zernio";
import { research, subtitr, ovozYasa, ovozGemini, aiTekshir, OVOZLAR } from "../lib/ai";
import { tizimHolati } from "../lib/holat";
import { studioAmal, initData as studioInitData } from "../lib/studioProksi";
import * as Y from "../lib/yuklash";
import { kim, agentmi, initDanToken, kodYubor, kodTekshir } from "../lib/sessiya";
import { loyihagaBiriktir, loyihaMavzusi, arxivgaMedia, type Bolim } from "../lib/arxiv";
import { doimiyProksi } from "../lib/media";
import * as X from "../lib/xotira";
import * as R from "../lib/reja";
import * as M from "../lib/menejer";
import * as N from "../lib/notionLoyiha";
import { formatOl } from "../lib/format";
import * as Z from "../lib/zanjir";
import { loyihalarHolat } from "../lib/hub";
import * as AP from "../lib/avtopilot";
import { sttBor, transkripsiya } from "../lib/stt";
import { tozalashKorish, tozalash } from "../lib/tozalash";
import { q } from "../lib/db";
import * as TS from "../lib/tahlilStat";
import * as LB from "../lib/loyihaBolim";
import * as US from "../lib/uslubKutubxona";

type Amal = (b: any) => Promise<unknown>;

// Qaysi loyiha (brend) nomidan Zernio'ga murojaat qilinadi: aniq berilgan → kontentning loyihasi → yagona ulangan loyiha
async function brendTop(b: any): Promise<number> {
  if (b.brend_id) return Number(b.brend_id);
  if (b.kontent_id) {
    await zernio.jadval();
    const r = await q(`select brend_id from kontent_reja where id = $1`, [P.uuid(b.kontent_id)]);
    if (r[0]?.brend_id) return r[0].brend_id as number;
  }
  const ul = (await zernio.brendlar()).filter((x) => x.ulangan);
  if (ul.length === 1 || (ul.length && b.istalgan)) return ul[0].id;
  throw new Error(ul.length ? "Loyihani tanlang" : "Zernio ulanmagan — «Tizim holati»da loyiha qo'shing");
}
const ID = (b: any) => P.uuid(b.id);
const MAKS_YUKLASH = 3.2 * 1024 * 1024;

// Sahifadagi rasm uchun uzoq muddatli imzolangan havola (fayl Telegram arxivida turadi)
function doimiyHavola(f: string) {
  const e = 4102444800; // 2100-yil
  const s = crypto.createHmac("sha256", `${process.env.TELEGRAM_BOT_TOKEN}:media`).update(`${f}.${e}`).digest("hex").slice(0, 32);
  return `/api/media?f=${encodeURIComponent(f)}&e=${e}&s=${s}`;
}

async function arxivgaYukla(b: any, izoh: string, brend: number | null = null) {
  const buf = Buffer.from(String(b.fayl || ""), "base64");
  if (!buf.length) throw new Error("Fayl tanlanmadi");
  if (buf.length > MAKS_YUKLASH) throw new Error("Fayl 3 MB dan katta — Telegram botga yuboring");
  const mime = String(b.mime || "application/octet-stream").split(";")[0];
  const tur = mime.startsWith("image/") ? "rasm" : mime.startsWith("video/") ? "video" : mime.startsWith("audio/") ? "ovoz" : "fayl";
  const bolim = (tur === "fayl" ? "hujjat" : tur) as Bolim;
  const nomi = String(b.nomi || "fayl").slice(0, 80);
  const a = await arxivgaMedia(new Blob([buf], { type: mime }), nomi, bolim, izoh, brend);
  if (!a?.f) throw new Error("Fayllar guruhi ulanmagan");
  return { a, tur, bolim, nomi, hajm: buf.length };
}

const OCHIQ: Record<string, Amal> = {
  kirishInit: async (b) => ({ token: initDanToken(String(b.initData || "")) }),
  kodSora: () => kodYubor(),
  kodTekshir: async (b) => ({ token: await kodTekshir(String(b.kod || "")) }),
};

const AMALLAR: Record<string, Amal> = {
  // ----- umumiy -----
  xulosa: () => P.xulosa(),
  qidiruv: (b) => P.qidiruv(String(b.q || "")),
  integratsiyalar: () => P.integratsiyalar(),
  tizimHolati: () => tizimHolati(),
  yuklashBosh: (b) => Y.bosh(b),
  yuklashBolak: (b) => Y.bolak(b),
  yuklashTugat: (b) => Y.tugat({ id: String(b.id), kontent_id: b.kontent_id ? P.uuid(b.kontent_id) : null, brend_id: b.brend_id ? Number(b.brend_id) : null }),
  aiTekshir: async () => ({ items: await aiTekshir() }),

  // ----- hayot (Personal OS 2.0 bilan bir baza) -----
  bugun: () => v2.bugunKorinish(),
  sohalar: () => v2.sohalar(),
  soha: (b) => v2.soha(String(b.id)),
  element: (b) => v2.element(ID(b)),
  saqla: (b) => v2.saqla(b.id ? ID(b) : null, b.x ?? {}),
  holat: (b) => v2.saqla(ID(b), { holat: b.holat }),
  ochir: (b) => v2.ochir(ID(b)),
  odat: (b) => v2.odatBelgila(ID(b), b.sana || v2.hozirToshkent().sana, Boolean(b.done)),
  kundalik: (b) => v2.kundalikSaqla(b.sana || v2.hozirToshkent().sana, { kayfiyat: b.kayfiyat ?? null, matn: b.matn ?? null }),
  inbox: () => v2.inbox(),
  konteynerlar: () => v2.konteynerlar(),
  tahlil: (b) => v2.tahlilQil(String(b.matn || "")),
  tez: (b) => v2.tezQosh(String(b.matn || ""), b.x ?? {}, "Studiya OS"),
  tolandi: (b) => v2.tolandi(ID(b)),
  jamgar: (b) => v2.jamgar(ID(b), Number(String(b.summa).replace(/[^\d.\-]/g, "")) || 0),
  sohaSaqla: (b) => v2.sohaSaqla(b.id ? String(b.id) : null, b.x ?? {}),
  moliyaTrend: () => P.moliyaTrend(),
  faylYukla: async (b) => {
    const nom = String(b.nomi || 'Fayl').slice(0, 80);
    const el = await v2.saqla(null, { tur: 'qayd', nom: '📎 ' + nom, inbox: false, soha_id: b.soha_id || null, meta: { manba: 'Fayllar' } });
    const br = b.brend_id ? Number(b.brend_id) : null;
    const y = await arxivgaYukla(b, `${nom.replace(/[<>&]/g, '')}\n<i>Studiya OS · Fayllar</i>`, br);
    await v2.faylQosh(el.id, { tur: y.tur, nom: y.nomi, hajm: y.a.s ?? y.hajm, file_id: y.a.f, thumb_id: y.a.t ?? null, tg_msg: y.a.id, tg_bolim: y.bolim, brend_id: br, tg_mavzu: y.a.m ?? null });
    return { id: el.id };
  },
  moliya: (b) => v2.moliya(/^\d{4}-\d{2}$/.test(b.oy) ? `${b.oy}-15` : v2.hozirToshkent().sana),
  byudjetSaqla: async (b) => {
    const x = b.byudjet && typeof b.byudjet === "object" ? b.byudjet : {};
    const t: Record<string, number> = {};
    for (const [k, v] of Object.entries(x)) if (Number(v) > 0) t[String(k).slice(0, 40)] = Number(v);
    await q(`insert into sozlamalar (kalit, qiymat) values ('byudjet', $1) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify(t)]);
    return { ok: true };
  },
  faylOchir: (b) => v2.faylOchir(ID(b)),
  faylLoyiha: (b) => loyihagaBiriktir(String(b.element_id), b.brend_id ? Number(b.brend_id) : null),
  biriktir: async (b) => {
    const id = ID(b);
    const el = (await q(`select nom, brend_id from elementlar where id = $1`, [id]))[0];
    if (!el) throw new Error("Topilmadi");
    const br = b.brend_id ? Number(b.brend_id) : el.brend_id ?? null;
    const y = await arxivgaYukla(b, `${String(el.nom).replace(/[<>&]/g, "")}\n<i>Studiya OS</i>`, br);
    await v2.faylQosh(id, { tur: y.tur, nom: y.nomi, hajm: y.a.s ?? y.hajm, file_id: y.a.f, thumb_id: y.a.t ?? null, tg_msg: y.a.id, tg_bolim: y.bolim, brend_id: br, tg_mavzu: y.a.m ?? null });
    return { ok: true };
  },
  ovoz: async (b) => {
    const buf = Buffer.from(String(b.audio || ""), "base64");
    if (!buf.length) throw new Error("Ovoz yozilmadi");
    if (buf.length > 3.5 * 1024 * 1024) throw new Error("Ovoz juda uzun");
    if (!sttBor()) throw new Error("Ovozni matnga aylantirish sozlanmagan");
    const mime = String(b.mime || "audio/webm").split(";")[0];
    const ext = mime.includes("mp4") || mime.includes("aac") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
    return { matn: await transkripsiya(new Blob([buf], { type: mime }), `ovoz.${ext}`, Number(b.soniya) || undefined) };
  },

  // ----- sahifalar -----
  sahifalar: () => P.sahifaDaraxt(),
  sahifa: (b) => P.sahifa(String(b.id)),
  sahifaSaqla: (b) => { const x = b.x ?? {}; if (typeof x.kontentMatn === 'string') { x.kontent = P.matndanDoc(x.kontentMatn); delete x.kontentMatn; } return P.sahifaSaqla(b.id ? ID(b) : null, x); },
  sahifaOchir: (b) => P.sahifaOchir(ID(b)),
  sahifaNusxa: (b) => P.sahifaNusxa(String(b.id)),
  sahifaQaytar: (b) => P.sahifaQaytar(ID(b)),
  savat: () => P.savat(),
  sahifaRasm: async (b) => {
    const y = await arxivgaYukla(b, "Sahifa rasmi · Studiya OS");
    return { src: doimiyHavola(y.a.f!), tur: y.tur, nom: y.nomi };
  },
  notionQidir: (b) => P.notionQidir(String(b.q || "")),
  notionImport: (b) => P.notionImport(String(b.id || ""), b.ota_id ? P.uuid(b.ota_id) : null),

  // ----- kalendar va kontent -----
  kalendar: (b) => P.kalendar(String(b.bosh), String(b.oxir)),
  kontentlar: () => P.kontentRoyxat(),
  kontentSaqla: (b) => P.kontentSaqla(b.id ? ID(b) : null, b.x ?? {}),
  kontentOchir: (b) => P.kontentOchir(ID(b)),

  // ----- studiya, fayllar, tahlil -----
  studiya: () => P.studiya(),
  studiyaMedia: async () => ({ items: await P.studiyaMedia() }),
  proksilar: (b) => P.proksilar(b.urllar ?? [], b.fidlar ?? []),
  fayllar: (b) => P.fayllar(b.tur ? String(b.tur) : undefined),
  faylRasm: (b) => P.faylRasm(String(b.kalit || ""), String(b.rasm || "")),
  research: async (b) => {
    const savol = String(b.savol || "").trim();
    if (savol.length < 3) throw new Error("Savolni yozing");
    const r = await research(savol);
    if (b.saqla) {
      const manba = r.manbalar.map((m) => `- [${m.nom}](${m.url})`).join("\n");
      const s = await P.sahifaSaqla(null, { nom: `🔎 ${savol.slice(0, 70)}`, ikon: "🔎", kontent: P.matndanDoc(`${r.matn}\n\n## Manbalar\n${manba}`), manba: "research" });
      const kontent = (await q(`select kontent from sahifalar where id = $1`, [s.id]))[0].kontent;
      // havolalarni link qilib qo'yamiz
      for (const blok of kontent.content) for (const li of blok.content ?? []) for (const p of li.content ?? []) for (const t of p.content ?? []) {
        const m = typeof t.text === "string" && t.text.match(/^\[(.+)\]\((https?:\/\/[^)]+)\)$/);
        if (m) { t.text = m[1]; t.marks = [{ type: "link", attrs: { href: m[2] } }]; }
      }
      await P.sahifaSaqla(s.id, { kontent });
      if (b.brend_id) {
        await q(`update sahifalar set brend_id = $2 where id = $1`, [s.id, Number(b.brend_id)]);
        await X.yoz(Number(b.brend_id), "tahlil", `Research: ${savol.slice(0, 120)} — ${r.matn.replace(/\s+/g, " ").slice(0, 400)}`, "research").catch(() => {});
      }
      return { ...r, sahifa_id: s.id };
    }
    return r;
  },
  // ---- Loyiha xotirasi (agent o'qiydi va yozadi; egasi ko'radi va o'chiradi) ----
  loyihaKontekst: async (b) => ({ matn: await X.kontekst(Number(b.brend_id)) }),
  xotiraYoz: async (b) => {
    const l = (Array.isArray(b.yozuvlar) ? b.yozuvlar : [b]).slice(0, 20);
    let n = 0; for (const y of l) if (y?.matn && (await X.yoz(Number(b.brend_id), String(y.tur || "saboq"), String(y.matn), "agent", b.agent_id ? Number(b.agent_id) : null))) n++;
    return { ok: true, yozildi: n };
  },
  profilYoz: (b) => X.profilYoz(Number(b.brend_id), b.profil || {}),
  xotira: async (b) => { const id = Number(b.brend_id); const [items, p] = await Promise.all([X.royxat(id, 150), X.profilOl(id)]); return { items, profil: p.profil, sozlama: p.sozlama }; },
  xotiraQosh: async (b) => ({ id: await X.yoz(Number(b.brend_id), String(b.tur || "qoida"), String(b.matn || ""), "egasi") }),
  xotiraOchir: (b) => X.ochir(Number(b.id)),
  sozlamaYoz: async (b) => {
    const id = Number(b.brend_id);
    const eski = b.rejim === "toliq" ? (await X.profilOl(id)).sozlama?.rejim : null;
    const r = await X.sozlamaYoz(id, { til: b.til, bozor: b.bozor, rejim: String(b.rejim || ""), menejer: b.menejer, menejer_limit: b.menejer_limit, turlar: b.turlar, uslublar: b.uslublar, mavzular: b.mavzular, vizual: b.vizual, ovoz: b.ovoz, kun: b.kun, vaqt: b.vaqt, slot: b.slot, yashirin: b.yashirin });
    // To'liq avtonomga o'tildi — darhol boshlang'ich audit va haftalik reja
    if (b.rejim === "toliq" && eski !== "toliq") return { ...r, boshlash: await M.boshlash(id).catch((e) => ({ xato: (e as Error).message })) };
    return r;
  },
  // Loyiha bo'limi: videolar, bitta video, loyiha natijalari
  loyihaVideolar: (b) => LB.videolar(Number(b.brend_id)),
  loyihaVideo: (b) => LB.video(Number(b.id)),
  loyihaNatija: (b) => LB.natija(Number(b.brend_id), Number(b.kun) || 30, Boolean(b.yangila)),
  // Loyihalar ekrani ochilganda to'liq avtonom zanjirlar ham fonda davom etadi
  loyihalarHolat: async () => { await AP.fonda(null); return loyihalarHolat(); },
  turStat: async (b) => ({ items: await X.turStat(Number(b.brend_id)) }),
  // ---- Loyiha rejalari (hafta / oy / yil) ----
  rejalar: (b) => R.rejalar(Number(b.brend_id), !!b.toliq),
  reja: (b) => R.reja(Number(b.id)),
  rejaBuyurtma: async (b) => {
    const r: any = await R.rejaBuyurtma({ loyiha: Number(b.brend_id), davr: b.davr, bosh: b.bosh ? String(b.bosh) : null, izoh: String(b.izoh || ""), suhbat: b.suhbat ? String(b.suhbat) : null });
    if (!r.xato && !b.suhbat) r.suhbat = await M.loyihaChatiga(r.brend_id, `🗓 Opus ${r.davr === "hafta" ? "haftalik" : r.davr === "oy" ? "oylik" : "yillik"} rejani tuzyapti (#${r.agent_id}, ${r.bosh}…${r.oxir}). Tayyor bo'lgach shu yerda tasdiqlaysiz.`, r);
    return r;
  },
  rejaYoz: (b) => R.rejaYoz(b),
  rejaTasdiq: (b) => R.rejaTasdiq(Number(b.id), { bandlar: Array.isArray(b.bandlar) ? b.bandlar : null }),
  rejaHolat: (b) => R.rejaHolat(Number(b.id), String(b.holat || "")),
  maqsadYangila: (b) => R.maqsadYangila(Number(b.id), Number(b.i), Number(b.hozir)),
  rejaTahlil: async (b) => {
    const r: any = await R.rejaTahlil(Number(b.id), b.suhbat ? String(b.suhbat) : null);
    if (!r.xato && !b.suhbat) r.suhbat = await M.loyihaChatiga(r.brend_id, `📊 Opus reja #${r.reja_id} natijasini tahlil qilyapti (#${r.agent_id}).`, r);
    return r;
  },
  rejaTahlilYoz: (b) => R.rejaTahlilYoz(Number(b.id), String(b.tahlil || "")),
  // ---- Avtonom menejer ----
  menejer: () => M.holat(),
  notionYoz: (b) => N.notionYoz(Number(b.brend_id)),
  // Telegram fayllar guruhida har loyiha uchun mavzu (yo'q bo'lsa yaratadi)
  mavzularTayyorla: async () => {
    const l = await q(`select id, nom from brendlar order by id`);
    const out: any[] = [];
    for (const b of l) out.push({ id: b.id, nom: b.nom, mavzu: await loyihaMavzusi(b.id).catch((e) => (e as Error).message) });
    return { items: out };
  },
  // To'liq avtonom zanjirni davom ettirish (agent natijadan keyin chaqiradi; egasi ham)
  avtopilot: (b) => AP.davom({ majburiy: Boolean(b.majburiy) }),
  // Bosh menyu «Avtonom agent» paneli: loyihalar bo'yicha qilgani, maqsadlar, hozirgi ish, keyingi qadamlar, niyatlar
  agentPanel: async () => (await import("../lib/agentPanel")).panel(),
  // Boshqaruv (egasi qarori 2026-11-26): Jadval — har loyiha chastotasi/vaqti/yoq-o'ch; Sarf — AI kuch sarfi va limit bashorati
  jadval: async () => (await import("../lib/jadval")).holat(),
  jadvalYoz: async (b) => (await import("../lib/jadval")).yoz(b as any),
  jadvalHammasi: async (b) => (await import("../lib/jadval")).hammasi(b as any),
  jadvalKorib: async (b) => (await import("../lib/jadval")).korib(b as any),
  jadvalTatbiq: async (b) => (await import("../lib/jadval")).tatbiq(b as any),
  jadvalTurtki: async () => (await import("../lib/jadval")).turtki(),
  otishKorib: async () => (await import("../lib/otish")).korib(),
  sahnaSaqla: async (b) => (await import("../lib/sahna")).saqla(b as any),
  sahnaOl: async (b) => (await import("../lib/sahna")).ol(b as any),
  zanjirQayta: async (b) => (await import("../lib/avtopilot")).videoQaytaBuyurtma(Number((b as any).id)),
  otishTatbiq: async (b) => (await import("../lib/otish")).tatbiq(b as any),
  sarf: async (b) => (await import("../lib/sarf")).hisobot(b as any),
  limitYoz: async (b) => (await import("../lib/sarf")).limitYoz(b as any),
  limitOchir: async (b) => (await import("../lib/sarf")).limitOchir(b as any),
  sarfSozlama: async (b) => (await import("../lib/sarf")).sozlamaYoz(b as any),
  // Nazoratchi-operator huquqlari (egasi bergan, 2026-11-24): zanjir to'xtasa o'zi tuzatadi; har amal jurnalga va Telegram'ga yoziladi
  vazifaQayta: async (b) => (await import("../lib/operator")).vazifaQayta(b),
  vazifaBekor: async (b) => (await import("../lib/operator")).vazifaBekor(b),
  qaytaYasa: async (b) => (await import("../lib/operator")).qaytaYasa(b),
  loyihaPostlar: async (b) => (await import("../lib/operator")).loyihaPostlar(b),
  kalendarRoyxat: async (b) => (await import("../lib/operator")).kalendarRoyxat(b),
  kalendarQosh: async (b) => (await import("../lib/operator")).kalendarQosh(b),
  kalendarKochir: async (b) => (await import("../lib/operator")).kalendarKochir(b),
  kalendarYangila: async (b) => (await import("../lib/operator")).kalendarYangila(b),
  // Sinov rejimi (2026-11-30): tayyor videoning 2–3 hook varianti real tomoshabinda (Instagram Trial Reels / Reels, to'rda emas).
  // Boshlash va bekor qilish — faqat egasi (joylash tasdig'i); ro'yxat va tick — agentga ham ochiq.
  sinovBoshla: async (b) => (await import("../lib/sinov")).boshla(b as any),
  sinovRoyxat: async (b) => (await import("../lib/sinov")).royxat(b as any),
  sinovTekshir: async () => (await import("../lib/sinov")).tekshir(),
  sinovBekor: async (b) => (await import("../lib/sinov")).bekor(b as any),
  // Kalendar bandi uchun zanjirni oynani kutmasdan boshlash (nazoratchi/operator; himoyali — lib/operator.ts zanjirBoshla)
  zanjirBoshla: async (b) => (await import("../lib/operator")).zanjirBoshla(b),
  // O'chirish — faqat egasi ruxsati bilan (egasi qarori, 2026-11-25): agent so'rov yuboradi, egasi «Ha, o'chir» bosgandagina bajariladi.
  // Eski amallar (postOchir, kalendarOchir) ham endi so'rov bo'ladi — to'g'ridan-to'g'ri o'chirish yo'li yo'q.
  // Keyin ulangan akkaunt (masalan Instagram): joylangan videoni shu akkauntga ham chiqarish — faqat egasi tugmasi bilan
  yetishmaganAkk: async (b) => Z.yetishmagan(Number(b.id)),
  qoshimchaJoyla: async (b) => Z.qoshimchaJoyla({ agent_id: Number(b.id), vaqt: null, manba: "egasi" }),
  ochirishSorov: async (b) => (await import("../lib/ochirish")).sorov(b),
  postOchir: async (b) => (await import("../lib/ochirish")).sorov({ ...b, tur: "post", idlar: Array.isArray(b.idlar) ? b.idlar : [b.post_id] }),
  kalendarOchir: async (b) => (await import("../lib/ochirish")).sorov({ ...b, tur: "kalendar", idlar: Array.isArray(b.idlar) ? b.idlar : b.id ? [b.id] : undefined }),
  videoOchir: async (b) => (await import("../lib/ochirish")).sorov({ ...b, tur: "video", idlar: Array.isArray(b.idlar) ? b.idlar : [b.id] }),
  ochirishHolat: async (b) => (await import("../lib/ochirish")).holat(b),
  ochirishSorovlar: async (b) => (await import("../lib/ochirish")).royxat({ brend_id: b.brend_id ? Number(b.brend_id) : null, kun: Number(b.kun) || 3 }),
  ochirishQaror: async (b) => (await import("../lib/ochirish")).qaror(b.id, b.qaror, b.izoh),
  egasigaXabar: async (b) => (await import("../lib/operator")).egasigaXabar(b),
  tgKanal: async (b) => (await import("../lib/operator")).tgKanal(b),
  menejerIshga: (b) => M.ishla({ brend: b.brend_id ? Number(b.brend_id) : null, qolda: true }),
  loyihaTahlili: (b) => Z.loyihaTahlili(Number(b.brend_id), b.suhbat ? String(b.suhbat) : null),
  tahlilNatija: (b) => TS.natijalar(Number(b.kun) || 30, Boolean(b.yangila)),
  tahlilResurs: () => TS.resurslar(),
  loyihaStat: (b) => zernio.loyihaStat(Number(b.brend_id), Math.min(90, Math.max(7, Number(b.kun) || 28))),
  akkauntStat: async () => {
    const r = (await q(`select qiymat from agent_sozlama where kalit = 'akkaunt_kesh'`))[0];
    return { kesh: r?.qiymat ?? null };
  },

  // ----- Uslublar kutubxonasi va laboratoriya (ovoz, vizual, matn, ssenariy, montaj) -----
  uslublar: (b) => US.royxat(b.tur ? String(b.tur) : undefined),
  uslubSaqla: (b) => US.saqla(b.id ? Number(b.id) : null, b.x ?? {}),
  uslubArxiv: (b) => US.arxivla(Number(b.id)),
  // Nazoratchi agent: natija (agent), egasi vazifasini bajardi va to'xtatish taklifiga qaror (egasi)
  nazoratYoz: async (b) => (await import("../lib/nazorat")).yoz(b),
  // Nazoratchining «qulog'i»: Gemini ovozni tinglaydi / videoni ko'radi (kalit serverda; agent kichik faylni base64 bilan yuboradi)
  geminiTekshir: async (b) => (await import("../lib/geminiTekshir")).tekshir(b),
  // Nazoratchini hozir ishga tushirish (loyiha holati); bir loyihaga 6 soatda bir marta
  nazoratBuyurtma: async (b) => { const N = await import("../lib/nazorat"); const { qulf } = await import("../lib/avtopilot"); const id = Number(b.brend_id); if (!(await qulf(`nazorat_qolda_${id}`, 6))) return { xato: "Nazoratchi bu loyihani yaqinda tekshirgan — 6 soatdan keyin qayta urinib ko'ring" }; return { agent_id: await N.holatBuyurtma(id, "holat") }; },
  egasiVazifaBajarildi: async (b) => (await import("../lib/nazorat")).vazifaBajarildi(Number(b.id), Boolean(b.qaytar)),
  egasiQarori: async (b) => (await import("../lib/nazorat")).egasiQarori(Number(b.brend_id), String(b.qaror || "")),
  uslubNamuna: (b) => US.namunaQosh(Number(b.id), b.x ?? {}),
  uslubNamunaIzoh: (b) => US.namunaIzoh(Number(b.id), String(b.nid || ""), { izoh: b.izoh == null ? undefined : String(b.izoh).slice(0, 2000), baho: b.baho == null ? undefined : Math.max(0, Math.min(5, Number(b.baho))), ochir: Boolean(b.ochir) }),
  uslubQidir: (b) => US.uslubQidir({ soz: String(b.soz || ""), tur: String(b.tur || "") }),
  labMatn: (b) => US.labMatn({ uslub_id: Number(b.uslub_id), mavzu: String(b.mavzu || ""), soni: Number(b.soni) || 2, izoh: b.izoh ? String(b.izoh) : undefined }),
  labBuyurtma: (b) => US.labBuyurtma({ uslub_id: Number(b.uslub_id), tur: b.tur, matn: b.matn ? String(b.matn) : undefined, dvigatellar: Array.isArray(b.dvigatellar) ? b.dvigatellar.map(String) : undefined, izoh: b.izoh ? String(b.izoh) : undefined, suhbat: b.suhbat ? String(b.suhbat) : null }),
  labDvigatellar: async () => ({ items: US.OVOZ_DVIGATELLAR }),
  // Agent natijasi: laboratoriya namunasi (URL)
  labNamuna: (b) => US.namunaQosh(Number(b.uslub_id), { tur: String(b.tur || "audio"), url: b.url ? String(b.url) : undefined, matn: b.matn ? String(b.matn) : undefined, dvigatel: b.dvigatel, izoh_agent: b.izoh_agent }),
  loyihaUslublari: (b) => US.loyihaUslublari(Number(b.brend_id)),
  uslubBiriktir: (b) => US.biriktir(Number(b.brend_id), Number(b.uslub_id), Boolean(b.olib)),
  // To'liq avtonom loyihada agent uslubni o'zi almashtiradi (faqat egasi tasdiqlagan «tayyor» uslublar; sabab bilan, xotiraga yoziladi)
  avtoUslub: async (b) => { const r: any = await US.avtoUslub(b); if (r?.ok) await AP.xabarOchiq(`🎨 Avtopilot uslubni o'zgartirdi: ${r.ozgardi.join("; ")}\nSabab: ${String(b.sabab || "").slice(0, 300)}`, Number(b.brend_id)); return r; },

  // ----- montaj -----
  subtitr: (b) => subtitr(String(b.audio || "")),
  ovozlar: async () => ({ items: Object.entries(OVOZLAR).map(([id, nom]) => ({ id, nom })) }),
  ovozYasa: (b) => ovozYasa(String(b.matn || ""), String(b.ovoz || "Kore"), String(b.uslub || "")),
  ovozGemini: (b) => ovozGemini(String(b.matn || ""), String(b.ovoz || "Kore"), String(b.uslub || ""), String(b.model || "gemini-3.8-flash-tts")),
  studioInit: async () => ({ initData: studioInitData() }),
  studio: (b) => { const { amal, action, ...qolgan } = b; return studioAmal(String(amal || ""), qolgan); },
  montajlar: (b) => P.montajlar(b.brend_id ? Number(b.brend_id) : null),
  montaj: (b) => P.montaj(String(b.id)),
  montajSaqla: (b) => P.montajSaqla(b.id ? ID(b) : null, b.x ?? {}),
  montajOchir: (b) => P.montajOchir(ID(b)),

  // ----- Loyihalar (brendlar) va Zernio akkauntlari -----
  brendlar: async () => ({ items: await zernio.brendlar(), ranglar: zernio.RANGLAR, ochirish: await (await import("../lib/ochirish")).kutilmoqdaSoni().catch(() => 0) }),
  brendSaqla: (b) => zernio.brendSaqla(b.id ? Number(b.id) : null, { nom: b.nom, rang: b.rang, kalit: b.kalit, tavsif: b.tavsif, havolalar: b.havolalar }),
  // Agent natijasi (video, rasmli post) — joylash oynasi uchun
  vazifaOl: async (b) => {
    await zernio.jadval();
    const r = (await q(`select id, tur, holat, buyruq, loyiha, brend_id, natija, zanjir from agent_vazifalar where id = $1`, [Number(b.id)]))[0];
    if (!r) throw new Error("Vazifa topilmadi");
    const n = (r.natija ||= {});
    // Format: uzun → faqat YouTube; shorts → YouTube + Instagram
    r.format = formatOl(r.zanjir?.format) ?? formatOl(r.zanjir?.ssenariy?.format) ?? formatOl(n.format) ?? (/FORMAT: YouTube uzun/.test(String(r.buyruq || "")) ? "uzun" : null);
    r.sarlavha = n.sarlavha || r.zanjir?.ssenariy?.nom || null;
    delete r.zanjir;
    // Egasining /post fayli faqat Telegram'da — doimiy proksi havola (Zernio shu manzildan yuklab oladi)
    if (!n.toliq_url && !n.media_url && !(n.media_urls || []).length && n.tg_file_id) n.toliq_url = `${process.env.APP_URL || "https://personal-02.vercel.app"}${doimiyProksi(String(n.tg_file_id))}`;
    // Havolasiz asl matn: loyiha havolalari joylash oynasida tanlangan loyihaga qarab qo'shiladi
    if (r.tur === "post" && n.matn) n.caption = n.matn;
    // Zernio vaqtinchalik havolasi eskirgan bo'lsa — Telegram arxividagi doimiy nusxa
    const asosiy = n.toliq_url || n.media_url;
    if (asosiy && /\/temp\//.test(asosiy)) {
      const tirik = await fetch(asosiy, { headers: { Range: "bytes=0-0" }, signal: AbortSignal.timeout(6000) }).then((x) => x.ok).catch(() => false);
      if (!tirik) { if (n.arxiv) n.toliq_url = n.media_url = n.arxiv; else r.media_eskirgan = true; }
      else if (!n.arxiv) r.arxivlash_kerak = true;
    }
    return r;
  },
  // Vaqtinchalik videoni Telegram arxiviga saqlash (joylash oynasi orqa fonda chaqiradi; ≤ 20 MB — Telegram bot chegarasi)
  vazifaArxivla: async (b) => {
    const r = (await q(`select natija, brend_id from agent_vazifalar where id = $1`, [Number(b.id)]))[0];
    const n = r?.natija || {};
    const u = n.toliq_url || n.media_url;
    if (!u || n.arxiv) return { arxiv: n.arxiv || null };
    const f = await fetch(u, { signal: AbortSignal.timeout(60000) });
    if (!f.ok) throw new Error("Video havolasi ochilmadi");
    const blob = await f.blob();
    if (blob.size > 20 * 1024 * 1024) return { arxiv: null, sabab: "20 MB dan katta" };
    const a = await arxivgaMedia(blob, `agent_${Number(b.id)}.mp4`, "video", `🎬 Agent #${Number(b.id)}`, r?.brend_id ?? null);
    if (!a?.f) return { arxiv: null };
    const arxiv = `${process.env.APP_URL || "https://personal-02.vercel.app"}${doimiyProksi(a.f)}`;
    await q(`update agent_vazifalar set natija = coalesce(natija,'{}'::jsonb) || $2::jsonb where id = $1`, [Number(b.id), JSON.stringify({ arxiv })]);
    return { arxiv };
  },
  // Egasi joylash oynasida joylagach — vazifa yopiladi (bot va agent qayta joylamaydi)
  vazifaJoylandi: async (b) => {
    await zernio.jadval();
    // Qoralama — hali chiqmagan: vazifa «joylashni kutmoqda»da qoladi, qoralama ID saqlanadi
    if (b.holat === "qoralama") {
      await q(`update agent_vazifalar set brend_id = coalesce($2, brend_id), natija = coalesce(natija,'{}'::jsonb) || $3::jsonb, updated_at = now() where id = $1`,
        [Number(b.id), b.brend_id ? Number(b.brend_id) : null, JSON.stringify({ joylash: { brend_id: b.brend_id ?? null, holat: "qoralama", post_id: b.post_id ?? null, sana: new Date().toISOString() } })]);
      return { ok: true, qoralama: true };
    }
    const r = await q(`update agent_vazifalar set holat = 'joylandi', brend_id = coalesce($2, brend_id), natija = coalesce(natija,'{}'::jsonb) || $3::jsonb, updated_at = now() where id = $1 and holat in ('tasdiq','tasdiqlandi','bajarildi') returning id`,
      [Number(b.id), b.brend_id ? Number(b.brend_id) : null, JSON.stringify({ joylash: { brend_id: b.brend_id ?? null, holat: String(b.holat || "joylandi"), post_id: b.post_id ?? null, sana: new Date().toISOString() } })]);
    return { ok: r.length > 0 };
  },
  sinovOl: () => zernio.sinovOl(),
  brendUz: (b) => zernio.brendUz(Number(b.id)),
  brendOchir: (b) => zernio.brendOchir(Number(b.id)),
  brendArxiv: (b) => zernio.brendArxiv(Number(b.id), b.arxiv !== false),
  tozalashKorish: () => tozalashKorish(),
  tozalash: (b) => tozalash(b.tasdiq),
  studioBrend: (b) => P.studioBrend(Number(b.id), b.brend_id ? Number(b.brend_id) : null),
  zernioAkkauntlar: async (b) => ({ items: await zernio.akkauntlar(await brendTop(b)) }),
  zernioPresign: async (b) => {
    const nom = String(b.nom || "video.mp4").replace(/[^\w.\-]/g, "_").slice(0, 80);
    return zernio.presign(await brendTop(b), nom, String(b.turi || "video/mp4"), Number(b.hajm) || undefined);
  },
  // Joylash: faqat egasi ilovada tasdiqlash oynasida «Ha, joylash»ni bosganda (tasdiq: true) ishlaydi
  joylash: async (b) => {
    if (b.tasdiq !== true) throw new Error("Tasdiq kerak");
    const media = (Array.isArray(b.media) ? b.media : []).filter((m: any) => /^https:\/\//.test(m.url)).map((m: any) => ({ url: m.url, tur: m.tur === "image" ? "image" : "video" }));
    const akk = (Array.isArray(b.akkauntlar) ? b.akkauntlar : []).filter((a: any) => a.id && a.platforma);
    if (!akk.length) throw new Error("Akkaunt tanlanmagan");
    const brend = await brendTop(b);
    // Takror to'sig'i: shu fayl yoki o'xshash sarlavha/matn 3 kun ichida chiqqan yoki rejalangan bo'lsa — egasi qayta tasdiqlaydi (majburiy)
    if (!b.qoralama && b.majburiy !== true) {
      const t = await zernio.takrorPost(brend, { urls: media.map((m: any) => m.url), matnlar: akk.map((a: any) => ({ platforma: String(a.platforma), matn: a.platforma === "youtube" && b.sarlavha ? String(b.sarlavha) : String(b.matn || "") })) }).catch(() => null);
      if (t) throw new Error(`Takror: ${t}. Bir mavzu ikki marta chiqmasin — baribir joylash kerak bo'lsa, qayta tasdiqlang.`);
    }
    const r = await zernio.postYarat(brend, { matn: String(b.matn || ""), sarlavha: b.sarlavha ? String(b.sarlavha) : null, media, akkauntlar: akk, vaqt: b.vaqt || null, qoralama: Boolean(b.qoralama) });
    if (b.kontent_id) await P.kontentSaqla(P.uuid(b.kontent_id), { zernio_post_id: r.id, brend_id: brend, holat: b.qoralama ? "tayyor" : b.vaqt ? "rejalashtirildi" : "chiqdi", ...(media[0] ? { media_url: media[0].url } : {}) });
    // Shu video oldin qoralama qilingan bo'lsa — haqiqiy post chiqqach eski qoralama o'chiriladi
    if (!b.qoralama && b.eski_qoralama) await zernio.qoralamaOchir(brend, String(b.eski_qoralama)).catch(() => {});
    return r;
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST kerak" });
  const body = req.body ?? {};
  const nom = String(body.action || "");
  try {
    if (OCHIQ[nom]) return res.status(200).json(await OCHIQ[nom](body));
    if (!kim(req.headers)) return res.status(401).json({ error: "Kirish kerak", kirish: true });
    if (agentmi(req.headers) && ["jadvalYoz", "jadvalHammasi", "jadvalTatbiq", "limitYoz", "limitOchir", "sarfSozlama", "otishTatbiq", "tozalash", "tozalashKorish", "joylash", "studio", "studioInit", "aiTekshir", "ovozYasa", "xotiraOchir", "sozlamaYoz", "loyihaTahlili", "xotiraQosh", "rejaBuyurtma", "rejaTasdiq", "rejaHolat", "maqsadYangila", "rejaTahlil", "menejerIshga", "faylLoyiha", "brendSaqla", "brendUz", "brendOchir", "zernioPresign", "vazifaJoylandi", "ochir", "sahifaOchir", "kontentOchir", "montajOchir", "faylOchir", "kirishInit", "kodSora", "kodTekshir", "uslubArxiv", "uslubBiriktir", "uslubSaqla", "uslubNamunaIzoh", "labBuyurtma", "uslubQidir", "egasiVazifaBajarildi", "egasiQarori", "ochirishQaror", "qoshimchaJoyla", "sinovBoshla", "sinovBekor"].includes(nom)) return res.status(403).json({ error: "Agentga bu amal ruxsat etilmagan" });
    if (nom === "amallar") return res.status(200).json({ amallar: Object.keys(AMALLAR) });
    const amal = AMALLAR[nom];
    if (!amal) return res.status(400).json({ error: "Noma'lum amal" });
    return res.status(200).json(await amal(body));
  } catch (e) {
    console.error(nom, e);
    return res.status(500).json({ error: String((e as Error).message).slice(0, 300) });
  }
}
