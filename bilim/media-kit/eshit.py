# Nazoratchining «qulog'i» — ovozni ochiq manbali vositalar bilan eshitib baholaydi (egasi talabi, 2026-11-23).
#
#   python3 eshit.py --ovoz ovoz.wav [--matn ssenariy.txt] [--til en|uz] [--miks final.mp4] [--json natija.json]
#
# Nima tekshiriladi (har biri: ok / ogoh / xato + raqam):
#   1. Matn mosligi  — faster-whisper transkripsiya vs ssenariy (WER). O'zbekchada Whisper zaif — faqat ogoh darajasi.
#      + ovoz_xatolari (2026-12-14, Gemini o'rniga): tushib qolgan/almashgan so'z, takror, noaniq talaffuz — soniyasi bilan; hook_ovoz.
#   2. Temp          — so'z/soniya (nutq vaqti bo'yicha); en 2.2–3.2, uz 1.7–2.6 me'yor.
#   3. Pauzalar      — boshdagi/oxirdagi jimlik, «o'lik havo» (>1.2 s), gaplar orasidagi pauza bormi (robot ovoz belgisi — pauzasiz).
#   4. Jonlilik      — ohang (F0) o'zgaruvchanligi, yarim tonlarda; < 1.6 st — bir xil, «robot» ohang.
#   5. Balandlik     — ffmpeg ebur128: ovoz −16±2 LUFS (miks −14±2), true peak ≤ −1 dBTP; clipping soni.
#   6. Musiqa/ovoz   — --miks berilsa: nutq paytidagi fon (musiqa) ovozdan kamida 9 dB past bo'lsin.
# Kerak: ffmpeg, numpy, faster-whisper (pip install faster-whisper; model birinchi marta HF'dan yuklanadi, ~150 MB).
# Eshitmaydigan narsasi: talaffuz chiroyi, emotsiya mosligi, aksent — bularni raqamlar bilan taxmin qiladi, xolos.
import argparse, json, os, re, subprocess, sys, tempfile
import numpy as np

SR = 16000


def wav16(src):
    t = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), t], check=True)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", t, "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return t, np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def ebur(src):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    e = p.stderr
    g = lambda pat: (float(m.group(1)) if (m := re.findall(pat, e)) and (m := re.match(r"(-?[\d.]+)", m[-1])) else None)
    return {"lufs": g(r"I:\s+(-?[\d.]+) LUFS"), "lra": g(r"LRA:\s+(-?[\d.]+) LU"), "peak_dbtp": g(r"Peak:\s+(-?[\d.]+) dBFS")}


def jimlik(x, esik_db=-38.0, min_s=0.22):
    """Nutq/jimlik bo'laklari: 20 ms ramkalar RMS bo'yicha."""
    h = int(SR * 0.02)
    n = len(x) // h
    if n == 0:
        return [], []
    r = np.sqrt(np.mean(x[: n * h].reshape(n, h) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(r)
    tov = db > max(esik_db, np.percentile(db, 95) - 35)
    bol, cur = [], None
    for i, v in enumerate(tov):
        if not v and cur is None:
            cur = i
        if v and cur is not None:
            bol.append((cur * 0.02, i * 0.02)); cur = None
    if cur is not None:
        bol.append((cur * 0.02, n * 0.02))
    jim = [(a, b) for a, b in bol if b - a >= min_s]
    return jim, db


def f0_ozgarish(x):
    """Ovozli ramkalarda F0 (avtokorrelyatsiya, 70–400 Hz) va uning yarim tonlardagi IQR/std."""
    h, w = int(SR * 0.01), int(SR * 0.04)
    f0 = []
    for s in range(0, len(x) - w, h):
        fr = x[s : s + w] * np.hanning(w)
        if np.sqrt(np.mean(fr ** 2)) < 0.02:
            continue
        ac = np.correlate(fr, fr, mode="full")[w - 1 :]
        lo, hi = SR // 400, SR // 70
        if ac[0] <= 0:
            continue
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] / ac[0] < 0.45:
            continue
        f0.append(SR / k)
    if len(f0) < 30:
        return None
    st = 12 * np.log2(np.array(f0) / np.median(f0))
    st = st[np.abs(st) < 12]
    return {"f0_median_hz": round(float(np.median(f0)), 1), "st_std": round(float(np.std(st)), 2), "st_iqr": round(float(np.percentile(st, 75) - np.percentile(st, 25)), 2)}


def sozlar(t):
    t = t.lower().replace("’", "'").replace("‘", "'").replace("ʻ", "'").replace("ʼ", "'")
    t = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", t)
    return re.findall(r"[a-zа-яёўқғҳ0-9']+", t)


def wer(ref, hyp):
    r, h = ref, hyp
    if not r:
        return None
    d = np.arange(len(h) + 1)
    for i in range(1, len(r) + 1):
        p, d[0] = d.copy(), i
        for j in range(1, len(h) + 1):
            d[j] = min(p[j] + 1, d[j - 1] + 1, p[j - 1] + (r[i - 1] != h[j - 1]))
    return round(float(d[len(h)]) / len(r), 3)


def _whisper_ornat():
    # 2026-12-14 (egasi: «Whisper'ga o'tkaz»): ovoz tekshiruvi Gemini'siz — faster-whisper bo'lmasa o'zi o'rnatadi (bepul, mahalliy CPU)
    for extra in ([], ["--break-system-packages"], ["--user"]):
        r = subprocess.run([sys.executable, "-m", "pip", "install", "-q", "faster-whisper"] + extra, capture_output=True, text=True)
        if r.returncode == 0:
            return True
    return False


def transkript(x, til, model):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        if not _whisper_ornat():
            return None, None, "faster-whisper o'rnatilmadi (pip xato berdi)"
        try:
            import importlib, site
            importlib.invalidate_caches()
            if site.getusersitepackages() not in sys.path:
                sys.path.append(site.getusersitepackages())
            from faster_whisper import WhisperModel
        except ImportError:
            return None, None, "faster-whisper o'rnatildi, lekin import bo'lmadi"
    try:
        m = WhisperModel(model, device="cpu", compute_type="int8")
    except Exception as e:  # model HF'dan yuklanmadi (tarmoq) — tekshiruv to'xtamaydi
        return None, None, f"whisper modeli ({model}) yuklanmadi: {str(e)[:160]}"
    seg, info = m.transcribe(x, language=til if til in ("en", "uz", "ru") else None, word_timestamps=True, vad_filter=False, beam_size=5)
    words, segs = [], []
    for s in seg:
        segs.append({"s": round(s.start, 2), "e": round(s.end, 2), "t": s.text.strip(), "lp": round(s.avg_logprob, 2), "ns": round(s.no_speech_prob, 2)})
        for w in s.words or []:
            words.append({"s": round(w.start, 2), "e": round(w.end, 2), "w": w.word.strip(), "p": round(getattr(w, "probability", 1.0), 2)})
    return words, segs, None


def xatolar_top(ref, words, segs, til):
    """Gemini «xatolar» o'rniga: transkriptdan soniyasi bilan aniq joylar — tushib qolgan/almashgan so'z, takror, noaniq talaffuz."""
    import difflib
    out = []
    hyp = [sozlar(w["w"]) for w in words]
    flat = [(t, w["s"]) for w, ts in zip(words, hyp) for t in ts]
    hw = [t for t, _ in flat]
    if ref and hw:
        sm = difflib.SequenceMatcher(a=ref, b=hw, autojunk=False)
        for op, a0, a1, b0, b1 in sm.get_opcodes():
            if op == "equal":
                continue
            vaqt = flat[min(b0, len(flat) - 1)][1]
            if op == "delete" and a1 - a0 >= 2:
                out.append({"vaqt": vaqt, "tur": "tushib_qolgan", "izoh": "ssenariyda bor, ovozda eshitilmadi: «" + " ".join(ref[a0:a1])[:80] + "»"})
            elif op == "replace" and a1 - a0 >= 2 and b1 - b0 >= 2:
                out.append({"vaqt": vaqt, "tur": "almashgan", "izoh": "«" + " ".join(ref[a0:a1])[:60] + "» o'rniga «" + " ".join(hw[b0:b1])[:60] + "» eshitildi"})
    # takror: ketma-ket bir xil so'z yoki ikki so'zli bo'lak (TTS duduqlanishi)
    for i in range(1, len(flat)):
        if flat[i][0] == flat[i - 1][0] and len(flat[i][0]) > 2:
            out.append({"vaqt": flat[i][1], "tur": "takror", "izoh": f"«{flat[i][0]}» ketma-ket ikki marta"})
    for i in range(3, len(flat)):
        if flat[i - 1][0] == flat[i - 3][0] and flat[i][0] == flat[i - 2][0] and flat[i][0] != flat[i - 1][0]:
            out.append({"vaqt": flat[i - 1][1], "tur": "takror", "izoh": f"«{flat[i - 3][0]} {flat[i - 2][0]}» takrorlandi"})
    # noaniq talaffuz: Whisper ishonchi juda past bo'lak (o'zbekchada chegara yumshoqroq)
    lp_ch = -0.8 if til == "en" else -1.25
    for s in segs or []:
        if s["lp"] < lp_ch and s["ns"] < 0.5 and s["e"] - s["s"] > 0.8:
            out.append({"vaqt": s["s"], "tur": "noaniq", "izoh": f"«{s['t'][:60]}» — noaniq eshitiladi (ishonch {s['lp']}); talaffuz yoki ohangni tekshir"})
    if til != "en":
        # 2026-12-15: Whisper small o'zbekchani fonetik buzib yozadi (14.12: «tug'ruqxonaga» → «tu ru khaana ge») — so'z almashuvi va
        # «noaniq» ro'yxati shovqin bo'lib qoldi. O'zbekchada faqat ishonchli belgilar qoladi: takror va 4+ so'zli tushib qolgan gap.
        out = [z for z in out if z["tur"] == "takror" or (z["tur"] == "tushib_qolgan" and len(z["izoh"].split("«", 1)[-1].split()) >= 4)]
    out.sort(key=lambda z: z["vaqt"])
    return out[:20]


def baho(nom, holat, qiymat, izoh):
    return {"mezon": nom, "holat": holat, "qiymat": qiymat, "izoh": izoh}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ovoz", required=True, help="faqat ovoz yo'lagi (wav/mp3) yoki video")
    ap.add_argument("--matn", help="ssenariy matni (.txt) — hikoyachi so'zlari")
    ap.add_argument("--til", default="en")
    ap.add_argument("--miks", help="yakuniy video/miks — musiqa/ovoz nisbati uchun")
    ap.add_argument("--model", default=None, help="whisper modeli (standart: en — base.en, boshqa — small)")
    ap.add_argument("--json", help="natija JSON fayli")
    a = ap.parse_args()

    wav, x = wav16(a.ovoz)
    dur = len(x) / SR
    natija = {"fayl": os.path.basename(a.ovoz), "davomiylik_s": round(dur, 2), "mezonlar": []}
    M = natija["mezonlar"]

    # 1–2. Transkripsiya, matn mosligi, temp
    model = a.model or ("base.en" if a.til == "en" else "small")
    words, segs, xato = transkript(x, a.til, model)
    jim, _ = jimlik(x)
    nutq_s = max(0.1, dur - sum(b - c for c, b in jim))
    ref = sozlar(open(a.matn, encoding="utf-8").read()) if a.matn and os.path.exists(a.matn) else []
    if words is not None:
        hyp = sozlar(" ".join(w["w"] for w in words))
        natija["transkript"] = " ".join(w["w"] for w in words)[:4000]
        if ref:
            e = wer(ref, hyp)
            chegara = (0.12, 0.25) if a.til == "en" else (0.45, 0.7)
            h = "ok" if e <= chegara[0] else "ogoh" if e <= chegara[1] or a.til != "en" else "xato"
            M.append(baho("matn_mosligi", h, e, f"WER {e:.0%} — {'ssenariy aniq o\'qilgan' if h == 'ok' else 'so\'z tushib qolgan/almashgan bo\'lishi mumkin — transkriptni ssenariy bilan solishtir'}{'; o‘zbekchada Whisper zaif — faqat yo‘nalish' if a.til != 'en' else ''}"))
        X = xatolar_top(ref, words, segs, a.til)
        natija["xatolar"] = X
        jiddiy = [z for z in X if z["tur"] in ("tushib_qolgan", "takror")]
        if a.til == "en":
            h = "xato" if len(jiddiy) >= 2 else "ogoh" if X else "ok"
        else:  # o'zbekchada Whisper zaif: takror aniq bo'lsa ogoh, qolgani faqat yo'nalish
            h = "ogoh" if jiddiy or len(X) >= 4 else "ok"
        M.append(baho("ovoz_xatolari", h, len(X), "xato joylar yo'q" if not X else "; ".join(f"{z['vaqt']}s {z['tur']}: {z['izoh']}" for z in X[:6])))
        if words:
            birinchi = words[0]["s"]
            hook_soz = len([w for w in words if w["s"] < 2.0])
            h = "ok" if birinchi <= 0.35 and hook_soz >= 3 else "ogoh" if birinchi <= 0.8 else "xato"
            M.append(baho("hook_ovoz", h, {"birinchi_soz_s": birinchi, "2s_dagi_sozlar": hook_soz}, f"birinchi so'z {birinchi} s da, 0–2 s ichida {hook_soz} so'z (≥3 va ≤0.35 s — hook darhol eshitiladi)"))
    else:
        M.append(baho("matn_mosligi", "ogoh", None, xato or "transkripsiya yo'q"))
    soz_n = len(ref) or (len(words) if words else 0)
    if soz_n:
        tez = round(soz_n / nutq_s, 2)
        lo, hi = (2.2, 3.2) if a.til == "en" else (1.7, 2.6)
        h = "ok" if lo <= tez <= hi else "ogoh" if lo - 0.4 <= tez <= hi + 0.4 else "xato"
        M.append(baho("temp", h, tez, f"{tez} so'z/s (me'yor {lo}–{hi}); {'shoshilinch — tushunish qiyin' if tez > hi else 'sust — tomoshabin ketadi' if tez < lo else 'yaxshi'}"))

    # 3. Pauzalar
    bosh = jim[0][1] if jim and jim[0][0] < 0.05 else 0.0
    oxir = dur - jim[-1][0] if jim and jim[-1][1] >= dur - 0.05 else 0.0
    ichki = [(c, b) for c, b in jim if c > 0.05 and b < dur - 0.05]
    olik = [round(b - c, 2) for c, b in ichki if b - c > 1.2]
    gaplar = len(re.findall(r"[.!?…]", open(a.matn, encoding="utf-8").read())) if ref else None
    h = "xato" if bosh > 0.6 or olik else "ogoh" if bosh > 0.35 or (gaplar and len(ichki) < max(1, gaplar // 2)) else "ok"
    M.append(baho("pauzalar", h, {"bosh_s": round(bosh, 2), "oxir_s": round(oxir, 2), "ichki_pauza": len(ichki), "olik_havo": olik},
                  f"boshida {bosh:.2f} s jimlik (hook darhol boshlanishi kerak, ≤0.35 s); {len(ichki)} ta ichki pauza{f' ({gaplar} gapga)' if gaplar else ''}; {'1.2 s dan uzun jimlik: ' + ', '.join(map(str, olik)) if olik else 'o‘lik havo yo‘q'}"))

    # 4. Jonlilik (ohang)
    f = f0_ozgarish(x)
    if f:
        h = "ok" if f["st_std"] >= 2.2 else "ogoh" if f["st_std"] >= 1.6 else "xato"
        M.append(baho("jonlilik", h, f, f"ohang o'zgarishi {f['st_std']} yarim ton (≥2.2 jonli, <1.6 bir xil/robot); o'rtacha F0 {f['f0_median_hz']} Hz"))

    # 5. Balandlik va clipping
    L = ebur(a.ovoz)
    clip = int(np.sum(np.abs(x) >= 0.999))
    if L["lufs"] is not None:
        h = "ok" if -18 <= L["lufs"] <= -13 and (L["peak_dbtp"] is None or L["peak_dbtp"] <= -0.8) and clip < 10 else "ogoh" if -20 <= L["lufs"] <= -11 and clip < 200 else "xato"
        M.append(baho("balandlik", h, {**L, "clipping": clip}, f"{L['lufs']} LUFS (ovoz −16±2), cho'qqi {L['peak_dbtp']} dBTP (≤ −1), clipping {clip} namuna"))

    # 6. Musiqa/ovoz nisbati (yakuniy miksda)
    if a.miks:
        mw, mx = wav16(a.miks)
        n = min(len(mx), len(x))
        h20 = int(SR * 0.02)
        k = n // h20
        if k > 10:
            v = np.sqrt(np.mean(x[: k * h20].reshape(k, h20) ** 2, axis=1) + 1e-12)
            m = np.sqrt(np.mean(mx[: k * h20].reshape(k, h20) ** 2, axis=1) + 1e-12)
            vdb, mdb = 20 * np.log10(v), 20 * np.log10(m)
            nutq = vdb > np.percentile(vdb, 95) - 20
            jimm = vdb < np.percentile(vdb, 95) - 40
            if nutq.sum() > 10 and jimm.sum() > 5:
                fon = float(np.median(mdb[jimm]))
                ovz = float(np.median(mdb[nutq]))
                farq = round(ovz - fon, 1)
                h = "ok" if farq >= 9 else "ogoh" if farq >= 6 else "xato"
                M.append(baho("musiqa_ovoz", h, farq, f"nutq fondan {farq} dB baland (≥9 dB kerak; kam bo'lsa musiqa ovozni bosadi)"))
            else:
                M.append(baho("musiqa_ovoz", "ogoh", None, "ovoz pauzalari kam — fonni o'lchab bo'lmadi"))
        LM = ebur(a.miks)
        if LM["lufs"] is not None:
            h = "ok" if -16 <= LM["lufs"] <= -12 and (LM["peak_dbtp"] is None or LM["peak_dbtp"] <= -0.8) else "ogoh"
            M.append(baho("miks_balandlik", h, LM, f"miks {LM['lufs']} LUFS (−14±2), cho'qqi {LM['peak_dbtp']} dBTP"))
        os.unlink(mw)

    xs = [m["holat"] for m in M]
    natija["umumiy"] = "xato" if "xato" in xs else "ogoh" if "ogoh" in xs else "ok"
    natija["manba"] = "eshit.py: faster-whisper (mahalliy, bepul) + ffmpeg + numpy — Gemini ishlatilmaydi"
    natija["eslatma"] = "Raqamlar — taxmin. O'zbekchada Whisper zaif: xatolar ro'yxati yo'nalish beradi, so'zni ssenariy bilan solishtirib tekshir. Emotsiya mosligini bu vosita eshitmaydi — jonlilik (ohang) va pauzalar shu o'rinda."
    os.unlink(wav)
    s = json.dumps(natija, ensure_ascii=False, indent=1)
    if a.json:
        open(a.json, "w", encoding="utf-8").write(s)
    print(s)
    for m in M:
        print(f"[{m['holat'].upper():4}] {m['mezon']}: {m['izoh']}", file=sys.stderr)


if __name__ == "__main__":
    main()
