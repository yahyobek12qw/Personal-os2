// Nazoratchining «qulog'i» (egasi talabi, 2026-11-24): Claude ovozni eshitmaydi va harakatni uzluksiz ko'rmaydi.
// Gemini audio va videoni o'zi tinglaydi/ko'radi — ovoz tabiiymi, talaffuz xatosi, his, temp, musiqa balansi,
// video bo'lsa ovoz bilan tasvir mosligi. Kalit serverda qoladi; agent faqat kichik fayl (base64) yoki URL yuboradi.
import { zanjir } from "./ai";

const MODELLAR = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash"];
const MAX = 3_200_000; // bayt: Vercel so'rov chegarasi (~4.5 MB) va base64 kattalashuvi hisobida

// Vaqt chegarasi (06.12 audit): 04–06.12 da nazoratchi 4 marta «Gemini vaqt tugadi / server vaqti tugadi» deb yozdi —
// ovoz tekshirilmay qoldi. Avval har model 90 s kutardi: birinchisi osilib qolsa, ikkinchisi 120 s lik Vercel chegarasidan
// (va agent Bash'ining 2 daqiqasidan) oshib ketardi, javob umuman qaytmasdi. Endi: jami 100 s; birinchi model 35 s da
// javob bermasa, keyingisi PARALLEL boshlanadi (qaysi birinchi javob bersa — o'sha); tez xato (404/429) bo'lsa — darhol keyingisi.
// Vaqt tugasa — 500 emas, aniq sabab bilan xato qaytadi.
const BUTUN = 100_000;
const KECH = 35_000;

async function shoshilinch(body: unknown): Promise<{ d: any; model: string }> {
  const t0 = Date.now();
  const qolgan = () => BUTUN - (Date.now() - t0);
  return await new Promise((resolve, reject) => {
    let tamom = false, faol = 0, i = 0, oxirgi: any = null;
    let kech: ReturnType<typeof setTimeout> | null = null;
    const bitir = (f: () => void) => { if (tamom) return; tamom = true; if (kech) clearTimeout(kech); clearTimeout(soat); f(); };
    const soat = setTimeout(() => bitir(() => reject(new Error(`Gemini ${Math.round(BUTUN / 1000)} s ichida javob bermadi (${MODELLAR.slice(0, i).join(", ")}) — eshit.py natijasiga tayan`))), BUTUN);
    const boshla = () => {
      if (tamom) return;
      if (kech) { clearTimeout(kech); kech = null; }
      const ms = qolgan() - 1500;
      if (i >= MODELLAR.length || ms < 8000) { if (!faol) bitir(() => reject(oxirgi ?? new Error("Gemini javob bermadi"))); return; }
      const m = MODELLAR[i++];
      faol++;
      kech = setTimeout(boshla, KECH);
      zanjir([m], body, ms, "eshit").then(
        (r) => bitir(() => resolve(r)),
        (e) => { faol--; oxirgi = e; boshla(); },
      );
    };
    boshla();
  });
}

const SXEMA = {
  type: "OBJECT",
  properties: {
    umumiy: { type: "STRING", enum: ["ok", "ogoh", "xato"] },
    tabiiylik: { type: "INTEGER", description: "1-10: odam gapirganday (10) yoki robot (1)" },
    emotsiya: { type: "INTEGER", description: "1-10: ohang va his matn hamda nishaga mosmi" },
    talaffuz: { type: "INTEGER", description: "1-10" },
    temp: { type: "STRING", description: "sekin | me'yorida | tez — va qisqa izoh" },
    pauzalar: { type: "STRING" },
    musiqa: { type: "STRING", description: "musiqa/SFX ovozni bosmaydimi; yo'q bo'lsa 'yo'q'" },
    xatolar: { type: "ARRAY", items: { type: "OBJECT", properties: { vaqt: { type: "NUMBER" }, tur: { type: "STRING" }, izoh: { type: "STRING" } }, required: ["tur", "izoh"] } },
    tasvir: { type: "STRING", description: "faqat video: ovoz va tasvir mosligi, sinxron, harakat silliqligi, qotib qolgan joylar" },
    hook: { type: "STRING", description: "birinchi 2 soniya quloqqa (va ko'zga) qanchalik tortadi" },
    xulosa: { type: "STRING" },
  },
  required: ["umumiy", "tabiiylik", "emotsiya", "talaffuz", "temp", "xatolar", "xulosa"],
};

export async function tekshir(b: any) {
  const rejim = b.rejim === "video" ? "video" : "ovoz";
  let data = String(b.b64 || b.audio_b64 || "").replace(/^data:[^,]+,/, "");
  let mime = String(b.mime || (rejim === "video" ? "video/mp4" : "audio/mp4"));
  if (!data && b.url) {
    const r = await fetch(String(b.url), { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Fayl ochilmadi: ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) throw new Error(`Fayl katta (${Math.round(buf.length / 1e6)} MB) — kichraytirib base64 bilan yuboring (ovoz: ffmpeg -vn -ac 1 -b:a 48k; video: 360p, 24 fps)`);
    data = buf.toString("base64");
    mime = b.mime ? mime : (r.headers.get("content-type") || mime).split(";")[0];
  }
  if (!data) throw new Error("b64 yoki url kerak");
  if (data.length > MAX * 1.37) throw new Error("Fayl katta — ovozni 48 kbit/s mono, videoni 360p qilib qayta yuboring");
  const til = /^en|ingliz|engl/i.test(String(b.til || "")) ? "ingliz" : "o'zbek";
  const prompt = `Sen qisqa video uchun professional ovoz rejissyori va montaj tekshiruvchisisan. ${rejim === "video" ? "Videoni KO'R va ESHIT" : "Ovozni ESHIT"} — o'zing tinglagan narsangga tayan, taxmin qilma.
Til: ${til}. Loyiha: ${String(b.loyiha || "?").slice(0, 80)}. Kutilgan ovoz: ${String(b.kutilgan || "tabiiy, jonli hikoyachi").slice(0, 300)}.
${b.matn ? `Ssenariydagi hikoyachi matni (solishtir — tushib qolgan yoki noto'g'ri o'qilgan so'zlarni vaqt bilan yoz):\n${String(b.matn).slice(0, 4000)}\n` : ""}
Bahola: tabiiylik (robot ohangi, bir xil intonatsiya, sun'iy urg'u), emotsiya (matn va nishaga mosmi), talaffuz (${til === "o'zbek" ? "o'zbekcha so'zlar, inglizcha so'zni o'zbekcha o'qish xatosi" : "native-like English, misread words"}), temp, pauzalar (boshidagi jimlik, gaplar orasi), musiqa/SFX ovozni bosmaydimi, kesilish, shitirlash, klik, takror.${rejim === "video" ? " Video: ovoz va tasvir mosligi (gapirilgan narsa ekranda bormi), subtitr ovoz bilan mosmi, kadr qotib qolgan yoki zerikarli joylar (soniyasi bilan), o'tishlar silliqmi." : ""}
"umumiy": ok — chiqarsa bo'ladi; ogoh — kichik kamchilik; xato — tinglovchi darhol sezadi (robot ovoz, noto'g'ri so'z, kesilish, musiqa bosadi). Javob o'zbek tilida, qisqa va aniq.`;
  const { d, model } = await shoshilinch({
    contents: [{ role: "user", parts: [{ inline_data: { mime_type: mime, data } }, { text: prompt }] }],
    generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SXEMA },
  });
  const t = (d.candidates?.[0]?.content?.parts ?? []).map((x: any) => x.text ?? "").join("");
  let natija: any;
  try { natija = JSON.parse(t); } catch { natija = { umumiy: "ogoh", xulosa: t.slice(0, 1500) }; }
  return { ok: true, model, rejim, natija };
}
