#!/usr/bin/env python3
"""Kadr darvozasi (egasi qarori 2026-11-26): video render qilinishidan OLDIN har soniyadan bitta kadr.

  python3 kadrlar.py yasa  <render.js> <davomiylik_s> [--faqat 3,7,12] [--chiq kadr30]
      render.js — v4 kitining render skripti (node render*.js <papka> stills t1,t2,...).
      Kadrlar: t = 0.5, 1.5, 2.5 ... (har soniya o'rtasi), ko'pi bilan 60 ta. --faqat — faqat shu raqamli kadrlar qayta
      render qilinadi (nazoratchi qaytargan kadrlar), qolganlari o'zgarmaydi.
  Natija (--chiq papkada): k01.jpg … (540×960, yuklash uchun), varaq.jpg (raqamli kontakt varag'i, hammasi),
      tuzatilgan.jpg (faqat --faqat kadrlari), kadrlar.json [{"n":1,"t":0.5,"fayl":"k01.jpg"}].
"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont


def shrift(px):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, px)
    return ImageFont.load_default()


def varaq(fayllar, chiq, ustun=6):
    if not fayllar:
        return
    w, h = 270, 480
    qator = (len(fayllar) + ustun - 1) // ustun
    v = Image.new("RGB", (ustun * w, qator * (h + 34)), (18, 18, 22))
    d = ImageDraw.Draw(v)
    f = shrift(22)
    for i, (n, t, p) in enumerate(fayllar):
        im = Image.open(p).convert("RGB").resize((w, h))
        x, y = (i % ustun) * w, (i // ustun) * (h + 34)
        v.paste(im, (x, y + 34))
        d.text((x + 8, y + 5), f"#{n}  t={t:g}s", fill=(255, 214, 10), font=f)
        # matn zonasi chegaralari (uslub-v4): 288 px va pastki 480 px (1920 dan)
        for yy in (288, 1920 - 480):
            d.line([(x, y + 34 + yy * h // 1920), (x + w, y + 34 + yy * h // 1920)], fill=(255, 60, 60), width=1)
    v.save(chiq, quality=88)


def yasa(render, dur, faqat, papka):
    os.makedirs(papka, exist_ok=True)
    jami = max(1, min(60, int(float(dur))))
    vaqtlar = [(i + 1, i + 0.5) for i in range(jami)]
    tanlov = [x for x in vaqtlar if not faqat or x[0] in faqat]
    xom = os.path.join(papka, "_xom")
    os.makedirs(xom, exist_ok=True)
    subprocess.run(["node", render, xom, "stills", ",".join(f"{t:g}" for _, t in tanlov)], check=True)
    for n, t in tanlov:
        manba = os.path.join(xom, f"s_{t:05.2f}.jpg")
        if not os.path.exists(manba):
            sys.exit(f"kadr chiqmadi: {manba}")
        Image.open(manba).convert("RGB").resize((540, 960)).save(os.path.join(papka, f"k{n:02d}.jpg"), quality=90)
    royxat = [(n, t, os.path.join(papka, f"k{n:02d}.jpg")) for n, t in vaqtlar if os.path.exists(os.path.join(papka, f"k{n:02d}.jpg"))]
    varaq(royxat, os.path.join(papka, "varaq.jpg"))
    if faqat:
        varaq([x for x in royxat if x[0] in faqat], os.path.join(papka, "tuzatilgan.jpg"), ustun=min(6, len(faqat)))
    json.dump([{"n": n, "t": t, "fayl": f"k{n:02d}.jpg"} for n, t, _ in royxat], open(os.path.join(papka, "kadrlar.json"), "w"))
    print(json.dumps({"kadrlar": len(royxat), "qayta": [n for n, _ in tanlov], "varaq": os.path.join(papka, "varaq.jpg")}))


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 3 or a[0] != "yasa":
        sys.exit(__doc__)
    faqat, chiq = [], "kadr30"
    if "--faqat" in a:
        faqat = [int(x) for x in a[a.index("--faqat") + 1].split(",") if x.strip()]
    if "--chiq" in a:
        chiq = a[a.index("--chiq") + 1]
    yasa(a[1], a[2], faqat, chiq)
