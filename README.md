# Personal 02

Gibrid AI shaxsiy va kontent platformasi:
- **Gemini Schedule (`ishchi = "gemini"`):** ko'p tokenli ssenariy (`ssenariy-v4`), namuna, kadr va Blender 3D / 2D video ishlab chiqarish (native Gemini TTS + Google Drive `Personal 02/avto-modellar`).
- **Claude Real-time (`ishchi = "claude"`):** tezkor chat, tahlil, reja, nazorat va Zernio joylash.
- **Barcha bo'limlar saqlangan:** Bugun, Kalendar, Sahifalar, Studiya, Montaj, Tahlil, Moliya, Fayllar, Hayot, Baza, Lab.

## Tezkor ishga tushirish (Yangi GitHub + Neon + Vercel)
1. Yangi Neon PostgreSQL bazasida `db/bootstrap.sql` ni 1 marta ishga tushiring.
2. Ushbu kodni yangi GitHub repoga yuklang (`git init && git add . && git commit -m "Personal 02" && git push`).
3. Vercel'da yangi loyiha ochib `.env.example` dagi o'zgaruvchilarni kiriting (`APP_URL`, `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `ALLOWED_CHAT_ID`, `STUDIYA_AGENT_KEY`, `GEMINI_API_KEY` va ixtiyoriy `CLAUDE_FIRE_MATN_URL/TOKEN`).
4. `npm ci && npm run check && npm run build`

## Mustaqil Agent API
- `GET /api/agent?ishchi=gemini` — Gemini Schedule uchun ssenariy/video navbati
- `GET /api/agent?ishchi=claude` — Claude real-time agenti uchun navbat
- `GET /api/bilim?f=...` — barcha bilim hujjatlari va 3D modellar (`avto-modellar/*.glb`)
