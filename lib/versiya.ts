// Bitta video = bitta zanjir (egasi talabi, 2026-11-25: «4–5 ta video to'lib ketyapti, asosiysi bitta»).
// To'liq avtonom zanjirda bitta video uchun bir nechta vazifa yaratiladi: namuna (uslub + 2 kadr + ovoz, MP4),
// nazoratchi qaytargan namuna, video, nazoratchi qaytargan video. Ularning hammasi media fayl beradi va
// Videolar / Fayllar ro'yxatida alohida «video» bo'lib ko'rinardi. Endi zanjir bitta karta: asosiy (eng oxirgi
// yoki joylangan) video, qolganlari — uning oraliq versiyalari (video sahifasida ochiladi).
import { q } from "./db";

// Har vazifaning zanjir ildizi: ota_id bo'ylab yuqoriga, ssenariy bosqichida to'xtaydi.
// (Nazoratchi rad etgandan keyingi «yangi yondashuv» — yangi ssenariy, demak alohida video.)
export async function ildizlar(ids: number[]): Promise<Map<number, number>> {
  const t = [...new Set(ids.map(Number).filter((x) => Number.isInteger(x) && x > 0))];
  if (!t.length) return new Map();
  const r = await q(`with recursive y(id, joriy, ota, bosqich, chuqur) as (
      select a.id, a.id, a.ota_id, a.bosqich, 0 from agent_vazifalar a where a.id = any($1::int[])
      union all
      select y.id, a.id, a.ota_id, a.bosqich, y.chuqur + 1 from y join agent_vazifalar a on a.id = y.ota
       where coalesce(y.bosqich, '') <> 'ssenariy' and y.chuqur < 20)
    select distinct on (id) id, joriy from y order by id, chuqur desc`, [t]);
  return new Map(r.map((x: any) => [Number(x.id), Number(x.joriy)]));
}

const joylanganmi = (v: any) => v.holat === "joylandi" || String(v.zanjir?.avto || v.avto || "") === "joylandi";

// Guruhlash: har zanjirdan ko'rinadigani — joylangan videolar + eng oxirgisi (hali joylanmagan bo'lsa).
// Qolganlari — o'zidan keyingi ko'rinadigan kartaning versiyalari.
export function guruhla<T extends { id: number }>(items: T[], ildiz: Map<number, number>): Array<{ asosiy: T; versiyalar: T[] }> {
  const g = new Map<number, T[]>();
  for (const x of items) { const k = ildiz.get(Number(x.id)) ?? Number(x.id); (g.get(k) || g.set(k, []).get(k)!).push(x); }
  const out: Array<{ asosiy: T; versiyalar: T[] }> = [];
  for (const l of g.values()) {
    l.sort((a, b) => Number(b.id) - Number(a.id));
    const kor = l.filter((x, i) => i === 0 || joylanganmi(x)).sort((a, b) => Number(a.id) - Number(b.id));
    const vers = new Map<T, T[]>(kor.map((x) => [x, [] as T[]]));
    // Har versiya o'zidan keyingi birinchi ko'rinadigan videoga tegishli (u o'sha versiyalardan yasalgan)
    for (const x of l.filter((y) => !vers.has(y)).sort((a, b) => Number(a.id) - Number(b.id))) {
      const ega = kor.find((k) => Number(k.id) > Number(x.id)) ?? kor[kor.length - 1];
      vers.get(ega)!.push(x);
    }
    for (const [asosiy, versiyalar] of vers) out.push({ asosiy, versiyalar });
  }
  return out.sort((a, b) => Number(b.asosiy.id) - Number(a.asosiy.id));
}

// Versiya nomi va holati (egasi tushunadigan tilda)
const BOSQICH: Record<string, string> = { namuna: "Namuna", video: "Video", kadr: "Kadr namunasi" };
export function holatNom(v: any): string {
  const a = String(v.zanjir?.avto || v.avto || "");
  if (v.holat === "rad" && (v.natija?.almashtirildi || v.alm)) return "boshqa formatga almashtirildi";
  if (a === "qayta") return "↩️ nazoratchi qaytardi";
  if (a === "rad") return "✋ nazoratdan o'tmadi";
  if (a.startsWith("video:")) return "✅ o'tdi → videoga";
  if (joylanganmi(v)) return "📣 joylandi";
  if (a.startsWith("tekshiruvda:") || a === "jarayon") return "🔍 tekshirilmoqda";
  if (["navbatda", "olindi", "ishlanmoqda"].includes(v.holat)) return "⏳ ishlanmoqda";
  if (v.holat === "xato") return "⚠️ xato";
  if (["rad", "bekor"].includes(v.holat)) return "bekor qilindi";
  return "tayyor";
}
// Zanjirdagi tartib raqami: «Namuna 2», «Video 1» (bosqichda bittadan ko'p bo'lsa)
export function raqamla<T extends { id: number; bosqich?: string | null; tur?: string | null }>(l: T[]): Map<number, string> {
  const s = [...l].sort((a, b) => Number(a.id) - Number(b.id));
  const jami: Record<string, number> = {}, n: Record<string, number> = {};
  const b = (x: T) => (x.bosqich && BOSQICH[x.bosqich] ? x.bosqich : x.tur === "video" ? "video" : String(x.bosqich || "boshqa"));
  for (const x of s) jami[b(x)] = (jami[b(x)] || 0) + 1;
  return new Map(s.map((x) => { const k = b(x); n[k] = (n[k] || 0) + 1; return [Number(x.id), `${BOSQICH[k] || k}${jami[k] > 1 ? ` ${n[k]}` : ""}`]; }));
}

// Bitta video sahifasi uchun: shu zanjirning barcha versiyalari (ildizdan pastga, yangi ssenariyga o'tmasdan)
export async function zanjir(id: number) {
  const ild = (await ildizlar([id])).get(id) ?? id;
  const r = await q(`with recursive d(id, chuqur) as (
      select $1::int, 0
      union all
      select a.id, d.chuqur + 1 from agent_vazifalar a join d on a.ota_id = d.id where coalesce(a.bosqich, '') <> 'ssenariy' and d.chuqur < 20)
    select v.id, v.tur, v.bosqich, v.holat, v.zanjir->>'avto' avto, v.created_at, v.updated_at, v.natija->>'almashtirildi' alm,
           coalesce(v.natija->>'toliq_url', v.natija->>'media_url', v.natija->'media_urls'->>0) media, v.natija->>'muqova' muqova
      from agent_vazifalar v join d on d.id = v.id
     where (v.tur = 'video' or v.bosqich = 'kadr') and coalesce(v.zanjir->>'avto', '') <> 'ochirildi'
     order by v.id`, [ild]);
  const nom = raqamla(r);
  return r.map((x: any) => ({ id: x.id, bosqich: x.bosqich, nom: nom.get(Number(x.id)), holat: holatNom(x), sana: x.updated_at, media: x.media || null, muqova: x.muqova || null }));
}
