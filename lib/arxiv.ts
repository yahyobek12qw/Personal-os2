// Fayllar guruhi (Telegram arxiv): katta fayllarni saqlash va qaytarib olish.
// Bot faylni Telegram ichida nusxalaydi, shuning uchun hajm chegarasi yo'q (yuklab olish kerak emas).

import { tg } from "./telegram";
import { q } from "./db";

export type Bolim = "rasm" | "video" | "hujjat" | "ovoz";

export const BOLIM_NOMI: Record<Bolim, string> = {
  rasm: "📷 Rasmlar",
  video: "🎬 Video",
  hujjat: "📎 Hujjatlar",
  ovoz: "🎙 Ovozlar",
};

export const arxivChat = () => process.env.FILES_CHAT_ID || "";

function mavzular(): Partial<Record<Bolim, number>> {
  try {
    return JSON.parse(process.env.FILES_TOPICS || "{}");
  } catch {
    return {};
  }
}

// Foydalanuvchi xabarini arxiv guruhiga nusxalaydi, guruhdagi xabar ID'sini qaytaradi
export async function arxivga(
  fromChat: number | string,
  messageId: number,
  bolim: Bolim,
  izoh: string,
  izohMumkin: boolean,
): Promise<number | null> {
  const chat = arxivChat();
  if (!chat) return null;
  const thread = mavzular()[bolim];
  const r = await tg("copyMessage", {
    chat_id: chat,
    from_chat_id: fromChat,
    message_id: messageId,
    ...(thread ? { message_thread_id: thread } : {}),
    ...(izohMumkin ? { caption: izoh.slice(0, 1000), parse_mode: "HTML" } : {}),
  });
  return r?.message_id ?? null;
}

export function arxivHavola(msgId: number, bolim: Bolim, mavzu?: number | null): string {
  const c = arxivChat().replace(/^-100/, "");
  const t = mavzu || mavzular()[bolim];
  return t ? `https://t.me/c/${c}/${t}/${msgId}` : `https://t.me/c/${c}/${msgId}`;
}

// "TG fayl" maydoni: "rasm:15,video:16" (eski) yoki "rasm:15:<file_id>:<hajm>:<thumb_id>" (yangi).
// file_id ilovada rasm/videoni ko'rsatish uchun kerak.
export type ArxivFayl = { bolim: Bolim; id: number; f?: string; s?: number; t?: string; m?: number };

export function tgFaylOqi(s: string | undefined): ArxivFayl[] {
  return (s || "")
    .split(",")
    .map((x) => x.trim().split(":"))
    .filter(([b, id]) => b && Number(id))
    .map(([b, id, f, sz, t]) => ({ bolim: b as Bolim, id: Number(id), ...(f ? { f } : {}), ...(sz ? { s: Number(sz) } : {}), ...(t ? { t } : {}) }));
}

export const tgFaylYoz = (l: ArxivFayl[]) =>
  l.map((x) => [x.bolim, x.id, ...(x.f ? [x.f, x.s ?? 0, ...(x.t ? [x.t] : [])] : [])].join(":")).join(",");

export async function arxivdanYubor(toChat: number | string, fayllar: ArxivFayl[]) {
  const chat = arxivChat();
  for (const f of fayllar) {
    if (f.id && chat) {
      await tg("copyMessage", { chat_id: toChat, from_chat_id: chat, message_id: f.id });
      continue;
    }
    if (!f.f) continue;
    // Arxivda yo'q kichik fayl — file_id orqali qayta yuboramiz
    const usullar: Array<[string, string]> =
      f.bolim === "rasm" ? [["sendPhoto", "photo"], ["sendDocument", "document"]]
      : f.bolim === "video" ? [["sendVideo", "video"], ["sendDocument", "document"]]
      : f.bolim === "ovoz" ? [["sendVoice", "voice"], ["sendAudio", "audio"], ["sendDocument", "document"]]
      : [["sendDocument", "document"]];
    for (const [m, k] of usullar) {
      const ok = await tg(m, { chat_id: toChat, [k]: f.f }).then(() => true, () => false);
      if (ok) break;
    }
  }
}

// Serverdagi faylni (masalan, ilovada yozilgan ovozni) arxiv guruhiga yuklaydi
export async function arxivgaYukla(fayl: Blob, nomi: string, bolim: Bolim, izoh: string): Promise<number | null> {
  const chat = arxivChat();
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!chat || !token) return null;
  const form = new FormData();
  form.append("chat_id", chat);
  const thread = mavzular()[bolim];
  if (thread) form.append("message_thread_id", String(thread));
  form.append("caption", izoh.slice(0, 1000));
  form.append("parse_mode", "HTML");
  form.append("document", fayl, nomi);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: form });
  const data: any = await res.json();
  if (!data.ok) throw new Error(`Telegram sendDocument: ${data.description}`);
  return data.result?.message_id ?? null;
}

// Ilovadan yuklangan rasm/videoni arxivga yuboradi va file_id'ni qaytaradi
// Har loyihaning Telegram guruhidagi o'z mavzusi (forum topic): bir marta yaratiladi, ID brendlar.sozlama da.
// Loyiha fayllari (video, ovoz, rasm, hujjat) o'sha mavzuga tushadi; loyihasizlari — tur bo'yicha umumiy mavzularga.
export async function loyihaMavzusi(brendId: number): Promise<number | null> {
  const r = (await q(`select nom, sozlama->>'tg_mavzu' m from brendlar where id = $1`, [brendId]))[0];
  if (!r) return null;
  if (r.m) return Number(r.m);
  const chat = arxivChat();
  if (!chat) return null;
  const d = await tg("createForumTopic", { chat_id: chat, name: `📁 ${r.nom}`.slice(0, 128), icon_color: 7322096 });
  const id = d?.message_thread_id;
  if (!id) return null;
  await q(`update brendlar set sozlama = coalesce(sozlama,'{}'::jsonb) || jsonb_build_object('tg_mavzu', $2::int) where id = $1`, [brendId, id]);
  await tg("sendMessage", { chat_id: chat, message_thread_id: id, text: `📁 «${r.nom}» loyihasining fayllari shu yerga tushadi: videolar, ovozlar, rasmlar, hujjatlar.` }).catch(() => {});
  return id;
}

export async function arxivgaMedia(fayl: Blob, nomi: string, bolim: Bolim, izoh: string, brendId?: number | null): Promise<ArxivFayl | null> {
  const chat = arxivChat();
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!chat || !token) return null;
  const usul = bolim === "rasm" ? "photo" : bolim === "video" ? "video" : "document";
  const method = usul === "photo" ? "sendPhoto" : usul === "video" ? "sendVideo" : "sendDocument";
  const yubor = async (thread?: number) => {
    const form = new FormData();
    form.append("chat_id", chat);
    if (thread) form.append("message_thread_id", String(thread));
    form.append("caption", izoh.slice(0, 1000));
    form.append("parse_mode", "HTML");
    if (usul === "video") form.append("supports_streaming", "true");
    form.append(usul, fayl, nomi);
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", body: form });
    return (await res.json()) as any;
  };
  const lm = brendId ? await loyihaMavzusi(brendId).catch(() => null) : null;
  if (lm) izoh = `${BOLIM_NOMI[bolim]} · ${izoh}`;
  const thread = lm ?? mavzular()[bolim];
  let data = await yubor(thread);
  // Mavzu topilmasa — umumiy bo'limga
  if (!data.ok && thread && /thread|topic/i.test(String(data.description))) data = await yubor();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return xabardanFayl(data.result, bolim);
}

// Telegram xabaridan arxiv yozuvini oladi (file_id, hajm, kichik rasm)
export function xabardanFayl(m: any, bolim: Bolim): ArxivFayl | null {
  if (!m?.message_id) return null;
  const mz = m.is_topic_message && m.message_thread_id ? { m: Number(m.message_thread_id) } : {};
  const photo = m.photo?.length ? m.photo[m.photo.length - 1] : null;
  const x = photo ?? m.video ?? m.animation ?? m.video_note ?? m.document ?? m.voice ?? m.audio;
  if (!x) return { bolim, id: m.message_id, ...mz };
  const thumb = (x.thumbnail ?? x.thumb)?.file_id;
  return { bolim, id: m.message_id, f: x.file_id, s: x.file_size ?? 0, ...(thumb ? { t: thumb } : {}), ...mz };
}

// Arxivdagi xabarni loyiha mavzusiga ko'chiradi (nusxa + eskisini o'chirish)
export async function loyihagaKochir(msgId: number, brendId: number): Promise<{ id: number; mavzu: number } | null> {
  const chat = arxivChat();
  const mavzu = await loyihaMavzusi(brendId);
  if (!chat || !mavzu) return null;
  const r = await tg("copyMessage", { chat_id: chat, from_chat_id: chat, message_id: msgId, message_thread_id: mavzu });
  if (!r?.message_id) return null;
  await tg("deleteMessage", { chat_id: chat, message_id: msgId }).catch(() => {});
  return { id: r.message_id, mavzu };
}

// Yozuvni (va uning fayllarini) loyihaga biriktiradi: Telegram'dagi fayl o'sha loyiha mavzusiga ko'chadi
export async function loyihagaBiriktir(elementId: string, brend: number | null) {
  if (!/^[0-9a-f-]{36}$/.test(elementId)) throw new Error("Yozuv ID noto'g'ri");
  await q(`update elementlar set brend_id = $2, updated_at = now() where id = $1`, [elementId, brend]);
  const f = await q(`select id, tg_msg, tg_mavzu from fayllar where element_id = $1`, [elementId]);
  let kochdi = 0;
  for (const x of f) {
    let yangi: { id: number; mavzu: number } | null = null;
    if (brend && x.tg_msg) {
      const mavzu = await loyihaMavzusi(brend).catch(() => null);
      if (mavzu && Number(x.tg_mavzu) !== mavzu) yangi = await loyihagaKochir(Number(x.tg_msg), brend).catch(() => null);
    }
    if (yangi) kochdi++;
    await q(`update fayllar set brend_id = $2${yangi ? ", tg_msg = $3, tg_mavzu = $4" : ""} where id = $1`, yangi ? [x.id, brend, yangi.id, yangi.mavzu] : [x.id, brend]);
  }
  return { ok: true, fayllar: f.length, kochdi };
}
