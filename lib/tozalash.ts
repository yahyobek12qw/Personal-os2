// Sinov davri ma'lumotlarini tozalash (egasi qarori, 2026-11-21): v3 dan oldingi barcha kontent ishlari.
// O'chadi: Studiya agent vazifalari (ssenariy, video, tahlil), kalendar bandlari, rejalar, loyiha chatlari,
// menejer jurnali, montaj loyihalari. QOLADI: loyihalar (pasport, sozlama, Zernio kaliti), loyiha xotirasi,
// bilim bazasi, shaxsiy bo'limlar (vazifalar, moliya, sahifalar), fayllar. Faqat egasi (ilova) chaqiradi.
import { q } from "./db";

const BOLIMLAR: Array<{ k: string; nom: string; sanash: string; ochir: string }> = [
  { k: "menejer_jurnal", nom: "Menejer jurnali", sanash: `select count(*)::int n from menejer_jurnal`, ochir: `delete from menejer_jurnal` },
  { k: "kontent_reja", nom: "Kalendar bandlari", sanash: `select count(*)::int n from kontent_reja`, ochir: `delete from kontent_reja` },
  { k: "loyiha_reja", nom: "Haftalik/oylik rejalar", sanash: `select count(*)::int n from loyiha_reja`, ochir: `delete from loyiha_reja` },
  { k: "montaj_loyiha", nom: "Montaj loyihalari", sanash: `select count(*)::int n from montaj_loyiha`, ochir: `delete from montaj_loyiha` },
  { k: "agent_vazifalar", nom: "Ssenariy, video va tahlil vazifalari", sanash: `select count(*)::int n from agent_vazifalar where loyiha = 'studiya'`, ochir: `delete from agent_vazifalar where loyiha = 'studiya'` },
  { k: "chat_xabar", nom: "Loyiha chatlaridagi xabarlar", sanash: `select count(*)::int n from chat_xabar where suhbat_id in (select id from chat_suhbat where brend_id is not null)`, ochir: `delete from chat_xabar where suhbat_id in (select id from chat_suhbat where brend_id is not null)` },
  { k: "chat_suhbat", nom: "Loyiha chatlari", sanash: `select count(*)::int n from chat_suhbat where brend_id is not null`, ochir: `delete from chat_suhbat where brend_id is not null` },
];

export async function tozalashKorish() {
  const items = [];
  for (const b of BOLIMLAR) items.push({ k: b.k, nom: b.nom, soni: Number((await q(b.sanash).catch(() => [{ n: 0 }]))[0]?.n ?? 0) });
  return { items, jami: items.reduce((s, x) => s + x.soni, 0), qoladi: "Loyihalar (pasport, uslub, Zernio kaliti), loyiha xotirasi, bilim bazasi, shaxsiy bo'limlar, fayllar" };
}

export async function tozalash(tasdiq: unknown) {
  if (String(tasdiq || "") !== "TOZALASH") return { xato: "Tasdiq so'zi noto'g'ri — «TOZALASH» deb yozing" };
  const items = [];
  for (const b of BOLIMLAR) {
    const n = Number((await q(b.sanash).catch(() => [{ n: 0 }]))[0]?.n ?? 0);
    await q(b.ochir).catch((e) => { throw new Error(`${b.nom}: ${(e as Error).message}`); });
    items.push({ k: b.k, nom: b.nom, ochdi: n });
  }
  // eski menejer chatiga havola qolmasin
  await q(`update brendlar set sozlama = sozlama - 'menejer_suhbat' where sozlama ? 'menejer_suhbat'`).catch(() => {});
  await q(`insert into sozlamalar (kalit, qiymat) values ('tozalash_sinov', $1) on conflict (kalit) do update set qiymat = excluded.qiymat`, [JSON.stringify({ sana: new Date().toISOString(), items })]).catch(() => {});
  return { ok: true, items, jami: items.reduce((s, x) => s + x.ochdi, 0) };
}
