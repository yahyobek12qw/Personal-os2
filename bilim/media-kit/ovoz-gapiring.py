#!/usr/bin/env python3
"""O'zbekcha TTS — Gapiring v1 Large (islomov/gapi-uz-gapiring-v1, Kyutai Pocket TTS asosida; CPU, GPU kerak emas).

Egasi tasdiqlagan (2026-11-25): Large modelning ikkala ovozi va ohanglari; Edge erkak ovozi ISHLATILMAYDI.
Litsenziya: kod MIT, model va ovozlar CC BY 4.0 — video tavsifida muallif ko'rsatiladi
(«Ovoz: Gapiring v1 (islomov) · CC BY 4.0» — joylashda Studiya OS o'zi qo'shadi).

O'rnatish (bir marta): pip install --break-system-packages gapiring   (model HF'dan ~350 MB, birinchi chaqiruvda)
Ishlatish:
  python3 ovoz-gapiring.py --matn matn.txt --chiqish ovoz.wav [--ovoz m1|f1] [--rol assistant_formal] [--ohang calm] [--seed 0]
Natija: ovoz.wav (48 kHz, mono, −16 LUFS, TP −1.5) + konsolda davomiylik va gaplar vaqtlari (JSON).

Matn: lotin yozuvida (kirill ham o'giriladi), o'/g' — oddiy apostrof ('). Raqamlarni so'z bilan yozish ishonchliroq
(«28» → «yigirma sakkiz»). Gaplar oxirida nuqta/so'roq — pauzalar shundan.
Rollar va ohanglar:
  operator:          neutral, warm, cheerful, empathetic, calm, dictation, persuasive, brisk
  assistant:         neutral, warm, cheerful, empathetic, calm, dictation, soothing   (jonli, ozgina ikkilanadi)
  assistant_formal:  neutral, warm, cheerful, empathetic, calm, dictation, soothing   (bir tekis, o'lchovli — hikoyachi uchun)
  emotional:         angry, upset, irritated, worried, tired, sceptical, confused, hurried, joking, grateful, curious, friendly, calm, elderly
Tezlik: 2 yadroli serverda ~1× real vaqt (60 s matn ≈ 60 s).
"""
import argparse, json, os, re, subprocess, sys, tempfile, wave


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--matn", required=True, help="matn fayli yoki to'g'ridan-to'g'ri matn")
    ap.add_argument("--chiqish", default="ovoz.wav")
    ap.add_argument("--ovoz", default="m1", choices=["m1", "f1"])
    ap.add_argument("--rol", default="assistant_formal")
    ap.add_argument("--ohang", default="calm")
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--iplar", type=int, default=os.cpu_count() or 2)
    a = ap.parse_args()
    matn = open(a.matn, encoding="utf-8").read() if os.path.exists(a.matn) else a.matn
    matn = re.sub(r"\s+", " ", matn.replace("ʻ", "'").replace("ʼ", "'").replace("‘", "'").replace("’", "'")).strip()
    if not matn:
        sys.exit("matn bo'sh")
    try:
        from gapiring import Gapiring
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--break-system-packages", "gapiring"], check=True)
        from gapiring import Gapiring
    tts = Gapiring("large", threads=a.iplar)  # Edge ISHLATILMAYDI (egasi qarori)
    # Gaplar bo'yicha alohida yasaymiz — satr vaqtlari aniq bo'lsin
    gaplar = [g.strip() for g in re.split(r"(?<=[.!?…])\s+", matn) if g.strip()]
    tmp = tempfile.mkdtemp()
    fayllar, vaqt, t = [], [], 0.0
    pauza = 0.28
    for i, g in enumerate(gaplar):
        f = os.path.join(tmp, f"g{i:03d}.wav")
        tts.save(f, g, voice=a.ovoz, role=a.rol, manner=a.ohang, seed=a.seed)
        with wave.open(f) as w:
            d = w.getnframes() / w.getframerate()
        vaqt.append({"matn": g, "bosh": round(t, 2), "oxir": round(t + d, 2)})
        fayllar.append(f)
        t += d + pauza
    # Ulash (gaplar orasida 0.28 s sukut) → loudnorm → 48 kHz mono
    royxat = os.path.join(tmp, "list.txt")
    sukut = os.path.join(tmp, "sukut.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", str(pauza), sukut], check=True)
    with open(royxat, "w") as fh:
        for i, f in enumerate(fayllar):
            fh.write(f"file '{f}'\n")
            if i < len(fayllar) - 1:
                fh.write(f"file '{sukut}'\n")
    xom = os.path.join(tmp, "xom.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", royxat, "-c", "pcm_s16le", xom], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", xom, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "1", a.chiqish], check=True)
    print(json.dumps({"fayl": a.chiqish, "davomiylik": round(t - pauza, 2), "ovoz": a.ovoz, "rol": a.rol, "ohang": a.ohang, "vaqt": vaqt}, ensure_ascii=False))


if __name__ == "__main__":
    main()
