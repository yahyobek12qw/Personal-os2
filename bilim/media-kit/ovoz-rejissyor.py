#!/usr/bin/env python3
"""OVOZ REJISSYORI (ssenariy-v4 §7, 2026-11-30) — har gapga o'z ohangi, tezligi va pauzasi.

Nega: bitta ohangda o'qilgan matn «diktor o'qiyapti» bo'lib eshitiladi. Odam gapirganda hook — tez va keskin,
sir ochilishidan oldin — pauza, raqam — sekin va aniq, xulosa — iliq. Bu vosita ssenariydagi «ovoz rejasi»ni
(har qatorga rol/ohang/pauza/tezlik) Gapiring v1 Large bilan bajaradi. Pul va kredit sarflanmaydi (mahalliy CPU).

Ishlatish:
  python3 ovoz-rejissyor.py reja.json --chiqish ovoz.wav [--vaqt vo/vaqt.js]
reja.json:
  {"ovoz": "m1", "oldin": 0.4, "qatorlar": [
     {"matn": "Sizni quvib o'tishyapti.", "rol": "emotional", "ohang": "irritated", "pauza": 0.15, "tezlik": 1.06},
     {"matn": "Bu — yo'l bezoriligi.", "rol": "assistant_formal", "ohang": "calm", "pauza": 0.7, "tezlik": 0.94, "belgi": "ochilish"}
  ]}
  rol/ohang — Gapiring: operator | assistant | assistant_formal (neutral, warm, cheerful, empathetic, calm, dictation, …)
              emotional (angry, upset, irritated, worried, tired, sceptical, confused, hurried, joking, grateful, curious, friendly, calm, elderly)
  pauza — shu qatordan KEYIN sukut (s). Standart 0.25. Sir ochilishidan oldin 0.5–0.8, ketma-ket zarbalarda 0.1–0.2.
  tezlik — atempo (ohang o'zgarmaydi): hook 1.04–1.10, raqam va qoida 0.92–0.97, xulosa 1.0.
  belgi — ixtiyoriy yorliq (kadr vaqti uchun: window.VT[i].belgi).
Sifat nazorati (avtomatik): TTS ba'zan gapdan keyin «ortiqcha gap» qo'shadi yoki gapni yutib yuboradi. Har qator o'lchanadi:
  ichki sukut > 0.55 s bo'lsa — undan keyingi qism kesiladi (ortiqcha gap); tezlik 8–19 harf/s dan tashqari bo'lsa —
  boshqa seed bilan qayta (5 tagacha), eng yaxshisi olinadi. Har qator natijasi stdout da: harf/s, urinish.
Natija: ovoz.wav (48 kHz mono, har qator alohida −16 LUFS ga tenglashtirilgan → bir xil balandlik) + vaqt (JSON stdout,
--vaqt bilan window.VT / window.DUR JS fayli — kitlar shu bilan sinxron).
"""
import argparse, json, os, subprocess, sys, tempfile, wave


def dur(f):
    with wave.open(f) as w:
        return w.getnframes() / w.getframerate()


def sukutlar(f):
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", f, "-af", "silencedetect=n=-40dB:d=0.3", "-f", "null", "-"], capture_output=True, text=True).stderr
    import re as _re
    st = [float(x) for x in _re.findall(r"silence_start: ([0-9.]+)", r)]; en = [float(x) for x in _re.findall(r"silence_end: ([0-9.]+)", r)]
    return list(zip(st, en))


def harflar(m):
    return sum(ch.isalpha() for ch in m)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("reja"); ap.add_argument("--chiqish", default="ovoz.wav"); ap.add_argument("--vaqt")
    ap.add_argument("--iplar", type=int, default=os.cpu_count() or 2)
    a = ap.parse_args()
    R = json.load(open(a.reja, encoding="utf-8"))
    try:
        from gapiring import Gapiring
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--break-system-packages", "gapiring"], check=True)
        from gapiring import Gapiring
    tts = Gapiring("large", threads=a.iplar)
    tmp = tempfile.mkdtemp(); parts = []; vaqt = []; t = float(R.get("oldin", 0.0))
    def sukut(s, name):
        f = os.path.join(tmp, name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{max(0.01, s):.3f}", "-c:a", "pcm_s16le", f], check=True)
        return f
    if t > 0: parts.append(sukut(t, "oldin.wav"))
    for i, q in enumerate(R["qatorlar"]):
        matn = q["matn"].replace("‘", "'").replace("’", "'").replace("ʻ", "'").replace("ʼ", "'")
        xom = os.path.join(tmp, f"x{i:03d}.wav"); tayyor = os.path.join(tmp, f"q{i:03d}.wav")
        tz = float(q.get("tezlik", 1.0)); nh = harflar(matn); eng = None
        trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
        for u in range(5):
            seed = int(q.get("seed", 0)) + u
            tts.save(xom, matn, voice=R.get("ovoz", "m1"), role=q.get("rol", "assistant_formal"), manner=q.get("ohang", "calm"), seed=seed)
            kes = os.path.join(tmp, f"k{i:03d}_{u}.wav")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", xom, "-af", trim, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", kes], check=True)
            uzun = [a0 for a0, b0 in sukutlar(kes) if b0 - a0 > 0.55 and a0 > 0.2]
            if uzun:  # ortiqcha gap: birinchi uzun sukutdan keyingisini kesamiz
                k2 = kes.replace(".wav", "c.wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", kes, "-t", f"{uzun[0]:.3f}", "-c:a", "pcm_s16le", k2], check=True); kes = k2
            d0 = dur(kes); hps = nh / max(0.05, d0 / tz)
            ball = abs(hps - 13.5) + (0 if 8 <= hps <= 19 else 20)
            if eng is None or ball < eng[0]: eng = (ball, kes, hps, seed)
            if 8 <= hps <= 19: break
        af = (f"atempo={tz}," if abs(tz - 1) > 0.005 else "") + "loudnorm=I=-16:TP=-1.5:LRA=7"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", eng[1], "-af", af, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", tayyor], check=True)
        print(f"  {i+1:02d} {eng[2]:.1f} harf/s · seed {eng[3]} · {matn}", file=sys.stderr)
        d = dur(tayyor); vaqt.append({"matn": q["matn"], "s": round(t, 3), "e": round(t + d, 3), **({"belgi": q["belgi"]} if q.get("belgi") else {})})
        parts.append(tayyor); p = float(q.get("pauza", 0.25)); t += d
        if i < len(R["qatorlar"]) - 1 or p > 0:
            parts.append(sukut(p, f"s{i:03d}.wav")); t += p
    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as fh:
        for f in parts: fh.write(f"file '{f}'\n")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c:a", "pcm_s16le", a.chiqish], check=True)
    jami = round(t, 2)
    if a.vaqt:
        with open(a.vaqt, "w", encoding="utf-8") as fh:
            fh.write(f"window.VT = {json.dumps(vaqt, ensure_ascii=False)}; window.DUR = {round(jami + 0.8, 2)};")
    print(json.dumps({"fayl": a.chiqish, "davomiylik": jami, "vaqt": vaqt}, ensure_ascii=False))


if __name__ == "__main__":
    main()
