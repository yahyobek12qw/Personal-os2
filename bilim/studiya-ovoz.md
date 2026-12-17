# Skill: studiya-ovoz — avtomatik o'zbekcha ovoz (TTS), kod-video uchun (v2)

Qachon: ovoz bosqichi. Tizim: `17-kod-video-tizimi.md`.
Egasi ovozni **avtomatik TTS** qilib tanladi (o'zi yozmaydi). Asosiy rol — skit hikoyachisi. Edge TTS asosiy ovoz sifatida ishlatilmaydi.
**Halol eslatma:** Navoiy TTS ohangini egasi avval «robot» deb baholagan (11-17). Shuning uchun ssenariy tekis ohangga moslab yoziladi. Agent ovozni eshitmaydi — egasiga har safar aytiladi.

## 1. Navoiy TTS
- Aisha'ning ochiq o'zbekcha modeli (CosyVoice2-0.5B asosida, Apache-2.0); hissiyot bilan gapiradi.
- **O'rnatish (har sessiyada, ~4 daqiqa):** `ovoz-sozlash.sh` va `ovoz-navoiy.py` ni shu bilim manbasidan yuklab `/home/claude/tts/` ga yoz → `bash ovoz-sozlash.sh /home/claude/tts`.
- **Tezlik:** CPU'da 30 s ovoz ≈ 3 daqiqa.
- **Hissiyotlar:** xotirjam, xursand, g'amgin, jahldor, qo'rqqan, hayratda, pichirlab, mehribon, charchagan, kinoyali.

## 2. Ovozlar
- **Hikoyachi:** Navoiy demo ovozi (`--namuna` berilmasa shu). Tanlangan ovoz keyingi videolarda o'zgarmaydi.
- **Replikalar:** ayolga ayol, erkakka erkak, bolaga bola ovozi. Bola ovozi — demo ovozni pitch bilan siljitib (1.14–1.18); real bola yozuvidan klon qilinmaydi. Ayol F0 190–250 Hz, erkak 90–160 Hz, bola ≥ 240 Hz.
- Birovning ovozi faqat roziligi bilan klonlanadi.

## 3. Ssenariydan ovozga
1. Ssenariy jadvalidan `satrlar.json`:
   `[{"gapiruvchi": "Hikoyachi", "matn": "...", "aytilishi": "...", "hissiyot": "xotirjam", "tezlik": 1.0, "pauza": 0.3, "namuna": "..."}]`
2. `python3 ovoz-navoiy.py --satrlar satrlar.json --chiqish ovoz.wav` → `ovoz.wav` (24 kHz) + `ovoz.vaqt.json` (har satr boshi va oxiri).
3. Raqam va qisqartmalar so'z bilan; tutuq belgisi — `'`.
4. Faqat matni o'zgargan satr qayta yasaladi.

## 4. Sun'iylikni kamaytirish
- Satr 5–12 so'z; uzun gap ikkiga bo'linadi.
- Skitda tezlik 1.0–1.1; punchline satri 0.95.
- Pauza: oddiy 0.2–0.4 s; punchline oldidan 0.5–0.7 s; sahna almashganda 0.4 s.
- Har satrga o'z hissi; ketma-ket 4 satrdan ortiq bir xil his bo'lmasin.
- Buzilgan yoki g'alati satr (davomiyligi kutilgandan ±30% farq qilsa) boshqa `--seed` bilan qayta yasaladi.

## 5. Ishlov (dvigatelga berishdan oldin)
`ffmpeg -af "highpass=f=70, afftdn=nf=-25, acompressor=threshold=-18dB:ratio=3:attack=5:release=60, deesser, loudnorm=I=-16:TP=-1.5:LRA=11"`
Ishlov davomiylikni o'zgartirmaydi — `ovoz.vaqt.json` amalda qoladi.

## 6. Tekshiruv
- Davomiylik ssenariyga mos (±10%).
- Har satr davomiyligi so'z soniga mos (≈2.3 so'z/s); keskin farq — qayta yasash.
- −16±1 LUFS, cho'qqi ≤ −1.5 dBTP; satrlar orasida balandlik farqi keskin emas.
