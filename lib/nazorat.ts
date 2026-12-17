import { APP_URL } from "./url";
// NAZORATCHI agent (egasi qarori, 2026-11-23) — ishlab chiqaruvchi (avtopilot) agentdan mustaqil tekshiruvchi.
//  1) Video tekshiruvi — har to'liq avtonom video joylanishidan OLDIN: ssenariy, vizual, loyiha uslubi, qoidalar,
//     raqobatbardoshlik → ok (joylanadi) / qayta (izoh bilan 2 martagacha qayta yasaladi; ssenariy va ovoz saqlanadi) / rad (joylanmaydi).
//  2) Loyiha holati — birinchi marta darhol, keyin HAR KUNI (loyiha oynasida, 2026-11-26): o'sish, auditoriya, raqobatchilar (vizual/ovoz/ssenariy yo'nalishi),
//     ishlab chiqaruvchi sifati → davom / ozgartir (yangi kontent yo'nalishi) / toxtat (taklif).
//     ozgartir → ish darhol yangi yo'nalishda davom etadi (egasini kutmaydi); toxtat → faqat shu loyiha egasining qarorini kutadi.
//  4) Kunlik boshqaruv (2026-11-24): kalendar, postlar (demo o'chirish), qotgan ishlar, Telegram kanal va egasiga bitta hisobot.
//  3) Tekshiruv — egasi vazifalarni bajargach nazoratchi tekshiradi → davom: yangi yo'nalishda audit va reja, ish qayta boshlanadi.
import { q } from "./db";
import { keyingiQator } from "./xotira";
import * as Z from "./zanjir";
import * as zernio from "./zernio";
import * as US from "./uslubKutubxona";
import { tg, esc, ILOVA_URL } from "./telegram";
import { agentEta } from "./oqim";
import { ritmMatn } from "./ritm";
import { v3Qator, v3Ol } from "./uslubV3";
import * as M from "./mijoz";
import { OCHIRISH_HUQUQ } from "./ochirish";

const API = `${APP_URL}/api/os`;
const agentApi = (misol: string) => `curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" -d '${misol}'`;
const BILIM = (f: string) => `curl -s -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" "${APP_URL}/api/bilim?f=${f}"`;
const egasi = () => String(process.env.ALLOWED_CHAT_ID || "");
const ilova = (ekran: string) => `${ILOVA_URL.replace(/#.*$/, "")}#${ekran}`;
export const QARORLAR = ["ok", "qayta", "rad", "davom", "ozgartir", "toxtat"] as const;

let tayyor: Promise<void> | null = null;
export function jadval() {
  return (tayyor ||= (async () => {
    await q(`create table if not exists nazorat (id serial primary key, brend_id int not null, tur text not null, agent_id int, video_id int, baho int, qaror text,
             xulosa text, tafsilot jsonb, yonalish text, created_at timestamptz default now())`);
    await q(`create index if not exists nazorat_brend on nazorat (brend_id, tur, id desc)`);
    await q(`create table if not exists egasi_vazifa (id serial primary key, brend_id int not null, matn text not null, sabab text, muddat timestamptz,
             holat text not null default 'ochiq', nazorat_id int, created_at timestamptz default now(), bajarildi_at timestamptz)`);
  })().catch((e) => { tayyor = null; throw e; }));
}

async function tgXabar(matn: string, brend: number, tugma = true) {
  if (!egasi()) return;
  await tg("sendMessage", { chat_id: egasi(), text: matn.slice(0, 3900), parse_mode: "HTML", disable_web_page_preview: true,
    ...(tugma ? { reply_markup: { inline_keyboard: [[{ text: "🤖 Avtonom agent", web_app: { url: ilova(`/agent`) } }]] } } : {}) }).catch((e) => console.error("nazorat tg", e));
}

async function brend(id: number) { return (await q(`select id, nom, sozlama from brendlar where id = $1`, [id]))[0]; }
const kunlar = (s: any) => { const t = Date.parse(s?.pivot?.sana || s?.toliq_sana || ""); return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 864e5)) : null; };

// Nazoratchi huquqlari (egasi bergan, 2026-11-24): zanjir to'xtasa — egasiga vazifa bermasdan o'zi tuzatadi.
// Har amal faqat shu loyihaga tegadi, jurnalga va egasining Telegram'iga yoziladi.
export const HUQUQLAR = (bid: number) => `HUQUQLARING (egasi bergan — egasiga vazifa qilib berma, o'zing bajar):
- Holatni ko'rish: ${agentApi(`{"action":"agentPanel"}`)} (har loyiha: hozirgi ish, qilingan ishlar, kalendar, jurnal)
- Qotgan yoki xato ishni qayta ishga tushirish (aniq ko'rsatma bilan): ${agentApi(`{"action":"vazifaQayta","brend_id":${bid},"id":<vazifa>,"izoh":"nimani boshqacha qilsin"}`)}
- Vazifani bekor qilish; "yangi":true — shu kalendar bandi uchun boshqa yondashuvda yangi ssenariy: ${agentApi(`{"action":"vazifaBekor","brend_id":${bid},"id":<vazifa>,"sabab":"...","yangi":true}`)}
- Tayyor video yoki namunani qayta yasatish (kadr, uslub, ovoz, video): ${agentApi(`{"action":"qaytaYasa","brend_id":${bid},"id":<video yoki namuna>,"qism":["kadr"],"talab":"aniq ro'yxat"}`)}
- Loyiha postlari (post_id, havola, natija): ${agentApi(`{"action":"loyihaPostlar","brend_id":${bid}}`)}
- Kalendar: ${agentApi(`{"action":"kalendarRoyxat","brend_id":${bid}}`)} ; qo'shish ${agentApi(`{"action":"kalendarQosh","brend_id":${bid},"sana":"YYYY-MM-DD","vaqt":"HH:MM","nom":"mavzu","izoh":"nega","format":"shorts"}`)} ; ko'chirish ${agentApi(`{"action":"kalendarKochir","brend_id":${bid},"id":"<band>","sana":"YYYY-MM-DD","sabab":"..."}`)} ; mavzuni tuzatish (faqat boshlanmagan «goya» band; yo'nalishga mos kelmasa — o'chirish o'rniga) ${agentApi(`{"action":"kalendarYangila","brend_id":${bid},"id":"<band>","nom":"yangi mavzu","izoh":"nega","sabab":"..."}`)} ; olib tashlash — faqat pastdagi O'CHIRISH so'rovi bilan
- Telegram kanal nomi, tavsifi, rasmi: ${agentApi(`{"action":"tgKanal","brend_id":${bid},"kanal":"@username (faqat birinchi marta)","nom":"...","tavsif":"...","rasm_url":"https://..."}`)}
- Egasiga hisobot (Telegram, loyiha boshiga 30 daqiqada bitta): ${agentApi(`{"action":"egasigaXabar","brend_id":${bid},"matn":"..."}`)}
- Ulangan akkauntlar (Zernio): ${agentApi(`{"action":"zernioAkkauntlar","brend_id":${bid}}`)} — akkauntni ID bo'yicha solishtir: nik o'zgarsa ID o'zgarmaydi, jurnaldagi eski @nik muammo emas
Qoidalar: bitta muammoga bitta aniq amal; pul yoki kredit ishlatma; har amalingni NATIJA matnida sanab ber.
${OCHIRISH_HUQUQ(bid, "nazoratchi")}`;

const NAZORAT_YOZ = (bid: number, tur: string, extra = "") => agentApi(`{"action":"nazoratYoz","brend_id":${bid},"tur":"${tur}","agent_id":<shu vazifa id>${extra},"baho":<1-10>,"qaror":"<...>","xulosa":"<2-4 gap, oddiy tilda>","tafsilot":{...}}`);

// ---------------- 0) Bosqichli nazorat (to'liq avtonom, 2026-11-23): nazoratchi egasi o'rnida ----------------
const MEZON_KADR = `KADR MEZONLARI (har biriga 1–10 + bir jumla): matn — chiroyli, o'qiladi, o'lchami yetarli (Shorts: sarlavha ≥64 px, subtitr ≥48 px 1080 kenglikda), platforma tugmalari zonasida emas (yuqori 15%, pastki 25%); rang — uyg'un, kontrast, palitra kartaga mos; emotsiya — kadr his uyg'otadimi, hook kadri skrollni to'xtatadimi; nisha — loyiha nishasiga mos (qurilish — ishonchli va aniq; hikoya — sirli va kinematografik; multik — aniq, tushunarli 3D tushuntirish (bitta dunyo, kesishsiz kamera, kesim-reveal); til o'rganish — yorqin, o'qiladigan…); rasm — tasvir mazmunga mos, sifatli, siyqa stok yoki AI ko'rinishi yo'q (real media loyihada AI kadr taqiqlangan), odamlar odobli kiyimda, brend logotipi yo'q; kompozitsiya — fokus aniq, ortiqcha element yo'q; yangilik — oxirgi uslublardan aniq farq qiladi va shablon (eski test-01/kadr1 ko'rinishi) emas; trend — hozirgi nish trendiga mos; o'tishlar/kamera/effektlar — kartadagi reja harakatda qiziq ko'rinadimi (kadrdan ko'rinmaydi — rejani baholang).`;
const ESHIT = (fayl: string, til: string, miks = "") => `${BILIM("media-kit/eshit.py")} -o eshit.py ; (pip install -q faster-whisper || pip install -q --break-system-packages faster-whisper) ; python3 eshit.py --ovoz ${fayl} --matn matn.txt --til ${til}${miks ? ` --miks ${miks}` : ""} --json eshit.json`;
const tilKod = (t: unknown) => (/ingliz|engl|^en/i.test(String(t || "")) ? "en" : "uz");

// ---------------- Nazoratchi ichidagi bo'limlar (egasi qarori, 2026-11-24): ko'z, quloq, mijoz ----------------
// Alohida agent qo'shilmaydi — har bo'lim nazoratchi vazifasi ichida ishlaydi (vizual bo'lim — sub-agent bilan).
const KORISH = (fayl: string) => `${BILIM("media-kit/korish.py")} -o korish.py ; python3 korish.py ${fayl} kor`;
// Raqobatchi videosini ko'rish (2026-11-28, claude-video /watch g'oyasi): yt-dlp → hook.jpg, varaq_1.jpg, kesimlar, subtitr
const RAQOBAT = `${BILIM("media-kit/raqobat.py")} -o raqobat.py ; ${BILIM("media-kit/korish.py")} -o korish.py`;
// Gemini haqiqatan eshitadi (va videoni ko'radi): kalit serverda, agent kichik nusxani base64 bilan yuboradi
const GEMINI = (manba: string, rejim: "ovoz" | "video", til: string, loyiha: string) => {
  const kichik = rejim === "video" ? `ffmpeg -y -v error -i ${manba} -vf scale=-2:360 -r 24 -c:v libx264 -preset veryfast -crf 32 -c:a aac -b:a 48k -ac 1 g.mp4` : `ffmpeg -y -v error -i ${manba} -vn -ac 1 -c:a aac -b:a 48k g.m4a`;
  const f = rejim === "video" ? "g.mp4" : "g.m4a";
  return `${kichik} ; python3 -c "import base64,json,os;print(json.dumps({'action':'geminiTekshir','rejim':'${rejim}','mime':'${rejim === "video" ? "video/mp4" : "audio/mp4"}','til':'${til}','loyiha':'${String(loyiha).replace(/['"\\]/g, "")}','matn':open('matn.txt').read() if os.path.exists('matn.txt') else '','b64':base64.b64encode(open('${f}','rb').read()).decode()}))" > g.json ; curl -s -X POST ${API} -H "Authorization: Bearer agent:<STUDIYA_AGENT_KEY>" -H "Content-Type: application/json" --data @g.json`;
};
// 2026-12-14 (egasi: «Whisper'ga o'tkaz»): Gemini quloq 34 urinishdan 30 tasida limit/bandlik xatosi berdi — ovoz amalda tekshirilmasdi.
// Endi quloq faqat eshit.py: faster-whisper (mahalliy, bepul) transkript + soniyali xatolar (tushib qolgan, almashgan, takror, noaniq),
// hook_ovoz, temp, pauzalar, jonlilik (ohang), LUFS, musiqa/ovoz. GEMINI() buyrug'i saqlanadi, lekin nazorat bosqichlarida chaqirilmaydi.
const OVOZ_BOLIM = (eshitCmd: string, _manba: string, rejim: "ovoz" | "video", _til: string, _loyiha: string) => `OVOZ BO'LIMI (quloq) — Claude ovozni eshitmaydi; o'lchov eshit.py (faster-whisper, Gemini'siz — Gemini'ga so'rov YUBORMA):
   ${eshitCmd}
   eshit.json: "transkript", "xatolar" (soniyasi bilan: tushib_qolgan, almashgan, takror, noaniq), mezonlar: matn_mosligi, ovoz_xatolari, hook_ovoz, temp, pauzalar, jonlilik, balandlik${rejim === "video" ? ", musiqa_ovoz, miks_balandlik" : ""}.
   Qoida: eshit "umumiy":"xato" — ovoz o'tmaydi (qaysi mezon, soniya va aniq tuzatish bilan). "takror" yoki ssenariyda bor, lekin transkriptda butunlay yo'q gap — o'zing transkriptni matn.txt bilan solishtirib tasdiqla; tasdiqlansa qaytar. O'zbekchada Whisper zaif: yakka so'z farqi qaytarish sababi EMAS. faster-whisper o'rnatilmasa yoki modeli yuklanmasa — tafsilot.eshit.izoh ga "transkript yo'q: sabab" (qolgan raqamlar baribir hisoblanadi; bu qaytarish sababi emas).${rejim === "video" ? " Ovoz–tasvir mosligi va qotib qolgan joylarni vizual bo'lim (kesimlar.json, varaq) tekshiradi." : ""} Natija → tafsilot.eshit (umumiy + mezonlar + xatolar).`;
const VIZUAL_BOLIM = (kadrlar: string, uslub: string) => `VIZUAL BO'LIMI (ko'z) — ALOHIDA SUB-AGENT: Agent (Task) vositasi bo'lsa — general-purpose sub-agent ishga tushir va unga FAQAT ber: ${kadrlar}, loyiha uslubi (${uslub || "brendbuk §4: palitra, shriftlar"}), ssenariy sahnalari (vaqt · kadr tavsifi · ekrandagi yozuv) va pastdagi rubrika. U videoni kim yasaganini bilmaydi, rasmlarni Read bilan ko'radi va faqat vizualni baholaydi. Vosita bo'lmasa — shu bo'limni o'zing ALOHIDA qadam qilib, faqat rasmlarga qarab bajar.
   RUBRIKA (har biri 1–10 + bir jumla; muammo — soniyasi bilan):
   - ketma_ketlik: har 1.5–3 s da vizual o'zgarish; eng uzun kesimsiz bo'lak va qotgan bo'laklar (kesimlar.json) zerikarli joy yaratmaydimi; takror kadr yo'q; sahnalar tartibi hikoyani to'g'ri aytadi
   - matn: har yozuv telefonda o'qiladi (o'lcham, kontrast, fon), xavfsiz zonada (qizil chiziqlar orasida), imlo va tutuq belgisi ‘ to'g'ri, bir kadrda ortiqcha matn yo'q
   - rang: palitra loyiha uslubiga mos va uyg'un, kadrlar orasida rang sakramaydi, real surat ranglari tabiiy
   - rasm_mavzu: har kadr shu soniyadagi gapga mos (noto'g'ri predmet, boshqa mamlakat, eskirgan narsa yo'q); sifat — xira, cho'zilgan, piksel, watermark, logotip yo'q; real loyihada AI ko'rinishli kadr yo'q; odamlar yopiq kiyimda
   - hook: 0–1 s kadri skrollni to'xtatadimi, nima haqida ekani darhol tushunarlimi
   - muqova (bo'lsa): kichik o'lchamda o'qiladi, aldamchi emas, 3:4 to'r qirqimida asosiy narsa qoladi; ikkita bo'lsa — qaysi biri kuchliroq (Instagram uchun); videoning 0–0.5 s da muqova A turibdimi (YouTube muqovani videodan oladi) va hook kadriga silliq o'tadimi
   Sub-agent javobi — JSON: {"ketma_ketlik":{"baho":7,"izoh":""},"matn":{},"rang":{},"rasm_mavzu":{},"hook":{},"muqova":{"baho":0,"tanlov":"a|b","izoh":""},"eng_yomon_3":["12.0s: ..."]} → tafsilot.vizual. Biror band ≤ 5 — o'sha qism qaytariladi (aniq soniya va talab bilan).`;
const MIJOZ_BOLIM = (pq: string, nima: string) => pq ? `TOMOSHABIN BO'LIMI — ${pq}
   ${nima} — mijoz ko'zi bilan: birinchi soniyada to'xtadimi, qaysi soniyada ketardi va nega, nima his qildi (qiziqish, zerikish, ishonmaslik, kulgi), nimani tushunmadi, ulashadimi / saqlaydimi / obuna bo'ladimi. 2–4 gap, MIJOZNING O'Z TILIDA, birinchi shaxsda + baho 1–10 → tafsilot.mijoz {"fikr":"…","baho":7,"ketardi_s":null,"ulashadi":false,"saqlaydi":false,"obuna":false}. Mijoz «0–2 s da ketaman» desa — hook qaytariladi. Bu simulyatsiya — hech qayerda «mijoz fikri» deb e'lon qilinmaydi.` : "";

export async function ssenariyTekshiruvBuyurtma(vid: number, suhbat: string | null) {
  await jadval();
  const v = (await q(`select id, brend_id, kontent_id, natija, zanjir from agent_vazifalar where id = $1`, [vid]))[0];
  if (!v) throw new Error("Ssenariy topilmadi");
  const b = await brend(v.brend_id);
  const s = b?.sozlama || {};
  const sl: any[] = Array.isArray(v.natija?.ssenariylar) ? v.natija.ssenariylar : [];
  const kq = await keyingiQator(v.brend_id);
  const mf = await M.oxirgiFikrlar(v.brend_id);
  const buyruq = `Studiya OS chatidan NAZORAT SSENARIY: «${String(v.zanjir?.mavzu || sl[0]?.nom || `#${v.id}`).slice(0, 100)}» (ssenariy #${v.id})
Loyiha: ${b?.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHI: egasi o'rnida ssenariyni tanlaysan. Ishlab chiqaruvchidan MUSTAQILSAN; uning "tavsiya"si — faqat fikr.
${s.pivot?.yonalish ? `Loyiha yo'nalishi (oxirgi qaror): ${String(s.pivot.yonalish).slice(0, 400)}\n` : ""}Ishlab chiqaruvchi tavsiyasi: ${v.natija?.tavsiya ?? "?"}-variant.
${kq ? `${kq}NAZORAT: tanlangan variant shu tuzatishni bajaradimi — bajarmasa, tuzatishni talab qil.\n` : ""}
${sl.map((x, i) => `\n### ${i + 1}. ${x.nom}\nTur: ${x.tur || "?"} · format: ${x.format || "?"} · ~${x.uzunlik || "?"} s · til: ${x.til || "?"}\nHook: ${String(x.hook || "").slice(0, 300)}\nABT: ${String(x.abt || "yo'q").slice(0, 300)}\nKashfiyot: ${String(x.kashfiyot || "yo'q").slice(0, 300)}\nRaqamlar: ${JSON.stringify(x.raqamlar || []).slice(0, 400)}\nBir jumla (ishlab chiqaruvchi): ${String(x.bir_jumla || "yo'q").slice(0, 120)} · Foyda: ${String(x.foyda || "yo'q").slice(0, 200)}\nMaqsad: ${String(x.maqsad || "").slice(0, 300)}\nUslub g'oyasi: ${String(x.uslub_goya || x.uslub || "").slice(0, 300)}\nXavf: ${String(x.xavf || "").slice(0, 200)}\n${String(x.matn || "").slice(0, 3500)}`).join("\n")}

Loyiha bilimi: ${BILIM(`loyihalar/${s.bilim || ""}/README.md`)} ; brendbuk (yo'nalish, AUDITORIYA savollari, ustunlar): ${BILIM(`loyihalar/${s.bilim || ""}/brendbuk.md`)}
${M.mijozQator(s.bilim, b?.nom) ? `\n${M.mijozQator(s.bilim, b?.nom)}` : ""}${mf ? `\n${mf}` : ""}

SSENARIY HUNARI v4 (2026-11-30, v3 ustiga): ${BILIM("ssenariy-v4.md")} — §10 tekshiruv ro'yxati (12 savol) bo'yicha har variantni o'zing tekshir va tafsilot.baholar[].v4 = «ha» soni yoz; < 10 — "qayta". Ayniqsa: javob hookda berilganmi (yo'q bo'lishi kerak), bitlar orasida «va keyin» bormi, ovoz_rejasi har qatorga yozilganmi, yechim bormi, oxiri birinchi savolga qaytadimi.
SSENARIY STANDARTI v3 (2026-11-30, o'zbek 3D formulasi; v2 qoidalari ichida) — o'lchov shu: ${BILIM("ssenariy-v3.md")} (§0 dalil va hit turlari, §2 taqiqlar, §5 baho jadvali, §6 loyiha, §7 nazoratchi tartibi); talab kartalari: ${BILIM("loyihalar/talab-kartalari.md")}. Ishlab chiqaruvchining "oz_baho" siga ISHONMA — o'zing bahola. Avtomatik «qayta»: ovozda dars yorliqlari («Xato:», «Qoida:», «Narx:», «Bilasizmi?»), hamma biladigan maslahat, bolalarcha ohang, hook = javob, manbasiz raqam/narx/norma; MAVZU brendbukdagi auditoriya savoli emas (masalan Texnika — buyum tanlash o'rniga oshxona geometriyasi); asosiy dalil MAVHUM hosila birlikda (yiliga km yurish, qadam, umr bo'yi soat); sahna hayotda bo'lmaydigan joylashuvga qurilgan (buyum o'z xonasidan tashqarida). Ishlab chiqaruvchi ssenariy-v3 dagi MISOLNI yoki raqobatchi videosining sarlavha/hook/gapini ko'chirgan bo'lsa — «qayta». v3 §0: variantda "dalil" kamida 2 ta mustaqil dalil (yoki talab kartasi raqami, masalan T-1) bo'lmasa — «qayta» (mavzu almashadi); mavzu kuchsiz turda (mashhur bino tarixi, xorij qiziqishi, quruq ogohlantirish, alohida qoida/ball fakti) bo'lsa — aniqlik va foyda ≤ 6. v3 9-qoida: Texnika, Qurilish, Multik variantida ichki ko'rinish/kesim ("ichi") yo'q bo'lsa — tafsilot.tuzatish ga «qaysi kesim ko'rsatilsin» yoz. Uzunlik loyiha formatidan (v3 §6) uzoq yoki Shorts 60 s dan uzun bo'lsa — tuzatish.
VAZIFA — TOMOSHABIN KO'ZI BILAN (shu nish auditoriyasi, telefonda skroll qilayotgan odam):
0. MIJOZ har variantning hookini va birinchi 2 sahnasini o'qiydi: bir jumla, o'z tilida — to'xtadimi yoki skroll qildimi va nega (tafsilot.baholar[].mijoz). Mijoz «skroll qilaman» degan hook 7 dan yuqori baholanmaydi.
0b. TUSHUNARLILIK (ssenariy-v3 8-qoida) — har variant uchun O'ZING yoz: bir_jumla («bu video nima haqida» — ≤ 10 so'z) va foyda (ko'rgan odam ertaga nimani boshqacha qiladi — 1 jumla) → tafsilot.baholar[].bir_jumla, .foyda. Yoza olmasang, mavzu brendbuk auditoriyasining o'z savoli bo'lmasa yoki matnni bir o'qishda tushunib bo'lmasa — variant aniqlik va nisha bo'yicha 6 dan yuqori baholanmaydi (bunday variant tanlanmaydi).
1. Har variantni bahola (1–10): hook (birinchi 2 s skrollni to'xtatadimi), aniqlik (bir o'qishda tushuniladimi), ushlab qolish (o'rtada zerikarli joy bormi), yakun (ulashish/saqlashga arziydimi), nisha va yo'nalishga moslik, faktlar va huquqiy xavf, yangilik (oxirgi videolarni takrorlamaydi).
1b. ssenariy-v3 §5: har variant uchun {"hook","kashfiyot","aniqlik","ziddiyat","foyda","kattalar"} (1–10) — tafsilot.baholar[].v2 ga yoz. Daraja o'lchovi — ${BILIM("ssenariy-oltin.md")} (oltin namunalar): undan zaif variant (mexanizm ko'rinmaydi, «lekin» burilishi yo'q, qoida yoki A/B/C test yo'q, gaplar uzun) — «qayta». O'tish chegarasi: hook ≥ 8, foyda ≥ 8 (FOYDA BIRINCHI, egasi 2026-12-01: tomoshabin aniq bilim/ko'nikma/qaror yoki do'stga aytadigan fakt oladi va qachon ishlatishi aniq; «qiziq, lekin kerak emas» — foyda ≤ 5), kashfiyot ≥ 7, kattalar ≥ 8, qolganlari ≥ 7.
2. Qaror: "ok" — eng yaxshisi ssenariy-v3 chegarasidan o'tadi va umumiy ≥7: tafsilot.raqam = tanlangan variant, tafsilot.tuzatish — videogacha matnda tuzatiladigan aniq narsalar (masalan hook qisqartirilsin, 3-sahna olib tashlansin); "qayta" — hech biri 7 ga yetmaydi: tafsilot.tuzatish — yangi variantlar uchun aniq talablar.
   ${NAZORAT_YOZ(v.brend_id, "ssenariy", `,"video_id":${v.id}`)}
   tafsilot: {"raqam":1,"baholar":[{"raqam":1,"hook":8,"aniqlik":7,"ushlab_qolish":7,"yakun":6,"nisha":8,"xavf":"…","yangilik":7,"mijoz":"…","bir_jumla":"…","foyda":"…"}],"tuzatish":["…"]}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Qaror\\n...\\n### Baholar\\n...","qisqa":"Qaror, tanlangan variant va bir jumla sabab","takliflar":[]}
Keyin: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)`;
  return Z.navbat({ tur: "tahlil", bosqich: "nazorat_ssenariy", buyruq, brend: v.brend_id, rejim: "toliq", suhbat, ota: v.id, kontent: v.kontent_id, taxmin: 8, zanjir: { ssenariy_id: v.id } });
}

// KADR DARVOZASI tekshiruvi (egasi 2026-11-26): 1-tur — 30 kadrning HAMMASI qoidalar bo'yicha, kamchiliklar BIR MARTADA
// to'liq ro'yxat (kadr raqami bilan). Keyingi tur — FAQAT tuzatilgan kadrlar; yangi did talabi qo'shilmaydi. Ovoz 1-turda.
async function kadrTekshiruv(x: { v: any; b: any; s: any; n: any; ss: any; til: string; mf: string; suhbat: string | null }) {
  const { v, b, s, n, ss, til } = x;
  const tur = Number(v.zanjir?.kadr_tur || 0);
  const kadrlar: any[] = Array.isArray(n.kadrlar) ? n.kadrlar : [];
  const tuzat: any[] = Array.isArray(v.zanjir?.tuzat) ? v.zanjir.tuzat : [];
  const usl = v3Ol(s.bilim, b?.nom);
  const umumiy = `${v3Qator(s.bilim, b?.nom)}
Loyiha brendbuki: ${BILIM(`loyihalar/${s.bilim || ""}/brendbuk.md`)} ; qoidalar: ${BILIM("qoidalar.md")}`;
  const tekshirQoida = `KADR QOIDALARI (har kadr): (1) matn obyekt/yuzni to'smaydi — sarlavha 288–620 px, asosiy obyekt 640–1430 px da butun, pastki 480 px bo'sh (varaqdagi qizil chiziqlar); (2) yozuv o'qiladi (≥ 44 px, kontrast); (3) obyekt kesilmagan, kadr markazi aniq; (4) raqam/fakt/norma to'g'ri va ssenariyga mos; (5) loyihaning tasdiqlangan uslubi (palitra, shrift, kit); (6) logotip yo'q, odamlar yopiq kiyimda; (7) hook (#1–#2) skrollni to'xtatadi; (8) ketma-ket kadrlar mantiqan davom etadi (bir xil kadr 3 s dan oshmaydi); (9) REALIZM VA TUSHUNARLILIK: obyekt hayotdagidek joyda va holatda (masalan muzlatgich oshxonada — yo'lakda, xonadan tashqarida EMAS), asosiy obyekt katta va tanib olinadi, kadrda ≤ 3 raqam, ekranda hisob formulasi yo'q, ovozsiz ko'rgan odam kadr nima haqida ekanini tushunadi.`;
  const buyruq = tur > 0 ? `Studiya OS chatidan NAZORAT KADR (${tur}-tur): «${String(ss.nom || `#${v.id}`).slice(0, 100)}» (kadrlar #${v.id})
Loyiha: ${b?.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHI. Oldingi turda quyidagi kadrlarni qaytargansan; ishlab chiqaruvchi FAQAT shularni tuzatdi.
SENING TALABLARING:
${tuzat.map((t: any) => `#${t.n}: ${String(t.muammo || "").slice(0, 200)} → ${String(t.tuzatish || "").slice(0, 200)}`).join("\n")}
TUZATILGAN KADRLAR: ${kadrlar.map((k: any) => `#${k.n}@${k.t}s ${k.url}`).join(" , ")}
Varaq: ${n.varaq_url || (n.media_urls || [])[0] || "?"} ; tuzatildi (ishlab chiqaruvchi): ${JSON.stringify(n.tuzatildi || []).slice(0, 800)}
QOIDA: faqat shu kadrlarni tekshir — talab bajarildimi va kadrda QOIDA buzilishi (pastdagi 1–6) yo'qmi. Yangi did talabi QO'SHMA (keyingi videoga saboq sifatida tafsilot.keyingi ga yoz).
${tekshirQoida}
Qaror: "ok" — talablar bajarilgan (yoki qolgani mayda); "qayta" — faqat bajarilmagan talab yoki qoida buzilishi bor kadrlar (tafsilot.kadrlar — faqat ular). ${tur >= 2 ? "BU OXIRGI TUR: qoida buzilmagan bo'lsa — \"ok\" ber (qolgan mayda kamchilik — tafsilot.keyingi)." : ""}
   ${NAZORAT_YOZ(v.brend_id, "namuna", `,"video_id":${v.id}`)}
   tafsilot: {"kadrlar":[{"n":7,"t":6.5,"muammo":"…","tuzatish":"…"}],"bajarildi":[{"n":3,"ok":true}],"keyingi":["…"]}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Qaror\\n…","qisqa":"Qaror, 1 jumla","takliflar":[]}
Keyin: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy)

${umumiy}` : `Studiya OS chatidan NAZORAT KADRLAR: «${String(ss.nom || `#${v.id}`).slice(0, 100)}» (kadrlar #${v.id})
Loyiha: ${b?.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHI (egasi o'rnida). Video hali render qilinmagan: ishlab chiqaruvchi har soniyadan bitta kadr berdi. Sen o'tkazsang — video AYNAN shu sahnadan render qilinadi va keyin faqat harakat tekshiriladi. Shuning uchun HAMMA kadr kamchiligini HOZIR, BIR MARTADA top.

VARAQ (raqamli, qizil chiziq — matn zonasi): ${n.varaq_url || (n.media_urls || [])[0] || "?"}
KADRLAR (${kadrlar.length}): ${kadrlar.map((k: any) => `#${k.n}@${k.t}s ${k.url}`).join(" , ").slice(0, 6000)}
OVOZ (MP4): ${n.ovoz_url || "yo'q"} · eshit.py (ishlab chiqaruvchi): ${JSON.stringify(n.eshit || {}).slice(0, 600)}
SSENARIY «${ss.nom || "?"}» — hook: ${String(ss.hook || "").slice(0, 300)}
${String(ss.matn || "").slice(0, 3000)}
${umumiy}${x.mf ? `\n${x.mf}` : ""}

QADAMLAR:
0. AVVAL BUTUN VARAQNI ketma-ket ko'r va o'zing yoz: «bu video nima haqida» (≤ 10 so'z) → tafsilot.bir_jumla. Yoza olmasang, javob brendbukdagi auditoriya savoliga (yo'nalishga) mos kelmasa yoki sahna hayotda bo'lmaydigan joylashuvga qurilgan bo'lsa — qaror «rad» (sabab: mavzu/tushunarlilik — buni kadr tuzatish tuzatmaydi; tokenni tejash uchun tuzatish turlariga kirma).
1. Varaqni va kerakli kadrlarni yukla (curl -L). Namuna kadrlar (uslub) bilan solishtir.
2. ${VIZUAL_BOLIM("varaq.jpg va har bir kadr (kNN.jpg) — kadr raqami bilan baholash", usl?.qisqa || "")}
3. ${tekshirQoida}
4. ${OVOZ_BOLIM(ESHIT("ovoz.wav", til), "ovoz.mp4", "ovoz", til, String(b?.nom || ""))}
   Tayyorlash: curl -L -o ovoz.mp4 "<ovoz>" ; ffmpeg -y -v error -i ovoz.mp4 -vn -ac 1 -ar 48000 ovoz.wav ; hikoyachi matni → matn.txt.
5. Qaror: "ok" — qoida buzilgan kadr yo'q va ovozda "xato" yo'q; "qayta" — tafsilot.kadrlar: FAQAT tuzatilishi kerak bo'lgan kadrlar (raqam, vaqt, muammo, aniq tuzatish: «sarlavha 2 qatorga, 56 px», «kamera 15% uzoqroq — muzlatgich kesilgan»), kerak bo'lsa tafsilot.qism: ["ovoz"] va tafsilot.ovoz_tuzatish; HAMMASI shu ro'yxatda — keyingi turda yangi talab qo'shilmaydi. "rad" — faqat tuzatib bo'lmaydigan qoida buzilishi (noto'g'ri mavzu/fakt butun ssenariyda).
   ${NAZORAT_YOZ(v.brend_id, "namuna", `,"video_id":${v.id}`)}
   tafsilot: {"bir_jumla":"…","kadrlar":[{"n":7,"t":6.5,"muammo":"…","tuzatish":"…"}],"qism":[],"ovoz":{"umumiy":"ok|ogoh|xato|tekshirilmadi","izoh":"…"},"vizual":{…},"keyingi":["…"]}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Qaror\\n…\\n### Kadrlar\\n…\\n### Ovoz\\n…","qisqa":"Qaror, qaytgan kadrlar soni","takliflar":[]}
Keyin: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy)`;
  return Z.navbat({ tur: "tahlil", bosqich: "nazorat_namuna", buyruq, brend: v.brend_id, rejim: "toliq", suhbat: x.suhbat, ota: v.id, kontent: v.kontent_id, taxmin: tur > 0 ? 6 : 12, zanjir: { namuna_id: v.id, kadr_tur: tur } });
}

export async function namunaTekshiruvBuyurtma(vid: number, suhbat: string | null) {
  await jadval();
  const v = (await q(`select id, brend_id, kontent_id, natija, zanjir from agent_vazifalar where id = $1`, [vid]))[0];
  if (!v) throw new Error("Namuna topilmadi");
  const b = await brend(v.brend_id);
  const s = b?.sozlama || {};
  const n = v.natija || {}, ss = v.zanjir?.ssenariy || {};
  const oldin = await q(`select natija->'uslub_karta'->>'nom' nom, natija->'uslub_karta'->>'goya' goya, natija->'media_urls'->>0 kadr from agent_vazifalar
                         where brend_id = $1 and bosqich = 'namuna' and id <> $2 and natija ? 'uslub_karta' order by id desc limit 5`, [v.brend_id, v.id]).catch(() => []);
  const til = tilKod(ss.til);
  const mf = await M.oxirgiFikrlar(v.brend_id);
  const usl = v3Ol(s.bilim, b?.nom);
  if (v.zanjir?.kadr_rejim) return kadrTekshiruv({ v, b, s, n, ss, til, mf, suhbat });
  const buyruq = `Studiya OS chatidan NAZORAT NAMUNA: «${String(ss.nom || `#${v.id}`).slice(0, 100)}» (namuna #${v.id})
Loyiha: ${b?.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHI: egasi o'rnida uslub, 2 ta kadr va ovozni tekshirasan. Sen ruxsat bermasang video yig'ilmaydi. Talabchan bo'l: «shablon», zerikarli yoki arzon ko'rinish — qaytariladi.

USLUB KARTASI: ${JSON.stringify(n.uslub_karta || {}).slice(0, 3000)}
KADRLAR: ${(n.media_urls || []).join(" , ") || "yo'q"}
OVOZ (MP4 ichida): ${n.ovoz_url || "yo'q"}
Ishlab chiqaruvchining eshit.py natijasi: ${JSON.stringify(n.eshit || {}).slice(0, 800)}
${v3Qator(s.bilim, b?.nom) ? `${v3Qator(s.bilim, b?.nom)}\nTEKSHIR: kadrlar shu tasdiqlangan uslubda (palitra, shriftlar, grafik elementlar namuna kadrlardagidek) — mos bo'lmasa «qayta» (qism: uslub/kadr). «yangilik» mezoni = kompozitsiya va texnika oxirgi videolardan farq qiladi; brend tili esa bir xil bo'lishi SHART.\n` : ""}OLDINGI USLUBLAR (${v3Qator(s.bilim, b?.nom) ? "kompozitsiya takrorlanmasin" : "yangisi bulardan farq qilsin"}): ${oldin.length ? oldin.map((x: any) => `«${x.nom}» — ${String(x.goya || "").slice(0, 100)}${x.kadr ? ` (${x.kadr})` : ""}`).join(" | ") : "yo'q"}
SSENARIY «${ss.nom || "?"}» — hook: ${String(ss.hook || "").slice(0, 300)}
${String(ss.matn || "").slice(0, 3000)}

Loyiha bilimi: ${BILIM(`loyihalar/${s.bilim || ""}/brendbuk.md`)}${mf ? `\n${mf}` : ""}

QADAMLAR:
1. Kadrlarni yukla (curl -L -o kadr1.png …). Kerak bo'lsa oldingi uslublar kadrlarini ham yukla — takror emasligini solishtirish uchun.
2. ${VIZUAL_BOLIM("kadr1.png va kadr2.png (hook + asosiy sahna; oldingi uslublar kadrlari — faqat solishtirish uchun)", usl?.qisqa || "")}
   Qo'shimcha (o'zing, sub-agent javobidan keyin): ${MEZON_KADR}
3. ${OVOZ_BOLIM(ESHIT("ovoz.wav", til), "ovoz.mp4", "ovoz", til, String(b?.nom || ""))}
   Tayyorlash: curl -L -o ovoz.mp4 "<ovoz>" ; ffmpeg -y -v error -i ovoz.mp4 -vn -ac 1 -ar 48000 ovoz.wav ; ssenariydagi hikoyachi matni → matn.txt.
   Mezonlar: matn mosligi (so'z tushib qolmagan), temp, pauzalar (boshida jimlik yo'q, gaplar orasida tabiiy pauza), jonlilik (ohang o'zgaradi, robot emas), balandlik, kartadagi "ovoz" g'oyasi nishaga mosligi. Ikkala o'lchov ham ishlamasa — tafsilot.ovoz.izoh ga "tekshirilmadi: sabab" (bu qaytarish sababi emas).
4. Qaror: "ok" — har kadr mezoni ≥6, o'rtacha ≥7.5, vizual bo'limda ≤5 band yo'q, ovozda "xato" yo'q (eshit.py ham, Gemini ham); "qayta" — aniq nima tuzatilishi (tafsilot.qism: qaysi qismlar qayta yasaladi — "uslub" | "kadr" | "ovoz"; o'tganlari saqlanadi; tafsilot.tuzatish — aniq ro'yxat: "sarlavha 2x katta", "palitra loyqa — kontrast", "ovoz tezligi 0.9 ga" …); "rad" — faqat qoida buzilgan bo'lsa (AI kadr real loyihada, logotip, odobsiz kiyim).
   ${NAZORAT_YOZ(v.brend_id, "namuna", `,"video_id":${v.id}`)}
   tafsilot: {"kadr":[{"n":1,"matn":8,"rang":7,"emotsiya":7,"nisha":8,"rasm":7,"kompozitsiya":7,"yangilik":8,"trend":7,"harakat_reja":7,"izoh":"…"}],"vizual":{…sub-agent JSON},"ovoz":{"umumiy":"ok|ogoh|xato|tekshirilmadi","temp":2.6,"jonlilik":2.4,"izoh":"…"},"gemini":{…},"qism":["kadr"],"tuzatish":["…"]}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Qaror\\n...\\n### Kadrlar\\n...\\n### Ovoz\\n...","qisqa":"Qaror, baho, bir jumla","takliflar":[]}
Keyin: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)`;
  return Z.navbat({ tur: "tahlil", bosqich: "nazorat_namuna", buyruq, brend: v.brend_id, rejim: "toliq", suhbat, ota: v.id, kontent: v.kontent_id, taxmin: 12, zanjir: { namuna_id: v.id } });
}

// ---------------- 1) Video tekshiruvi ----------------
export async function videoTekshiruvBuyurtma(vid: number, suhbat: string | null) {
  await jadval();
  const v = (await q(`select id, brend_id, kontent_id, ota_id, natija, zanjir from agent_vazifalar where id = $1`, [vid]))[0];
  if (!v) throw new Error("Video topilmadi");
  const b = await brend(v.brend_id);
  const n = v.natija || {}, ss = v.zanjir?.ssenariy || {};
  const papka = b?.sozlama?.bilim || "";
  const usl = await US.kontekstQator(v.brend_id).catch(() => "");
  const kq = await keyingiQator(v.brend_id);
  const mf = await M.oxirgiFikrlar(v.brend_id);
  const pq = M.mijozQator(papka, b?.nom);
  const til = tilKod(ss.til);
  const muq: string[] = (Array.isArray(n.muqovalar) ? n.muqovalar : [n.muqova]).filter(Boolean).map(String).slice(0, 3);
  // Qayta tekshiruv noldan boshlanmaydi: nazoratchi o'zining oldingi talablarini ko'radi (aks holda har safar YANGI kamchilik topib, video 6/10 da aylanib qolardi — 2026-11-25, #201→#203→#205)
  const oldT: string[] = Array.isArray(v.zanjir?.talablar) ? v.zanjir.talablar.map(String) : [];
  const urinish = Number(v.zanjir?.qayta_soni || 0) + 1;
  const qaytaBlok = oldT.length
    ? `\nBU — ${urinish}-URINISH. OLDINGI TEKSHIRUVLARDAGI TALABLARING (videochi shularni tuzatishi kerak edi):\n${oldT.map((t, i) => `${i + 1}. ${t}`).join("\n").slice(0, 3000)}\nQAYTA TEKSHIRUV QOIDASI: avval shu talablarning har biri bajarilganini kadrlar varag'ida tekshir (tafsilot.oldingi: [{"talab":"…","bajarildi":true}]). Hammasi bajarilgan va QOIDA BUZILISHI (matn tugmalar ostida yoki o'qilmaydi, noto'g'ri fakt/norma, ovoz nuqsoni, logotip, kiyim, 3 s dan uzun qotgan kadr) qolmagan bo'lsa — qaror "ok" (bu holda baho 6 ham yetarli). Yangi topilgan mayda yoki did masalalarini tafsilot.keyingi ga yoz — ular keyingi videoga saboq, QAYTARISH SABABI EMAS. Faqat bajarilmagan eski talab yoki qoida buzilishi uchun "qayta".\n`
    : `\nBIRINCHI TEKSHIRUV: tafsilot.tuzatish — TO'LIQ ro'yxat (hamma kamchilik birdan, muhimligi tartibida, har biri aniq soniya va o'lcham bilan). Keyingi tekshiruvda yangi mayda talab qo'shilmaydi — faqat shu ro'yxat va qoida buzilishi tekshiriladi.\n`;
  const harakat = Array.isArray(v.zanjir?.namuna?.kadrlar) && v.zanjir.namuna.kadrlar.length > 0;
  const harakatBlok = harakat ? `\nHARAKAT TEKSHIRUVI (kadr darvozasi o'tgan): ${v.zanjir.namuna.kadrlar.length} ta kadr sen tomondan ALLAQACHON tasdiqlangan — kadr mazmunini (matn joyi, kompozitsiya, rang, did) QAYTA BAHOLAMA. Faqat: (1) render tasdiqlangan kadrlarga mosmi (3 ta kadrni solishtir: ${v.zanjir.namuna.kadrlar.slice(0, 1).concat(v.zanjir.namuna.kadrlar.slice(-1)).map((k: any) => `#${k.n}@${k.t}s ${k.url}`).join(" , ")}); (2) kamera harakati silliqmi — sakrash, titrash, keskin tezlanish yo'q; (3) ketma-ketlik va o'tishlar; (4) qotgan joy (kor/kesimlar.json, > 3 s) yo'q; (5) ovoz–tasvir mosligi (gap aytilganda o'sha narsa ko'rinadi); (6) miks (musiqa ovozni bosmaydi, −14 LUFS); (7) muqova va post matnlari; (8) SO'NGGI SAQLOVCHI — videoni bir marta boshidan oxirigacha ko'r va «bu video nima haqida» ni ≤ 10 so'zda yoz (tafsilot.bir_jumla). Yoza olmasang, mavzu loyiha yo'nalishidan tashqari bo'lsa yoki sahna hayotda bo'lmaydigan joylashuvga qurilgan bo'lsa (buyum o'z xonasidan tashqarida) — qoida_buzilishi ga «tushunarsiz/noreal: …» deb yoz va qaror «rad» (render buni tuzatmaydi; video egasiga boradi, yangi zanjir o'zi boshlanmaydi). "qayta" — faqat shu 1–6 bo'yicha aniq soniya bilan (renderda tuzatiladi); ko'pi bilan 1 marta. Qoida buzilmagan mayda narsa — tafsilot.keyingi.\n` : "";
  const buyruq = `Studiya OS chatidan NAZORAT VIDEO: «${String(ss.nom || n.sarlavha || `#${v.id}`).slice(0, 100)}» (video #${v.id})
Loyiha: ${b?.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHI agent: videoni yasagan agentdan MUSTAQIL tekshiruvchisan. Egasi videoni ko'rmaydi — sen ruxsat bermasang joylanmaydi.

VIDEO: ${n.toliq_url || n.media_url} (format ${v.zanjir?.format || n.format || "?"}, ${n.davomiylik || "?"} s)
Caption: ${String(n.caption || "").slice(0, 400)}
MUQOVA: ${muq.length ? muq.map((u, i) => `${String.fromCharCode(97 + i)}) ${u}`).join(" , ") : "yo'q — videochi muqova yasamagan (tafsilot.tuzatish ga «muqova» qo'sh; video o'tsa ham muqovasiz joylanmasin desang — qaror qayta)"}
PLATFORMA MATNLARI: ${n.matnlar ? JSON.stringify(n.matnlar).slice(0, 3000) : "yo'q (bitta caption hamma joyga ketadi)"}${v.zanjir?.namuna ? `
TASDIQLANGAN NAMUNA (video shunga mos bo'lishi shart): karta ${JSON.stringify(v.zanjir.namuna.karta || {}).slice(0, 1500)}; kadrlar ${(v.zanjir.namuna.urls || []).join(" , ")}; ovoz ${v.zanjir.namuna.ovoz_url || "?"}` : ""}
SSENARIY «${ss.nom || "?"}» — hook: ${String(ss.hook || "?").slice(0, 300)}
${String(ss.matn || "").slice(0, 2500)}${v.zanjir?.namuna?.ssenariy_tuzatish ? `
SSENARIY NAZORATIDA TASDIQLANGAN TUZATISHLAR (yuqoridagi ssenariy matnidan USTUN — raqam, fakt va sahnani SHU bo'yicha tekshir):
${String(v.zanjir.namuna.ssenariy_tuzatish).slice(0, 1500)}
Ekran matni va tasdiqlangan ovoz shu tuzatishga mos bo'lsa — ssenariy matnidagi eski raqam xato EMAS, uni talab qilma.` : ""}
RAQAM ZIDDIYATI QOIDASI: ekrandagi raqam ssenariydan farq qilsa — avval tasdiqlangan ovozni eshitib (transkript) va hisobni tekshir. Ekran + ovoz + hisob bir xil bo'lsa, talab qo'yma; ovozni o'zgartirishni talab qiladigan tuzatish videochi qayta render rejimida bajara olmaydi — bunday holatni tafsilot.tuzatish ga emas, xulosaga yoz.
${usl ? `\n${usl}\n` : ""}${v3Qator(papka, b?.nom) ? `\n${v3Qator(papka, b?.nom)}\n` : ""}${harakatBlok}${qaytaBlok}
${kq ? `${kq}NAZORAT: shu tuzatish bajarilmagan bo'lsa — qayta (aniq talab bilan); bajarilgan bo'lsa tafsilot.keyingi ga «bajarildi: qanday» yoz.\n` : ""}
QADAMLAR:
1. Qoidalar va loyiha brendbuki: ${BILIM("qoidalar.md")} ; ${BILIM(`loyihalar/${papka}/brendbuk.md`)}
2. Videoni yukla (curl -L -o video.mp4 …), ffprobe (davomiylik, o'lcham, audio oqimi bormi), muqovalarni yukla (muqova_a.jpg, muqova_b.jpg). Kadrlar varag'i: ${KORISH("video.mp4")}
2a. ${VIZUAL_BOLIM("kor/hook.jpg, kor/varaq_*.jpg, kor/kesimlar.json va muqova fayllari", v3Ol(papka, b?.nom)?.qisqa || "")}
2b. ${OVOZ_BOLIM(ESHIT(v.zanjir?.namuna?.ovoz_url ? "ovoz.mp4" : "final.wav", til, "final.wav"), "video.mp4", "video", til, String(b?.nom || ""))}
   Tayyorlash: ffmpeg -y -v error -i video.mp4 -vn final.wav; tasdiqlangan ovoz bo'lsa uni ham yukla (ovoz.mp4); matn.txt — hikoyachi matni. Musiqa ovozni bosmaydimi, miks balandligi, ovoz kesilmaganmi.
2c. ${MIJOZ_BOLIM(pq, "hook.jpg, kadrlar varag'i, muqova, transkript va eshit.json xatolari")}${mf ? `\n   ${mf}` : ""}
3. Tekshir (har biriga ha/yo'q + izoh): ${v.zanjir?.namuna ? "video tasdiqlangan uslub kartasi va kadrlarga mosmi (o'tishlar, kamera, effektlar haqiqatan bormi); " : ""}hook birinchi 2 s da ushlaydimi; ssenariyga mosmi; matn o'qiladimi va platforma tugmalari ostida qolmaydimi (yuqori 15%, pastki 25%); loyihaning TASDIQLANGAN uslubiga (yuqoridagi blok, namuna kadrlar) va brendbukka mosmi; ovoz va musiqa bormi; brend logotipi yo'qmi; odamlar odobli kiyimdami; real media loyihada AI yaratgan kadr yo'qmi; Kino bo'lsa — huquq qoidalari.
4. Raqobatbardoshlik: shu nishdagi 2–3 ta kuchli akkaunt videolari bilan solishtir (WebSearch) — bu video ular yonida tomosha qilinadimi?
4b. POST MATNLARI (egasi o'rnida): YouTube — sarlavha ≤70 belgi, kalit so'z, aldamchi emas; tavsif hook + CTA + 3 hashtag; Instagram (ssenariy-v3 §8) — 1-qator hook ≤125 belgi; videoning mazmuni matnda 3–6 qator raqamlar bilan; vaziyatga bog'liq savol; «📩 Buni <aniq kim> do'stingizga yuboring»; 6–10 heshteg; «like/obuna» chaqirig'i yo'q; til to'g'ri, imlo xatosi yo'q, platformalar bir-birini so'zma-so'z takrorlamaydi. Kamchilik bo'lsa — videoni qaytarma: tuzatilgan to'liq matnlarni tafsilot.matnlar ga yoz (xuddi PLATFORMA MATNLARI tuzilmasida) — joylashda shu ishlatiladi.
4c. MUQOVA: vizual bo'lim va mijoz fikri bo'yicha eng kuchlisini tanla → tafsilot.muqova = tanlangan URL (joylashda shu ishlatiladi). Ikkalasi ham yomon (matn o'qilmaydi, aldamchi, qoida buzilgan) — tafsilot.muqova = null va tuzatish ro'yxatiga «muqova» qo'sh.
4d. QOIDA BUZILISHI ro'yxati — tafsilot.qoida_buzilishi: logotip, ochiq kiyim, noto'g'ri fakt/norma, o'qilmaydigan yoki tugmalar ostidagi matn, AI kadr real loyihada, ovoz nuqsoni (so'z yutilgan), tushunarsiz mavzu yoki loyiha yo'nalishidan tashqari mavzu, hayotda bo'lmaydigan sahna (buyum o'z xonasidan tashqarida). Yo'q bo'lsa — [] (bu muhim: qoida buzilmagan video urinishlar tugaganda ham joylanadi).
5. Qaror: "ok" — baho ≥7, vizual bo'limda ≤5 band yo'q, Gemini «xato» demagan, mijoz 0–2 s da ketmaydi va qoida buzilmagan; "qayta" — videoda tuzatsa bo'ladigan kamchilik (tafsilot.tuzatish — aniq ro'yxat, videochi shu bo'yicha qayta yasaydi; ssenariy, uslub va ovoz saqlanadi, 2 martagacha). Ssenariy va ovoz yaxshi bo'lsa-yu vizual yomon bo'lsa — "rad" EMAS, "qayta" ber: "rad" butun ishni (ssenariy, ovoz) tashlab, yangi yondashuvni boshlaydi; "rad" — qoida buzilgan yoki tuzatib bo'lmaydi.
   ${NAZORAT_YOZ(v.brend_id, "video", `,"video_id":${v.id}`)}
   tafsilot: {"qoida_buzilishi":[],"tekshiruv":{"hook":"...","uslub":"...","matn":"...","ovoz":"...","musiqa":"...","qoidalar":"..."},"eshit":{"umumiy":"ok","xatolar":[]},"vizual":{…sub-agent JSON},"mijoz":{"fikr":"...","baho":7},"muqova":"<tanlangan URL yoki null>","raqobat":"...","tuzatish":["..."],"matnlar":{"youtube":{"sarlavha":"","tavsif":"","teglar":[]},"instagram":{"caption":"","hashtaglar":[]}}}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Qaror\\n...\\n### Tekshiruv\\n...","qisqa":"Qaror va baho, 1 qator","takliflar":[]}
Keyin: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)`;
  return Z.navbat({ tur: "tahlil", bosqich: "nazorat_video", buyruq, brend: v.brend_id, rejim: "toliq", suhbat, ota: v.id, kontent: v.kontent_id, taxmin: 10, zanjir: { video_id: v.id } });
}

// ---------------- 1b) Xato tahlili: zanjir to'xtadi — nazoratchi sababini topadi va o'zi tuzatadi ----------------
export async function xatoTahlilBuyurtma(vid: number, sabab: string, suhbat: string | null) {
  await jadval();
  const v = (await q(`select id, brend_id, kontent_id, tur, bosqich, holat, urinish, buyruq, natija, zanjir, reja, joriy, qadamlar from agent_vazifalar where id = $1`, [vid]))[0];
  if (!v) throw new Error("Vazifa topilmadi");
  const b = await brend(v.brend_id);
  const oldingi = await q(`select id, bosqich, holat, natija->>'izoh' izoh, to_char(updated_at at time zone 'Asia/Tashkent','DD.MM HH24:MI') vaqt from agent_vazifalar
                           where brend_id = $1 and holat = 'xato' and id <> $2 and updated_at > now() - interval '7 days' order by id desc limit 5`, [v.brend_id, v.id]).catch(() => []);
  const qadamlar = Array.isArray(v.qadamlar) ? v.qadamlar.map((x: any) => x?.matn).filter(Boolean).join(" → ") : "";
  const buyruq = `Studiya OS chatidan NAZORAT XATO: «${String(v.zanjir?.ssenariy?.nom || v.natija?.sarlavha || String(v.buyruq || "").split("\n")[0]).slice(0, 100)}» (#${v.id}, ${v.bosqich || v.tur})
Loyiha: ${b?.nom} (brend_id ${v.brend_id}) · Rejim: toliq · Sen — NAZORATCHI-OPERATOR: zanjir shu joyda to'xtadi. Egasi aralashmaydi — sababini top va O'ZING tuzat.

XATO: ${String(sabab).slice(0, 800)}
Holat: ${v.holat} · urinishlar: ${v.urinish ?? 0} · bajarilgan qadamlar: ${qadamlar || "yo'q"}${v.reja?.[v.joriy] ? ` · to'xtagan qadam: ${v.reja[v.joriy]}` : ""}
Shu loyihaning oxirgi xatolari: ${oldingi.length ? oldingi.map((x: any) => `#${x.id} ${x.bosqich} (${x.vaqt}): ${String(x.izoh || "?").slice(0, 120)}`).join(" | ") : "yo'q"}
VAZIFA BUYRUG'I (boshi): ${String(v.buyruq || "").slice(0, 1800)}

QADAMLAR:
1. Sababni aniqla: talab bajarib bo'lmaydiganmi (resurs, skill, vaqt, hajm), tashqi xizmat xatosimi (Zernio, TTS, yuklash, tarmoq), agent ruxsat kutib to'xtadimi yoki ko'rsatma noaniqmi. Bir xil xato oldin ham bo'lganmi — yuqoridagi ro'yxatga qara.
2. Tuzat — bittasini tanla va bajar:
   a) qayta urinish yetarli bo'lsa — vazifaQayta, izohda aniq ko'rsatma (masalan «render 720p, keyin 1080p ga kattalashtir», «Blender o'rniga 2D sahna»);
   b) bu yondashuv ishlamaydi — vazifaBekor + "yangi":true (shu kun uchun boshqa yondashuvda yangi ssenariy);
   c) faqat video qismi yomon — qaytaYasa (qism va aniq talab bilan).
3. Saboqni xotiraga yoz, keyingi safar takrorlanmasin: ${agentApi(`{"action":"xotiraYoz","brend_id":${v.brend_id},"yozuvlar":[{"tur":"saboq","matn":"[xato] <sabab> → <yechim>"}]}`)}
4. Muammo tizimning o'zida bo'lsa (kod, ruxsat, akkaunt ulanmagan) — tur "kerak" bilan xotiraga yoz: egasi «Avtonom agent» panelida ko'radi.
${HUQUQLAR(v.brend_id)}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Sabab\\n...\\n### Nima qildim\\n...\\n### Saboq\\n...","qisqa":"Sabab va qilgan ishing — 1–2 qator","takliflar":[]}`;
  return Z.navbat({ tur: "tahlil", bosqich: "nazorat_xato", buyruq, brend: v.brend_id, rejim: "toliq", suhbat, ota: v.id, kontent: v.kontent_id, taxmin: 10, zanjir: { xato_id: v.id } });
}

// ---------------- 1c) Kunlik boshqaruv: nazoratchi loyihani egasi o'rnida to'liq boshqaradi (egasi qarori, 2026-11-24) ----------------
export async function boshqaruvBuyurtma(brendId: number) {
  await jadval();
  const b = await brend(brendId);
  if (!b) throw new Error("Loyiha topilmadi");
  const s = b.sozlama || {};
  const { kalendarRoyxat } = await import("./operator");
  const [kal, ish, jur, kerak, akk, postAkk, rejali] = await Promise.all([
    kalendarRoyxat({ brend_id: brendId }).catch(() => ({ items: [] as any[], bugun: "" })),
    q(`select id, bosqich, holat, zanjir->>'avto' avto, coalesce(zanjir->'ssenariy'->>'nom', natija->>'sarlavha', left(split_part(buyruq, E'\n', 1), 90)) nom,
              natija->>'izoh' izoh, to_char(updated_at at time zone 'Asia/Tashkent', 'DD.MM HH24:MI') vaqt
       from agent_vazifalar where brend_id = $1 and updated_at > now() - interval '3 days' order by id desc limit 25`, [brendId]).catch(() => []),
    q(`select to_char(created_at at time zone 'Asia/Tashkent', 'DD.MM HH24:MI') vaqt, amal, matn from menejer_jurnal where brend_id = $1 order by id desc limit 12`, [brendId]).catch(() => []),
    q(`select id, matn, to_char(created_at at time zone 'Asia/Tashkent', 'DD.MM') sana from loyiha_xotira where brend_id = $1 and tur = 'kerak' order by id desc limit 10`, [brendId]).catch(() => []),
    zernio.akkauntlar(brendId).catch(() => null),
    zernio.postAkkauntlari(brendId).catch(() => null),
    // Hali chiqmagan BARCHA rejali postlar (kalendar faqat bandning oxirgi ishini ko'rsatadi — bir bandning eski versiyasi
    // ham rejada qolsa ko'rinmay qolardi; 27.11 audit: #252 «Wet Windows» 27.11 23:00 ga takror rejalangan, hisobot «bugun video yo'q» degan)
    q(`select id, kontent_id::text kontent, natija->'joylash'->>'vaqt' vaqt, natija->'joylash'->>'post_id' post_id,
              coalesce(natija->'matnlar'->'youtube'->>'sarlavha', natija->>'sarlavha', zanjir->'ssenariy'->>'nom', '#' || id) nom
       from agent_vazifalar where brend_id = $1 and tur = 'video' and zanjir->>'avto' = 'joylandi'
         and coalesce((natija->'joylash'->>'ochirildi')::boolean, false) = false and natija->'joylash'->>'post_id' is not null
         and ((natija->'joylash'->>'vaqt') || '+05:00')::timestamptz > now()
       order by natija->'joylash'->>'vaqt' limit 20`, [brendId]).catch(() => []),
  ]);
  // Rejali postlar: bir band (kontent) yoki bir kunga ritmdan ko'p bo'lsa ⚠ belgisi
  const rjBand = new Map<string, number>(), rjKun = new Map<string, number>();
  for (const r of rejali as any[]) { if (r.kontent) rjBand.set(r.kontent, (rjBand.get(r.kontent) || 0) + 1); const d = String(r.vaqt || "").slice(0, 10); rjKun.set(d, (rjKun.get(d) || 0) + 1); }
  const rejaliQ = (rejali as any[]).map((r) => {
    const d = String(r.vaqt || "").slice(0, 10);
    const ogoh = [r.kontent && (rjBand.get(r.kontent) || 0) > 1 ? "⚠ shu bandning yana bir versiyasi ham rejada (takror)" : "", (rjKun.get(d) || 0) > 1 ? `⚠ ${d} ga ${rjKun.get(d)} ta post` : ""].filter(Boolean).join("; ");
    return `- ${String(r.vaqt || "").replace("T", " ").slice(0, 16)} #${r.id} «${String(r.nom).slice(0, 80)}» band=${r.kontent || "—"} (Zernio ${r.post_id})${ogoh ? ` — ${ogoh}` : ""}`;
  }).join("\n");
  // Post → hozirgi akkaunt nomi (ID bo'yicha). Nik o'zgargan bo'lsa ham to'g'ri nom chiqadi; ID ulangan akkauntlarda yo'q bo'lsa — ⚠.
  const akkId = new Map((akk || []).map((a: any) => [String(a.id), a]));
  const postKimga = (j: any) => {
    if (!j?.post_id || !postAkk) return "";
    const ids = [j.post_id, ...(Array.isArray(j.qoshimcha) ? j.qoshimcha.map((x: any) => x.post_id) : [])].filter(Boolean).map(String);
    const l = ids.flatMap((pid) => postAkk[pid] || []);
    if (!l.length) return "";
    return ` → ${l.map((p) => {
      const a = p.accountId ? akkId.get(String(p.accountId)) : null;
      return a ? `${p.platforma} @${a.nom}` : `${p.platforma} ⚠ akkaunt ulanmagan (ID ${p.accountId || "?"})`;
    }).join(", ")}`;
  };
  const kalQ = (kal.items || []).map((k: any) => {
    const o = k.oxirgi || {};
    const hv = Array.isArray(o.joylash?.havolalar) ? o.joylash.havolalar.map((h: any) => h.havola).join(" ") : "";
    const vnom = o.nom && String(o.nom) !== String(k.nom) ? ` (video: «${String(o.nom).slice(0, 90)}»)` : "";
    // 12.12: nazoratchi «tayyor» bandni (videosi #760 bekor) tayyor video deb o'ylab, shu kunning ishlaydigan takror bandini o'chirdi.
    // Bekor qilingan ish joylanmaydi — buni ochiq yozamiz.
    const olik = o.id && k.holat !== "chiqdi" && k.holat !== "bekor" && (o.holat === "bekor" || ["bekor", "ochirildi", "v5_otish", "pauza_bekor"].includes(String(o.avto || "")));
    const olikM = olik ? ` · ⚠ OXIRGI ISHI BEKOR QILINGAN — bu video JOYLANMAYDI, band «${k.holat}» bo'lsa ham kunga post chiqmaydi; avtopilot bandga yangi video qiladi (tayyor deb hisoblama, takror band deb o'chirma)` : "";
    return `- ${k.sana}${k.vaqt ? " " + k.vaqt : ""} [${k.holat}] «${String(k.nom).slice(0, 90)}»${vnom} id=${k.id}${o.id ? ` · oxirgi ish #${o.id} ${o.bosqich}/${o.holat}${o.avto ? `/${o.avto}` : ""}` : " · ish yo'q"}${olikM}${o.joylash?.vaqt ? ` · rejalangan ${o.joylash.vaqt}` : ""}${postKimga(o.joylash)}${hv ? ` · ${hv}` : ""}`;
  }).join("\n");
  const akkQ = akk === null ? "- Zernio javob bermadi (tekshirilmadi)" : akk.length ? akk.map((a: any) => `- ${a.platforma} @${a.nom} (ID ${a.id})`).join("\n") : "- yo'q";
  const buyruq = `Studiya OS chatidan NAZORAT BOSHQARUV: «${b.nom}» — kunlik boshqaruv (${kal.bugun})
Loyiha: ${b.nom} (brend_id ${brendId}) · Rejim: toliq · Sen — NAZORATCHI-BOSHQARUVCHI: loyihani egasi o'rnida TO'LIQ boshqarasan. Egasi hech narsa qilmasligi kerak.
Ritm (egasi «Boshqaruv» da belgilagan): ${ritmMatn(s)}${s.pivot?.yonalish ? `; yo'nalish: ${String(s.pivot.yonalish).slice(0, 300)}` : ""}.

KALENDAR (${(kal as any).bosh || ""} … ${(kal as any).oxir || ""}):
${kalQ || "- bo'sh"}

ULANGAN AKKAUNTLAR (Zernio, hozirgi nik):
${akkQ}
AKKAUNT MOSLIGI: Zernio postni akkaunt ID bo'yicha yuboradi; Instagram/YouTube niki o'zgarsa ID o'zgarmaydi va post o'sha akkauntga chiqadi. Kalendardagi «→» — postning hozirgi akkaunti (ID bo'yicha tekshirilgan). JURNAL va eski xotiradagi @nik — yozilgan paytdagi nik, eskirgan bo'lishi mumkin: nik farqi uchun egasidan hech narsa so'rama. Faqat «⚠ akkaunt ulanmagan» bo'lsa — haqiqiy muammo (post uzilgan akkauntga rejalangan).

REJALANGAN POSTLAR (hali chiqmagan, Zernio'da navbatda):
${rejaliQ || "- yo'q"}

OXIRGI 3 KUN ISHLARI:
${ish.length ? ish.map((v: any) => `- #${v.id} ${v.bosqich} ${v.holat}${v.avto ? `/${v.avto}` : ""} (${v.vaqt}) «${String(v.nom || "").slice(0, 80)}»${v.izoh ? ` — ${String(v.izoh).slice(0, 120)}` : ""}`).join("\n") : "- yo'q"}

EGASIDAN KUTILAYOTGANLAR (ochiq «kerak», panelda egasiga ko'rinadi):
${kerak.length ? kerak.map((k: any) => `- id=${k.id} (${k.sana}) ${String(k.matn).slice(0, 200)}`).join("\n") : "- yo'q"}

JURNAL:
${jur.length ? jur.map((j: any) => `- ${j.vaqt} ${j.amal}: ${String(j.matn || "").slice(0, 160)}`).join("\n") : "- yo'q"}

Loyiha bilimi: ${BILIM(`loyihalar/${s.bilim || ""}/README.md`)}

VAZIFA (hisob-kitob qil, keyin o'zing bajar):
1. KALENDAR: kelgusi 14 kunda ritm bo'yicha har kunga bitta video bo'lsin. Bo'sh kunga — kalendarQosh (mavzu faol reja, saboqlar va natijalardan; oxirgi videolarni takrorlama). Yo'nalishga (brendbuk) mos kelmaydigan boshlanmagan band — kalendarYangila bilan mavzusini yo'nalishdagi aniq savolga almashtir. Takror yoki bajarib bo'lmaydigan band — kalendarKochir yoki olib tashlash uchun ochirishSorov (egasi ruxsati bilan; bir nechtasini bitta so'rovga jamla). O'tib ketgan videosiz bandlar uchun operator o'zi so'raydi — ularga tegma.
   SURILISH: kuniga 1 post. Bandning «rejalangan» sanasi band sanasidan keyin bo'lsa (o'sha kun band bo'lgani uchun video keyingi kunga surilgan), keyingi kunlarda bitta video ortiqcha bo'lib qoladi va har bir yangi video yana bir kun suriladi. Buni yop: ortiqcha «goya» bandni kalendarKochir bilan kalendar oxiridagi bo'sh kunga o'tkaz; mavzusi takrorlansa — ochirishSorov ("tur":"kalendar"). Maqsad: kalendar sanasi chiqish sanasiga teng bo'lsin. «(video: …)» — bandda aslida yasalgan video nomi; takrorni shu bo'yicha ham tekshir.
2. POSTLAR: avval REJALANGAN POSTLAR ro'yxatini tekshir — ⚠ takror (bir bandning ikki versiyasi yoki bir mavzu ikki marta) bo'lsa, eskisini yoki yomonini chiqishidan OLDIN ochirishSorov ("tur":"post") bilan bekor qilishni so'ra va hisobotda «bugun chiqadi» qatorida buni aniq yoz. Keyin loyihaPostlar. Demo, sinov, namuna, eski yo'nalish yoki sifatsiz post kanalga zarar bersa — ochirishSorov ("tur":"post", egasi tasdiqlagach o'chadi). Joylanganiga 48 soat bo'lmagan yoki kanal o'rtachasidan yaxshi ishlayotgan postni so'rama. Oldingi so'rovlaring natijasini ochirishHolat bilan ko'r: rad etilganini qayta so'rama.
3. ISHLAR: qotgan, xato yoki uzoq kutayotgan ish bo'lsa — sababini top va tuzat (vazifaQayta izoh bilan / vazifaBekor + "yangi":true / qaytaYasa).
4. KANAL: Telegram kanal bog'langan bo'lsa, nomi va tavsifi yo'nalishga mosmi — kerak bo'lsa tgKanal. Instagram va YouTube nomi, bio, rasmini API o'zgartira olmaydi: o'zgartirish kerak bo'lsa — tayyor matn va rasm (URL) bilan egasiga bitta ro'yxat.
5. EHTIYOJLAR: har bir ochiq «kerak»ni tekshir (masalan «Instagram ulanmagan» — zernioAkkauntlar). Hal bo'lganlarini bitta ochirishSorov bilan yopishni so'ra ("tur":"xotira","idlar":[<kerak id>…], sabab — nimani qanday tekshirding); hal bo'lmaganini hisobotda «sizdan kerak» qatoriga yoz.
6. HISOBOT — egasigaXabar bilan BITTA xabar (5–8 qator, oddiy tilda): kecha nima chiqdi (havolalar), bugun nima chiqadi (soat), kalendarda nimani o'zgartirding, nimani o'chirishga so'rading (egasi «Avtonom agent» panelida tasdiqlaydi), egasidan nima kerak (bo'lmasa «sizdan hech narsa kerak emas»).
${HUQUQLAR(brendId)}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Kalendar\\n...\\n### Postlar\\n...\\n### Ishlar\\n...\\n### Men qilgan amallar\\n...","qisqa":"2 qator","takliflar":[]}`;
  return Z.navbat({ tur: "tahlil", bosqich: "nazorat_boshqaruv", buyruq, brend: brendId, rejim: "toliq", suhbat: s.menejer_suhbat || null, taxmin: 12, zanjir: { nazorat: "boshqaruv" } });
}

// ---------------- 2–3) Loyiha holati va tekshiruv ----------------
export async function holatBuyurtma(brendId: number, tur: "holat" | "tekshiruv" = "holat") {
  await jadval();
  const b = await brend(brendId);
  if (!b) throw new Error("Loyiha topilmadi");
  const s = b.sozlama || {};
  const [st7, st28, pt, tarix, vaz] = await Promise.all([
    zernio.loyihaStat(brendId, 7).catch(() => null), zernio.loyihaStat(brendId, 28).catch(() => null), zernio.postlarTahlil(brendId, 45).catch(() => null),
    q(`select tur, baho, qaror, xulosa, to_char(created_at,'YYYY-MM-DD') sana from nazorat where brend_id = $1 order by id desc limit 8`, [brendId]),
    q(`select id, matn, holat, to_char(muddat at time zone 'Asia/Tashkent','YYYY-MM-DD HH24:MI') muddat from egasi_vazifa where brend_id = $1 order by id desc limit 12`, [brendId]),
  ]);
  const yosh = (await q(`select to_char(min(created_at),'YYYY-MM-DD') s, floor(extract(epoch from now() - min(created_at)) / 86400)::int k from agent_vazifalar where brend_id = $1`, [brendId]).catch(() => []))[0];
  const eskiPost = (pt?.yangi || []).map((p: any) => String(p.sana || "")).filter(Boolean).sort()[0] || null;
  const postlar = (pt?.yangi || []).slice(0, 12).map((p: any) => `- ${p.sana} ${p.platforma}: ${p.korish} ko'rish, ${p.layk} layk, ${p.izoh} izoh — «${String(p.matn).slice(0, 70).replace(/\s+/g, " ")}»`).join("\n");
  const kun = kunlar(s);
  const stat = (x: any) => x?.jami ? `${JSON.stringify(x.jami).slice(0, 350)} (oldingi davr: ${JSON.stringify(x.oldingi || {}).slice(0, 250)})` : "ma'lumot yo'q";
  const buyruq = `Studiya OS chatidan NAZORAT ${tur === "holat" ? "LOYIHA HOLATI" : "TEKSHIRUV (egasi vazifalari)"}: «${b.nom}»
Loyiha: ${b.nom} (brend_id ${brendId}) · Rejim: toliq · Sen — NAZORATCHI agent: ishlab chiqaruvchi agentdan mustaqil, loyiha natijasi uchun javobgar tahlilchisan. Ochiq va aniq gapir — loyiha ketmayotgan bo'lsa, shuni ayt.

RAQAMLAR (Zernio): 7 kun — ${stat(st7)}; 28 kun — ${stat(st28)}; obunachilar ${JSON.stringify(st28?.obunachi ?? "?").slice(0, 250)}
LOYIHA YOSHI: ${yosh?.k ?? "?"} kun (birinchi vazifa ${yosh?.s || "?"}${eskiPost ? `, eng eski ko'ringan post ${eskiPost}` : ""}) · to'liq avtonomda: ${kun ?? "?"} kun${s.pivot ? ` (oxirgi yo'nalish o'zgarishidan beri; yangi yo'nalish: ${String(s.pivot.yonalish || "").slice(0, 300)})` : ""}
OXIRGI POSTLAR:
${postlar || "- ma'lumot yo'q"}
NAZORAT TARIXI: ${tarix.length ? tarix.map((x: any) => `${x.sana} ${x.tur} ${x.qaror} ${x.baho ?? ""}/10 — ${String(x.xulosa || "").slice(0, 140)}`).join(" | ") : "yo'q"}
EGASI VAZIFALARI: ${vaz.length ? vaz.map((x: any) => `#${x.id} [${x.holat}] ${x.matn} (muddat ${x.muddat || "—"})`).join(" | ") : "yo'q"}

Loyiha bilimi: ${BILIM(`loyihalar/${s.bilim || ""}/README.md`)} ; ${BILIM(`loyihalar/${s.bilim || ""}/brendbuk.md`)}
${tur === "holat" ? `VAZIFA:
1. O'sish: obunachi va ko'rishlar dinamikasi, eng yaxshi/yomon postlar va sababi. Raqam to'qima.
2. RAQOBATCHILAR — HAR KUNI (egasi qarori 2026-11-26; WebSearch/WebFetch, shu nish va tilda 3–5 ta akkaunt, oxirgi 1–3 kun): obunachi, o'rtacha ko'rish, formati, qancha vaqtda o'sgan.
   Ular QAYSI TOMONGA ketyapti: (a) VIZUAL (kamera, kadr tuzilishi, rang, matn joylashuvi), (b) OVOZ (hikoyachi, temp, musiqa/SFX), (c) SSENARIY (hook, tuzilma, uzunlik, mavzular). Kecha bilan solishtir — nima o'zgargan?
   VIDEONI KO'R (2026-11-28): xulosani faqat raqam va sarlavhadan chiqarma — eng ko'p ko'rilgan 1–2 ta yangi videoni o'zing ko'r (kuniga jami ≤ 3 video, token). Akkauntlar: ${BILIM("loyihalar/raqobat-kuzatuv.md")} — faqat shu loyiha bo'limi (yo'q bo'lsa WebSearch bilan top, «royxat» bilan tekshir, natijada URL bilan yoz). ${RAQOBAT} ; python3 raqobat.py royxat <akkaunt_url> 6 → eng ko'p ko'rilganini tanla → python3 raqobat.py kor <video_url> rq1 → FAQAT rq1/hook.jpg va rq1/varaq_1.jpg ni ko'r (Read), chiqqan JSON'dan kesimlar (ortacha_bolak_s, eng_uzun_bolak_s) va subtitr'ni ol. TikTok — to'liq; YouTube — bulutdan video yuklanmaydi, faqat rq1/yt_kadrlar.jpg (muqova + 3 avto-kadr); Instagram — «xato» bersa sahifani WebFetch bilan o'qi. Har ko'rilgan video uchun yoz: 0–3 s da nima ko'rinadi va eshitiladi (hook), kesim tezligi, kadrdagi matn (qayerda, qancha), tuzilma. (a)(b)(c) xulosalari shu dalilga tayansin. Video faqat tahlil uchun — hech qayerga joylanmaydi.
   Bizda nimani o'zgartirsa bo'ladi: har uch yo'nalishdan 1 tadan aniq taklif. Ssenariy takliflari (hook, tuzilma, mavzu) — ishlab chiqaruvchiga tur "niyat" bilan darhol beriladi. Vizual va ovoz takliflari — faqat EGASIGA taklif (tafsilot.raqobat_taklif): uslub egasi kadrlarni ko'rib tasdiqlamaguncha o'zgarmaydi.
3. Auditoriya: kontentni qabul qilyaptimi (saqlab qolish, layk/izoh ulushi, izohlar ohangi).
4. Ishlab chiqaruvchi agent sifati: ssenariylar, hook, vizual uslub (loyihaning tasdiqlangan uslubi), ritm (${ritmMatn(s)}) bajarilyaptimi.
5. QAROR:
   - "davom" — o'sish bor yoki hali erta (LOYIHA YOSHI 10 kundan kam): aniq 3 ta tavsiya (ishlab chiqaruvchi keyingi rejada oladi — tur "niyat" xotiraga yoz). Egasi qilishi kerak bo'lgan ish bo'lsa (masalan akkauntni Zernio'ga ulash, profilni to'ldirish) — "vazifalar" ga yoz: loyiha to'xtamaydi.
   - Egasining o'z bahosi xotirada bo'lsa (tur "fikr") — albatta hisobga ol va javob ber.
   - O'ZGARMAS QOIDALAR (egasi qarori, 2026-11-24): ritm — ${ritmMatn(s)}; ish oynalari kun bo'yi avtomatik bo'linadi — chastota, vaqt va jadvalni FAQAT egasi «Boshqaruv → Jadval» da o'zgartiradi (sen o'zgartirmaysan va taklif qilma; limit/sarf haqida xulosang bo'lsa — faqat qisqa eslatma); vizual uslub va ovoz — loyihaning TASDIQLANGAN uslubi (bilim/uslub-v4.md, matn zonasi qoidasi §0.4) — o'zing almashtirmaysan; raqobatchilardan kelib chiqqan vizual/ovoz takliflarini faqat egasiga yozasan (2-band).
   - "ozgartir" (loyiha TO'XTAMAYDI — ish darhol yangi yo'nalishda davom etadi) — LOYIHA YOSHI 10+ kun va natija (ayniqsa obunachiga aylanish) raqobatchilarnikidan ancha sust: YANGI kontent yo'nalishi ("yonalish": nima qoladi — umumiy uslub, nima o'zgaradi — kontent turi, format, mavzu, til/auditoriya) va egasiga VAZIFALAR (akkauntda faqat u qila oladigan ishlar: logo, banner, bio, nom, Instagram'dagi eski postlarni arxivlash…), har biri muddat bilan (daqiqa, odatda 60). YouTube va Telegram'dagi eski yoki demo videolarni egasiga vazifa qilma — ochirishSorov ("tur":"post") bilan so'ra: egasi bitta tugma bilan tasdiqlaydi.
   - "toxtat" — nish umuman ketmaydi: sababi va o'rniga qanday loyiha ochish kerakligi; egasiga vazifa: «To'xtatish yoki davom — qaror bering».
   ${NAZORAT_YOZ(brendId, "holat", `,"yonalish":"<faqat ozgartir/toxtat da>","vazifalar":[{"matn":"Logoni ... ga almashtiring","sabab":"...","muddat_daq":60}]`)}
   tafsilot: {"osish":"...","raqobatchilar":[{"nom":"...","obunachi":"...","format":"...","yonalish":"vizual/ovoz/ssenariy — nima o'zgardi","korildi":"video url · hook (0–3 s) · o'rtacha kesim N s · matn joyi"}],"raqobat_taklif":{"vizual":"...","ovoz":"...","ssenariy":"..."},"auditoriya":"...","ishlab_chiqaruvchi":"...","tavsiyalar":["..."]}` : `VAZIFA — egasi vazifalarni «bajardim» deb belgiladi. Tekshir:
1. Zernio va ochiq sahifalar orqali tekshirib bo'ladiganini tekshir (masalan eski postlar o'chirilganmi: ${agentApi(`{"action":"loyihaNatija","brend_id":${brendId}}`)} yoki akkaunt sahifasi WebFetch bilan; bio/logo).
2. Hammasi joyida — "davom": yangi yo'nalishda ishlab chiqaruvchi qayta boshlaydi ("yonalish" ni aniq yoz — u yangi audit va rejaga kiradi).
   Nimadir qilinmagan — "ozgartir" + faqat qolgan vazifalar (muddat bilan).
   ${NAZORAT_YOZ(brendId, "tekshiruv", `,"yonalish":"<yangi yo'nalish>","vazifalar":[]`)}`}
6. ZANJIR SOG'LIG'I (operator): agentPanel'da shu loyihaning qotgan, xato yoki uzoq turgan ishlari bo'lsa — sababini top va huquqlaring bilan tuzat. Kanalda demo yoki sinov postlari qolgan bo'lsa (loyihaPostlar) — o'chirishni egasidan so'ra (ochirishSorov).
${HUQUQLAR(brendId)}
NATIJA: {"amal":"natija","id":<shu vazifa>,"matn":"### Qaror\\n...\\n### Raqamlar\\n...\\n### Raqobatchilar\\n...\\n### Tavsiyalar\\n...\\n### Men qilgan amallar\\n...","qisqa":"Qaror, baho va bir jumla sabab","takliflar":[]}
Keyin: ${agentApi(`{"action":"avtopilot","majburiy":true}`)} (ixtiyoriy tezlatish: bu buyruq ishlamasa yoki sessiya ruxsat bermasa — e'tibor berma, qayta urinma va egasiga «o'zingiz ishga tushiring» DEMA: server zanjirni har soatda o'zi davom ettiradi)`;
  const sid: string | null = s.menejer_suhbat || null;
  const id = await Z.navbat({ tur: "tahlil", bosqich: tur === "holat" ? "nazorat_holat" : "nazorat_tekshiruv", buyruq, brend: brendId, rejim: "toliq", suhbat: sid, taxmin: 15, zanjir: { nazorat: tur } });
  if (sid) await q(`insert into chat_xabar (suhbat_id, rol, matn, meta) values ($1,'model',$2,$3)`, [sid, `🔍 Nazoratchi: ${tur === "holat" ? "loyiha holati, raqobatchilar va auditoriyani tahlil qilmoqda" : "siz bajargan vazifalarni tekshirmoqda"} (#${id}).`, JSON.stringify({ model: "claude-agent", agent_id: id, agent_tur: "tahlil", eta: agentEta("tahlil"), brend_id: brendId, bosqich: "nazorat", rejim: "toliq", menejer: true })]).catch(() => {});
  return id;
}

// Agent nazorat natijasini yozadi (agent amali)
export async function yoz(x: any) {
  await jadval();
  const bid = Number(x.brend_id), tur = String(x.tur || "");
  if (!["video", "ssenariy", "namuna", "holat", "tekshiruv", "mijoz"].includes(tur)) return { xato: "tur: ssenariy | namuna | video | holat | tekshiruv | mijoz" };
  const qaror = String(x.qaror || "");
  if (!(QARORLAR as readonly string[]).includes(qaror)) return { xato: `qaror: ${QARORLAR.join(" | ")}` };
  const b = await brend(bid);
  if (!b) return { xato: "Loyiha topilmadi" };
  const baho = Number.isFinite(Number(x.baho)) ? Math.max(1, Math.min(10, Math.round(Number(x.baho)))) : null;
  const xulosa = String(x.xulosa || "").slice(0, 2000), yonalish = x.yonalish ? String(x.yonalish).slice(0, 2000) : null;
  const r = (await q(`insert into nazorat (brend_id, tur, agent_id, video_id, baho, qaror, xulosa, tafsilot, yonalish) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
    [bid, tur, Number(x.agent_id) || null, Number(x.video_id) || null, baho, qaror, xulosa, x.tafsilot ? JSON.stringify(x.tafsilot) : null, yonalish]))[0];
  const nom = esc(String(b.nom));
  // Ichki bosqichlar (ssenariy, namuna): egasiga xabar yo'q — avtopilot qaytarish/davom ettirishni o'zi hal qiladi, panelda ko'rinadi
  if (tur === "ssenariy" || tur === "namuna") return { ok: true, id: r.id };
  // Mijoz bo'limi (chiqqan videoga fikr): egasiga xabar yo'q — keyingi tekshiruvlarga kiradi, panelda ko'rinadi
  if (tur === "mijoz") {
    if (Number(x.video_id)) await q(`update agent_vazifalar set natija = coalesce(natija,'{}'::jsonb) || jsonb_build_object('mijoz', coalesce(natija->'mijoz','{}'::jsonb) || jsonb_build_object('nazorat_id', $2::int, 'baho', $3::int, 'xulosa', $4::text)) where id = $1`, [Number(x.video_id), r.id, baho, xulosa.slice(0, 500)]).catch(() => {});
    return { ok: true, id: r.id };
  }
  if (tur === "video") {
    // Faqat hukm; keyingi qadam (qayta yasash vazifasi raqami yoki yangi yondashuv) avtopilotdan alohida xabar bo'lib keladi
    if (qaror !== "ok") await tgXabar(`🔍 <b>${nom}</b> · nazoratchi video #${Number(x.video_id) || "?"}: ${qaror === "rad" ? "❌ rad etdi — joylanmaydi" : "↩️ qaytardi"} (${baho ?? "?"}/10)\n${esc(xulosa.slice(0, 500))}`, bid);
    return { ok: true, id: r.id };
  }
  // Loyiha holati / tekshiruv
  const vaz = Array.isArray(x.vazifalar) ? x.vazifalar.slice(0, 8) : [];
  const s = b.sozlama || {};
  if (qaror === "ozgartir") {
    // Egasi qarori (2026-11-24): loyiha egasini kutib to'xtamaydi. Eski yo'nalishdagi rejali postlar bekor bo'ladi va ish
    // DARHOL yangi yo'nalishda davom etadi; egasi qila oladigan ishlar (Instagram nomi/bio/rasm va h.k.) — to'xtatmaydigan ro'yxat.
    const yangiVaz: string[] = [];
    for (const v of vaz) {
      const daq = Math.max(10, Math.min(7 * 24 * 60, Number(v?.muddat_daq) || 24 * 60));
      if (String(v?.matn || "").trim()) { await q(`insert into egasi_vazifa (brend_id, matn, sabab, muddat, nazorat_id) values ($1,$2,$3, now() + ($4 || ' minutes')::interval, $5)`, [bid, String(v.matn).slice(0, 500), String(v.sabab || "").slice(0, 500), String(daq), r.id]); yangiVaz.push(String(v.matn).slice(0, 200)); }
    }
    const bekor = await rejalilarniBekor(bid);
    const yo = yonalish || s.pivot?.yonalish || null;
    await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('avto_holat', 'ishlayapti', 'avto_sabab', $2::text, 'pivot', $3::jsonb) where id = $1`,
      [bid, xulosa.slice(0, 500), JSON.stringify({ sana: new Date().toISOString(), yonalish: yo, nazorat_id: r.id, kutilmoqda: false })]);
    const { boshlash } = await import("./menejer");
    const bs: any = await boshlash(bid, { yonalish: yo, majburiy: true }).catch((e) => ({ xato: (e as Error).message }));
    await tgXabar(`🔄 <b>${nom}</b> · nazoratchi kontent yo'nalishini o'zgartirdi (${baho ?? "?"}/10)\n${esc(xulosa.slice(0, 600))}${yo ? `\n\n<b>Yangi yo'nalish:</b> ${esc(String(yo).slice(0, 400))}` : ""}\n\nIsh darhol yangi yo'nalishda davom etmoqda${bs?.agent_id ? ` (audit va reja #${bs.agent_id})` : ""}.${bekor.length ? `\nEski yo'nalishdagi rejali postlar bekor qilindi: ${esc(bekor.join(", ").slice(0, 300))}` : ""}${yangiVaz.length ? `\n\n<b>Sizdan (loyiha to'xtamaydi):</b>\n${yangiVaz.map((m, i) => `${i + 1}. ${esc(m)}`).join("\n")}` : ""}`, bid);
    return { ok: true, id: r.id, ozgartirildi: true };
  }
  if (qaror === "toxtat") {
    // Loyihani butunlay to'xtatish — egasining qarori (qaytarib bo'lmaydigan qadam). Boshqa loyihalar ishlashda davom etadi.
    for (const v of vaz) {
      const daq = Math.max(10, Math.min(7 * 24 * 60, Number(v?.muddat_daq) || 60));
      if (String(v?.matn || "").trim()) await q(`insert into egasi_vazifa (brend_id, matn, sabab, muddat, nazorat_id) values ($1,$2,$3, now() + ($4 || ' minutes')::interval, $5)`, [bid, String(v.matn).slice(0, 500), String(v.sabab || "").slice(0, 500), String(daq), r.id]);
    }
    await q(`insert into egasi_vazifa (brend_id, matn, sabab, muddat, nazorat_id) values ($1, $2, $3, now() + interval '1 day', $4)`, [bid, "Loyiha bo'yicha qaror bering: to'xtatish yoki davom ettirish («Avtonom agent» bo'limida)", xulosa.slice(0, 500), r.id]);
    const bekor = await rejalilarniBekor(bid);
    const pivot = { sana: s.pivot?.sana || null, yonalish: yonalish || s.pivot?.yonalish || null, nazorat_id: r.id, kutilmoqda: true };
    await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('avto_holat', 'toxtat_taklifi', 'avto_sabab', $2::text, 'pivot', $3::jsonb) where id = $1`,
      [bid, xulosa.slice(0, 500), JSON.stringify(pivot)]);
    await tgXabar(`🛑 <b>${nom}</b> · nazoratchi: loyihani to'xtatishni taklif qiladi (${baho ?? "?"}/10)\n${esc(xulosa.slice(0, 700))}${yonalish ? `\n\n<b>O'rniga:</b> ${esc(yonalish.slice(0, 500))}` : ""}${bekor.length ? `\n\nRejalangan postlar bekor qilindi: ${esc(bekor.join(", ").slice(0, 300))}` : ""}\n\nBu loyiha qaroringizni kutadi («Avtonom agent» bo'limi). Boshqa loyihalar ishlashda davom etadi.`, bid);
    return { ok: true, id: r.id, toxtat_taklifi: true };
  }
  // davom — egasiga pauzasiz vazifalar bo'lishi mumkin (masalan akkaunt ulash)
  const yangiVaz: string[] = [];
  for (const v of vaz) {
    const daq = Math.max(10, Math.min(7 * 24 * 60, Number(v?.muddat_daq) || 24 * 60));
    if (String(v?.matn || "").trim()) { await q(`insert into egasi_vazifa (brend_id, matn, sabab, muddat, nazorat_id) values ($1,$2,$3, now() + ($4 || ' minutes')::interval, $5)`, [bid, String(v.matn).slice(0, 500), String(v.sabab || "").slice(0, 500), String(daq), r.id]); yangiVaz.push(String(v.matn).slice(0, 200)); }
  }
  if (tur === "tekshiruv" || s.avto_holat === "pauza") {
    const yo = yonalish || s.pivot?.yonalish || null;
    await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('avto_holat', 'ishlayapti', 'pivot', $2::jsonb) where id = $1`, [bid, JSON.stringify({ sana: new Date().toISOString(), yonalish: yo, nazorat_id: r.id, kutilmoqda: false })]);
    const { boshlash } = await import("./menejer");
    const bs: any = await boshlash(bid, { yonalish: yo, majburiy: true }).catch((e) => ({ xato: (e as Error).message }));
    await tgXabar(`✅ <b>${nom}</b> · nazoratchi: vazifalar joyida, ish ${yo ? "yangi yo'nalishda " : ""}qayta boshlandi${bs?.agent_id ? ` (audit va reja #${bs.agent_id})` : ""}.${yo ? `\n${esc(String(yo).slice(0, 400))}` : ""}`, bid);
    return { ok: true, id: r.id, davom: true };
  }
  if (tur === "holat") await tgXabar(`🔍 <b>${nom}</b> · nazoratchi: davom (${baho ?? "?"}/10)\n${esc(xulosa.slice(0, 600))}${yangiVaz.length ? `\n\n<b>Sizdan kerak</b> (loyiha to'xtamaydi):\n${yangiVaz.map((m, i) => `${i + 1}. ${esc(m)}`).join("\n")}` : ""}`, bid);
  return { ok: true, id: r.id };
}

// Egasi vazifani bajardi
export async function vazifaBajarildi(id: number, qaytar = false) {
  await jadval();
  const r = (await q(`update egasi_vazifa set holat = $2, bajarildi_at = case when $2 = 'bajarildi' then now() else null end where id = $1 returning brend_id`, [id, qaytar ? "ochiq" : "bajarildi"]))[0];
  return r ? { ok: true } : { xato: "Vazifa topilmadi" };
}

// Egasi to'xtatish taklifiga javob beradi
export async function egasiQarori(brendId: number, qaror: string) {
  await jadval();
  if (qaror === "toxtat") {
    await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || '{"rejim":"nazorat","avto_holat":"toxtatildi","menejer":false}'::jsonb where id = $1`, [brendId]);
    await q(`update egasi_vazifa set holat = 'bajarildi', bajarildi_at = now() where brend_id = $1 and holat = 'ochiq'`, [brendId]);
    return { ok: true, toxtatildi: true };
  }
  if (qaror === "davom") {
    await q(`update egasi_vazifa set holat = 'bajarildi', bajarildi_at = now() where brend_id = $1 and holat = 'ochiq'`, [brendId]);
    return { ok: true };
  }
  return { xato: "qaror: davom | toxtat" };
}

// Avtopilot tick'ida: pauzadagi loyiha — vazifalar bajarilgach tekshiruv; muddat o'tsa eslatma; birinchi holat tahlili darhol
// Pauza/to'xtatish: loyihaning hali chiqmagan (Zernio'da rejalangan) postlarini bekor qiladi. Idempotent — tick ham chaqiradi.
export async function rejalilarniBekor(bid: number): Promise<string[]> {
  const bekor: string[] = [];
  const rejali = await q(`select id, natija->'joylash'->>'post_id' post_id, coalesce(natija->>'sarlavha', zanjir->'ssenariy'->>'nom') nom, kontent_id from agent_vazifalar
                          where brend_id = $1 and tur = 'video' and holat = 'joylandi' and natija->'joylash'->>'post_id' is not null
                            and coalesce((natija->'joylash'->>'chiqdi')::boolean, false) = false
                            and (case when natija->'joylash'->>'vaqt' ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d' then left(natija->'joylash'->>'vaqt', 16)::timestamp > (now() at time zone 'Asia/Tashkent')
                                      else updated_at > now() - interval '10 days' end)
                          order by id desc limit 8`, [bid]).catch(() => []);
  for (const p of rejali) {
    const o: any = await zernio.rejaliOchir(bid, p.post_id).catch((e) => ({ ok: false, xato: (e as Error).message }));
    if (!o.ok && ["published", "partial", "failed"].includes(String(o.holat)))
      await q(`update agent_vazifalar set natija = jsonb_set(natija, '{joylash,chiqdi}', 'true'::jsonb) where id = $1`, [p.id]).catch(() => {});
    if (o.ok) {
      bekor.push(String(p.nom || `#${p.id}`));
      await q(`update agent_vazifalar set holat = 'bajarildi', zanjir = coalesce(zanjir,'{}'::jsonb) || '{"avto":"pauza_bekor"}'::jsonb, updated_at = now() where id = $1`, [p.id]);
      if (p.kontent_id) await q(`update kontent_reja set holat = 'bekor', updated_at = now() where id = $1`, [p.kontent_id]).catch(() => {});
    }
  }
  return bekor;
}

export async function tick(qulf: (k: string, soat: number) => Promise<boolean>): Promise<string[]> {
  await jadval();
  const out: string[] = [];
  // Mijoz bo'limi: chiqqaniga 2 soat bo'lgan videolarga tomoshabin fikri (real ilk raqamlar bilan)
  out.push(...(await M.tick(qulf).catch((e) => { console.error("mijoz tick", e); return [] as string[]; })));
  const br = await q(`select id, nom, sozlama from brendlar where sozlama->>'rejim' = 'toliq' and coalesce((sozlama->>'arxiv')::boolean, false) = false`);
  for (const b of br) {
    const s = b.sozlama || {};
    // Sinov bosqichidagi loyiha (joylash_toxtat, jadvaldan tashqarida): kunlik boshqaruv va holat tahlili yo'q — limit tejaladi
    if (s.joylash_toxtat === true && s.jadval === false) continue;
    const kut = await q(`select 1 from agent_vazifalar where brend_id = $1 and bosqich like 'nazorat_%' and bosqich not in ('nazorat_video', 'nazorat_xato', 'nazorat_mijoz') and holat not in ('bajarildi','joylandi','xato','bekor','rad','tasdiq','tasdiqlandi') and created_at > now() - interval '1 day' limit 1`, [b.id]);
    if (kut.length) continue;
    if (s.avto_holat === "pauza" || s.avto_holat === "toxtat_taklifi") {
      const bekor = await rejalilarniBekor(b.id);
      if (bekor.length) { await tgXabar(`⏸ <b>${esc(b.nom)}</b> pauzada — rejalangan postlar bekor qilindi: ${esc(bekor.join(", ").slice(0, 300))}`, b.id); out.push(`${b.nom}: ${bekor.length} post bekor`); }
    }
    if (s.avto_holat === "pauza") {
      const ochiq = await q(`select id, matn, muddat < now() otdi from egasi_vazifa where brend_id = $1 and holat = 'ochiq' order by id`, [b.id]);
      if (!ochiq.length) {
        if (await qulf(`nazorat_tek_${b.id}`, 1)) { const id = await holatBuyurtma(b.id, "tekshiruv"); out.push(`${b.nom}: nazoratchi tekshiruvi #${id}`); }
      } else if (ochiq.some((v: any) => v.otdi) && (await qulf(`nazorat_esl_${b.id}`, 6))) {
        await tgXabar(`⏰ <b>${esc(b.nom)}</b> · vazifalar muddati o'tdi — loyiha pauzada kutyapti:\n${ochiq.map((v: any, i: number) => `${i + 1}. ${esc(v.matn)}`).join("\n")}`, b.id);
        out.push(`${b.nom}: eslatma`);
      }
      continue;
    }
    if (s.avto_holat === "toxtat_taklifi") continue;
    // Kunlik boshqaruv: har loyiha uchun kuniga bir marta (Toshkent 07:00 dan keyin)
    const tosh = new Date(Date.now() + 5 * 3600_000).toISOString();
    if (tosh.slice(11, 16) >= "07:00" && (await qulf(`boshqaruv_${b.id}_${tosh.slice(0, 10)}`, 30))) {
      const id = await boshqaruvBuyurtma(b.id).catch((e) => { console.error("boshqaruv", e); return null; });
      if (id) out.push(`${b.nom}: kunlik boshqaruv #${id}`);
    }
    const bor = await q(`select 1 from nazorat where brend_id = $1 and tur = 'holat' limit 1`, [b.id]);
    if (!bor.length && (await qulf(`nazorat_bir_${b.id}`, 24))) { const id = await holatBuyurtma(b.id, "holat"); out.push(`${b.nom}: birinchi holat tahlili #${id}`); }
  }
  return out;
}
