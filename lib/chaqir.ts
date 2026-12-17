// Personal 02 — Gibrid agent marshrutizatori:
// - «gemini» (Gemini Schedule): ko'p tokenli ssenariy, namuna, kadr va video yasash ishlari (Claude chaqirilmaydi!)
// - «matn» (Claude real-time): tezkor chat, tahlil, reja, nazorat, hisobot va tasdiqlangan postni joylash.
// Muhit: CLAUDE_FIRE_MATN_URL/TOKEN (yoki CLAUDE_FIRE_URL/TOKEN).

import { q } from "./db";

export type Agent = "matn" | "video" | "gemini";
const VIDEO_TURLAR = new Set(["video", "kunlik", "studio"]);
const GEMINI_BOSQICHLAR = new Set(["ssenariy", "namuna", "kadr", "video"]);

export const agentTuri = (tur?: string | null, bosqich?: string | null): Agent => {
  if (bosqich && GEMINI_BOSQICHLAR.has(bosqich)) return "gemini";
  if (tur && VIDEO_TURLAR.has(tur)) return "gemini";
  return "matn";
};

function sozlama(a: Agent) {
  if (a === "gemini") return null;
  const K = a === "video" ? "VIDEO" : "MATN";
  const url = process.env[`CLAUDE_FIRE_${K}_URL`] || process.env.CLAUDE_FIRE_URL;
  const token = process.env[`CLAUDE_FIRE_${K}_TOKEN`] || process.env.CLAUDE_FIRE_TOKEN;
  return url && token ? { url, token } : null;
}

export const chaqiruvBor = (a: Agent = "matn") => (a === "gemini" ? true : Boolean(sozlama(a)));

export function chaqiruvHolati() {
  const bir = (a: Agent) => {
    if (a === "gemini") return { ulangan: true, manba: "gemini-schedule", trigger: "schedule" };
    const K = a === "video" ? "VIDEO" : "MATN";
    const url = process.env[`CLAUDE_FIRE_${K}_URL`] || process.env.CLAUDE_FIRE_URL || "";
    return {
      ulangan: Boolean(sozlama(a)),
      manba: process.env[`CLAUDE_FIRE_${K}_URL`] ? "alohida" : url ? "umumiy" : "yo'q",
      trigger: (url.match(/trig_[A-Za-z0-9]+/) || [null])[0],
    };
  };
  return { matn: bir("matn"), video: bir("gemini"), gemini: bir("gemini") };
}

export function kutishMatni(a: Agent = "matn") {
  if (a === "gemini" || a === "video") {
    return { matn: "Gemini Schedule navbatida — belgilangan jadvalda avtomatik bajariladi", darhol: false };
  }
  return chaqiruvBor(a)
    ? { matn: "Claude chaqirildi — 1–3 daqiqada boshlaydi", darhol: true }
    : { matn: "Navbatda — Claude real-time agenti kutilmoqda", darhol: false };
}

export async function claudeChaqir(
  sabab: string,
  tur?: string | null,
  bosqich?: string | null,
): Promise<{ chaqirildi: boolean; sabab?: string; agent?: Agent }> {
  const a = agentTuri(tur, bosqich);
  if (a === "gemini") {
    return { chaqirildi: false, sabab: "gemini_schedule", agent: "gemini" };
  }
  const s = sozlama(a);
  if (!s) return { chaqirildi: false, sabab: "sozlanmagan", agent: a };
  const t = Date.now();
  const kalit = `oxirgi_chaqiruv_${a}`;
  try {
    await q(`create table if not exists agent_sozlama (kalit text primary key, qiymat jsonb)`);
    const ol = await q(
      `insert into agent_sozlama (kalit, qiymat) values ($3, $1::jsonb)
       on conflict (kalit) do update set qiymat = excluded.qiymat
       where coalesce((agent_sozlama.qiymat->>'t')::bigint, 0) < $2 returning kalit`,
      [JSON.stringify({ t, sabab: sabab.slice(0, 80), manba: "personal-02" }), t - 60_000, kalit],
    );
    if (!ol.length) return { chaqirildi: false, sabab: "yaqinda chaqirilgan", agent: a };
    const r = await fetch(s.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${s.token}`,
        "anthropic-beta": "experimental-cc-routine-2026-04-01",
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: "{}",
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) {
      await q(`update agent_sozlama set qiymat = jsonb_build_object('t', 0, 'xato', $1::text) where kalit = $2`, [`${r.status}`, kalit]);
      return { chaqirildi: false, sabab: `Claude ${r.status}`, agent: a };
    }
    return { chaqirildi: true, agent: a };
  } catch (e) {
    console.error("claudeChaqir", e);
    return { chaqirildi: false, sabab: (e as Error).message.slice(0, 80), agent: a };
  }
}
