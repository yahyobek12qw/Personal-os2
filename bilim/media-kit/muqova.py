#!/usr/bin/env python3
"""Video muqovasi (cover/thumbnail) — har loyihaning tasdiqlangan brend tilida (bilim/uslub-v3.md).

Ishlatish:
  python3 muqova.py --loyiha avtomobil --fon kadr.jpg --sarlavha "QIZILDA O'TDINGIZMI?" \
      --ikkinchi "1 320 000 SO'M" --yorliq "YO'L TAHLILI · 07" --chiqish muqova.jpg [--olcham shorts|uzun] [--fokus 0.5,0.4]

  --fon      — fon rasmi: videodagi eng kuchli kadr (ffmpeg -ss T -i video.mp4 -frames:v 1 kadr.jpg) yoki AI fon (Cloudflare FLUX, 1024×1024)
  --sarlavha — asosiy 2–5 so'z (katta), --ikkinchi — urg'u qatori (raqam, burilish), --yorliq — kichik tag
  --fokus    — fonning qaysi nuqtasi markazda qolsin (0..1, 0..1), standart 0.5,0.45
Chiqish: shorts — 1080×1920 (Instagram Reels muqovasi + YouTube Shorts), uzun — 1280×720 (YouTube).
Xavfsiz zona: Instagram profil to'rida muqova 3:4 qirqiladi (y 240–1680) — matn shu oraliqda, chetdan ≥ 70 px.
Shriftlar Google Fonts (OFL) repodan bir marta yuklanadi: ~/.cache/muqova-fonts
"""
import argparse, os, sys, urllib.request
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter, ImageEnhance

GF = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
SHRIFT = {
    'oswald': 'oswald/Oswald%5Bwght%5D.ttf', 'archivo': 'archivoblack/ArchivoBlack-Regular.ttf',
    'playfair': 'playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf', 'iserif_i': 'instrumentserif/InstrumentSerif-Italic.ttf',
    'dmserif': 'dmserifdisplay/DMSerifDisplay-Regular.ttf', 'inter': 'inter/Inter%5Bopsz,wght%5D.ttf',
    'bebas': 'bebasneue/BebasNeue-Regular.ttf', 'mono_b': 'ibmplexmono/IBMPlexMono-Bold.ttf',
}
# Loyiha brend tili (uslub-v3): sarlavha shrifti, og'irlik, katta harf, 1-qator rangi, urg'u rangi, tag (fon, matn), panel
BREND = {
    'avtomobil':       dict(f='oswald', w=700, upper=True, c1='#FFFFFF', c2='#FFC400', f2=None, tag=('#FFC400', '#111111'), panel=(10, 12, 16)),
    'multik':          dict(f='playfair', w=900, upper=False, c1='#EDE6D6', c2='#C8102E', f2='iserif_i', tag=('#1A1410', '#EDE6D6'), panel=(20, 14, 10), sepia=True),
    'ingliz-tili':     dict(f='inter', w=800, upper=False, c1='#FFFFFF', c2='#3DDC97', f2=None, tag=('#0E1116', '#3DDC97'), panel=(8, 10, 14)),
    'qurilish-global': dict(f='archivo', w=None, upper=True, c1='#FFFFFF', c2='#FF7A1A', f2=None, tag=('#FF7A1A', '#091A2C'), panel=(9, 26, 44)),
    'qurilish-uz':     dict(f='dmserif', w=None, upper=False, c1='#F2E3C6', c2='#E9C46A', f2=None, tag=('#C8553D', '#F2E3C6'), panel=(36, 25, 20)),
    'kino':            dict(f='bebas', w=None, upper=True, c1='#FFC83D', c2='#E63946', f2=None, tag=('#E63946', '#F4ECD8'), panel=(16, 10, 22)),
}
KESH = os.path.expanduser('~/.cache/muqova-fonts')


def shrift(nom, size, wght=None):
    os.makedirs(KESH, exist_ok=True)
    p = os.path.join(KESH, nom + '.ttf')
    if not os.path.exists(p):
        urllib.request.urlretrieve(GF + SHRIFT[nom], p)
    f = ImageFont.truetype(p, size)
    if wght:
        try:  # o'zgaruvchan shrift: og'irlik o'qi — wght, qolganlari standart qiymatda
            f.set_variation_by_axes([wght if b'eight' in a.get('name', b'') else (a.get('maximum', 0) if b'ptical' in a.get('name', b'') else a.get('default', 0)) for a in f.get_variation_axes()])
        except Exception:
            pass
    return f


def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def fon_tayyorla(path, W, H, fokus, sepia=False):
    im = Image.open(path).convert('RGB')
    s = max(W / im.width, H / im.height)
    im = im.resize((max(W, round(im.width * s)), max(H, round(im.height * s))), Image.LANCZOS)
    if s > 1.2:  # AI 1024² yoki kichik kadr kattalashtirilgan — yumshoq sharpen
        im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
    fx, fy = fokus
    x = int(min(max(0, im.width * fx - W / 2), im.width - W)); y = int(min(max(0, im.height * fy - H / 2), im.height - H))
    im = im.crop((x, y, x + W, y + H))
    if sepia:
        g = im.convert('L'); im = Image.merge('RGB', [g.point(lambda v: min(255, v * 1.07)), g.point(lambda v: v * 0.93), g.point(lambda v: v * 0.78)])
    im = ImageEnhance.Contrast(im).enhance(1.08)
    return im


def gradient(W, H, panel, y0, y1, kuch=0.82):
    """y0..y1 oralig'ida pastga qarab quyuqlashadigan panel (matn o'qilishi uchun) + yengil vinyetka."""
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for y in range(H):
        if y < y0 - 260: a = 0
        elif y < y0: a = (y - (y0 - 260)) / 260 * kuch * 0.75
        elif y <= y1: a = kuch
        elif y < y1 + 220: a = kuch * (1 - (y - y1) / 220) + 0.0
        else: a = 0
        d.line([(0, y), (W, y)], fill=int(255 * a))
    v = Image.new('L', (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-W * 0.25, -H * 0.12, W * 1.25, H * 1.12], fill=255)
    v = v.filter(ImageFilter.GaussianBlur(W // 6))
    vin = Image.eval(v, lambda p: int((255 - p) * 0.55))
    m = ImageChops.lighter(m, vin)
    return Image.new('RGB', (W, H), panel), m


def qatorlar(matn, f, maxw, d):
    sozlar, out, q = matn.split(), [], ''
    for s in sozlar:
        t = (q + ' ' + s).strip()
        if d.textlength(t, font=f) <= maxw or not q: q = t
        else: out.append(q); q = s
    if q: out.append(q)
    return out


def sigdir(matn, nom, wght, maxw, max_q, katta, kichik, d):
    for size in range(katta, kichik - 1, -4):
        f = shrift(nom, size, wght)
        l = qatorlar(matn, f, maxw, d)
        if len(l) <= max_q and all(d.textlength(x, font=f) <= maxw for x in l): return f, l, size
    f = shrift(nom, kichik, wght); return f, qatorlar(matn, f, maxw, d), kichik


def yoz_soya(img, xy, matn, f, rang, stroke=0, soya=18):
    W, H = img.size
    s = Image.new('L', (W, H), 0); ImageDraw.Draw(s).text(xy, matn, font=f, fill=200, stroke_width=stroke + 4)
    s = s.filter(ImageFilter.GaussianBlur(soya))
    img.paste((0, 0, 0), (0, 0), s)
    ImageDraw.Draw(img).text(xy, matn, font=f, fill=rang, stroke_width=stroke, stroke_fill=(0, 0, 0))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--loyiha', required=True); ap.add_argument('--fon', required=True); ap.add_argument('--sarlavha', required=True)
    ap.add_argument('--ikkinchi', default=''); ap.add_argument('--yorliq', default=''); ap.add_argument('--chiqish', required=True)
    ap.add_argument('--olcham', default='shorts', choices=['shorts', 'uzun']); ap.add_argument('--fokus', default='0.5,0.45')
    a = ap.parse_args()
    B = BREND.get(a.loyiha, BREND['avtomobil'])
    W, H = (1080, 1920) if a.olcham == 'shorts' else (1280, 720)
    fokus = tuple(float(x) for x in a.fokus.split(','))
    img = fon_tayyorla(a.fon, W, H, fokus, B.get('sepia', False))
    d = ImageDraw.Draw(img)
    up = (lambda t: t.upper()) if B['upper'] else (lambda t: t)
    s1, s2 = up(a.sarlavha.strip()), up(a.ikkinchi.strip())
    if a.olcham == 'shorts':
        maxw, x0 = W - 2 * 80, 80
        f1, l1, z1 = sigdir(s1, B['f'], B['w'], maxw, 3, 168, 84, d)
        f2, l2, z2 = sigdir(s2, B['f2'] or B['f'], B['w'], maxw, 2, int(z1 * 0.82), 64, d) if s2 else (None, [], 0)
        lh1, lh2 = int(z1 * 1.06), int(z2 * 1.08)
        blok = len(l1) * lh1 + (24 + len(l2) * lh2 if l2 else 0)
        bosh = max(470, min(1560 - blok, 1180 - blok // 2))  # 3:4 to'r xavfsiz zonasi ichida, markazdan biroz pastroq
        panel, mask = gradient(W, H, B['panel'], bosh - 60, bosh + blok + 40)
        img = Image.composite(panel, img, mask); d = ImageDraw.Draw(img)
        if a.yorliq:
            ft = shrift('mono_b', 40)
            tw = d.textlength(a.yorliq.upper(), font=ft); ty = bosh - 120
            d.rounded_rectangle([x0, ty, x0 + tw + 44, ty + 66], radius=14, fill=rgb(B['tag'][0]))
            d.text((x0 + 22, ty + 10), a.yorliq.upper(), font=ft, fill=rgb(B['tag'][1]))
        y = bosh
        for t in l1: yoz_soya(img, (x0, y), t, f1, rgb(B['c1']), stroke=2 if B['upper'] else 0); y += lh1
        if l2:
            y += 24
            for t in l2: yoz_soya(img, (x0, y), t, f2, rgb(B['c2']), stroke=2 if B['upper'] else 0); y += lh2
    else:
        maxw, x0 = int(W * 0.62), 64
        f1, l1, z1 = sigdir(s1, B['f'], B['w'], maxw, 3, 124, 60, d)
        f2, l2, z2 = sigdir(s2, B['f2'] or B['f'], B['w'], maxw, 2, int(z1 * 0.8), 48, d) if s2 else (None, [], 0)
        lh1, lh2 = int(z1 * 1.05), int(z2 * 1.08)
        blok = len(l1) * lh1 + (16 + len(l2) * lh2 if l2 else 0)
        bosh = max(110, (H - blok) // 2 + 30)
        panel = Image.new('RGB', (W, H), B['panel']); mask = Image.linear_gradient('L').rotate(90).resize((W, H)).point(lambda p: int(p * 0.85))
        img = Image.composite(panel, img, mask); d = ImageDraw.Draw(img)
        if a.yorliq:
            ft = shrift('mono_b', 30); tw = d.textlength(a.yorliq.upper(), font=ft)
            d.rounded_rectangle([x0, bosh - 74, x0 + tw + 32, bosh - 26], radius=10, fill=rgb(B['tag'][0]))
            d.text((x0 + 16, bosh - 68), a.yorliq.upper(), font=ft, fill=rgb(B['tag'][1]))
        y = bosh
        for t in l1: yoz_soya(img, (x0, y), t, f1, rgb(B['c1']), stroke=2 if B['upper'] else 0, soya=12); y += lh1
        if l2:
            y += 16
            for t in l2: yoz_soya(img, (x0, y), t, f2, rgb(B['c2']), stroke=2 if B['upper'] else 0, soya=12); y += lh2
    img.save(a.chiqish, 'JPEG', quality=90, optimize=True, progressive=True)
    print('TAYYOR', a.chiqish, img.size, os.path.getsize(a.chiqish), 'bayt')


if __name__ == '__main__':
    main()
