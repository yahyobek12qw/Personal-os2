#!/usr/bin/env python3
"""Studiya: Navoiy TTS — o'zbekcha hissiyotli ovoz va klon (CPU). O'rnatish: ovoz-sozlash.sh

Bitta gap:
  python3 ovoz-navoiy.py --matn "Salom!" --hissiyot xursand --chiqish salom.wav [--namuna egasi.wav]
Butun ssenariy (har satr o'z hissiyoti bilan, model bir marta yuklanadi):
  python3 ovoz-navoiy.py --satrlar satrlar.json --chiqish ovoz.wav --namuna egasi.wav
  satrlar.json: [{"matn": "...", "hissiyot": "kinoyali", "tezlik": 1.0, "pauza": 0.35, "namuna": "bola.wav", "gapiruvchi": "Jasur"}, ...]
  "aytilishi": TTS uchun yozilishi (masalan "Edyuflou"), "matn" esa subtitrda qoladi.
  Har satrda o'z "namuna"si bo'lishi mumkin — dialog: ayolga ayol, bolaga bola ovozi (yo'l satrlar.json ga nisbatan).
  Natija: ovoz.wav (24 kHz) + ovoz.vaqt.json (har satr boshlanishi/tugashi, sekund) — montaj va lip-sync uchun.
Hissiyotlar: xotirjam, xursand, g'amgin, jahldor, qo'rqqan, hayratda, pichirlab, mehribon, charchagan, kinoyali (--royxat)
--namuna: klon uchun 6–20 s toza yozuv (egasining roziligi bilan). Berilmasa — Navoiy demo ovozi.
CPU tezligi: RTF ≈ 6 (30 s ovoz ≈ 3 daqiqa, 2 yadro).
"""
from __future__ import annotations
import argparse, json, os, random, re, sys, time
from pathlib import Path

D = Path(os.environ.get("NAVOIY_DIR", "/home/claude/tts"))
sys.path.insert(0, str(D / "CosyVoice")); sys.path.insert(0, str(D / "CosyVoice" / "third_party" / "Matcha-TTS"))

def norm(t: str) -> str:
    t = t.replace("’", "'").replace("‘", "'").replace("ʻ", "'").replace("ʼ", "'").replace("`", "'")
    return re.sub(r"\s+", " ", t).strip()

def hissiyotlar():
    em = json.loads((D / "navoiy" / "emotions_40h.json").read_text())
    look = {}
    for e in em:
        look[e["uz"].lower()] = e
        for t in re.findall(r"\[(.*?)\]", e["tag"]): look[t.lower()] = e
    return em, look

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--matn"); ap.add_argument("--hissiyot", default="xotirjam"); ap.add_argument("--tezlik", type=float, default=1.0)
    ap.add_argument("--satrlar", type=Path); ap.add_argument("--namuna", type=Path, default=D / "navoiy" / "demo" / "warm_agent.wav")
    ap.add_argument("--chiqish", type=Path, default=Path("ovoz.wav")); ap.add_argument("--seed", type=int, default=1986)
    ap.add_argument("--royxat", action="store_true")
    a = ap.parse_args()
    em, look = hissiyotlar()
    if a.royxat:
        for e in em: print(e["uz"], e["tag"]); return
    satrlar = json.loads(a.satrlar.read_text()) if a.satrlar else [{"matn": a.matn, "hissiyot": a.hissiyot, "tezlik": a.tezlik}]
    for s in satrlar:
        if not s.get("matn"): raise SystemExit("matn bo'sh")
        if s.get("hissiyot", "xotirjam").lower() not in look: raise SystemExit(f"Noma'lum hissiyot: {s.get('hissiyot')}")
    import torch, torchaudio
    from cosyvoice.cli.cosyvoice import CosyVoice2
    random.seed(a.seed); torch.manual_seed(a.seed)
    t0 = time.time()
    m = CosyVoice2(str(D / "CosyVoice2-0.5B"), load_jit=False, load_trt=False, fp16=False)
    st = torch.load(D / "navoiy" / "emotion_600h_joint.pt", map_location="cpu", weights_only=True)
    for k in ("state_dict", "model", "llm"):
        if isinstance(st, dict) and isinstance(st.get(k), dict): st = st[k]
    m.model.llm.load_state_dict(st, strict=False); m.model.llm.eval()
    print(f"model yuklandi {time.time()-t0:.0f}s", file=sys.stderr)
    sr = m.sample_rate; qism = []; vaqt = []; t = 0.0
    for i, s in enumerate(satrlar):
        e = look[s.get("hissiyot", "xotirjam").lower()]
        torch.manual_seed(a.seed + i)
        ch = []
        with torch.inference_mode():
            nm = Path(s["namuna"]) if s.get("namuna") else a.namuna
            if a.satrlar and not nm.is_absolute(): nm = (a.satrlar.parent / nm).resolve()
            for r in m.inference_instruct2(norm(s.get("aytilishi") or s["matn"]), e["instruct"].strip() + "<|endofprompt|>", str(nm), stream=False, speed=float(s.get("tezlik", 1.0))):
                ch.append(r["tts_speech"].cpu())
        w = torch.cat(ch, dim=1); dur = w.shape[-1] / sr
        vaqt.append({"i": i, "matn": s["matn"], "hissiyot": e["uz"], "gapiruvchi": s.get("gapiruvchi", ""), "bosh": round(t, 3), "oxir": round(t + dur, 3)})
        qism.append(w); t += dur
        p = float(s.get("pauza", 0.3 if i < len(satrlar) - 1 else 0))
        if p > 0: qism.append(torch.zeros(1, int(p * sr))); t += p
        print(f"[{i+1}/{len(satrlar)}] {e['uz']} {dur:.2f}s", file=sys.stderr)
    out = torch.cat(qism, dim=1)
    a.chiqish.parent.mkdir(parents=True, exist_ok=True)
    torchaudio.save(str(a.chiqish), out, sr)
    a.chiqish.with_suffix(".vaqt.json").write_text(json.dumps({"sr": sr, "davomiylik": round(t, 3), "satrlar": vaqt}, ensure_ascii=False, indent=1))
    print(f"OK {a.chiqish} · {t:.1f}s · {time.time()-t0:.0f}s ishladi")

if __name__ == "__main__":
    main()
