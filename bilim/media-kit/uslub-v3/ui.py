# Uslub kadrlari uchun umumiy grafik yordamchilar (1080x1920, PIL + kit).
import sys, math
sys.path.insert(0, '/home/claude/pin'); sys.path.insert(0, '/home/claude/demo')
from kit import *  # W, H, matn_rgba, kes_bosh, ust, transform, grade, grain, vignette, cover, FONTS
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np

def T(text, f, size, col=(255, 255, 255), wght=None, track=0, shadow=None, stroke=0, stroke_col=(0, 0, 0)):
    kw = dict(fill=tuple(col) + (255,), pad=12, tracking=track)
    if wght: kw['wght'] = wght
    if shadow: kw['shadow'] = shadow
    if stroke: kw.update(stroke=stroke, stroke_fill=tuple(stroke_col) + (255,))
    return kes_bosh(matn_rgba(text, f, size, **kw))

def put(img, rgba, x, y, anchor='c', alpha=1.0):
    """anchor: c (markaz), l (chap-o'rta), lt (chap-yuqori)"""
    h, w = rgba.shape[:2]
    if anchor == 'l': x += w / 2
    elif anchor == 'lt': x += w / 2; y += h / 2
    elif anchor == 'r': x -= w / 2
    return ust(img, rgba, x, y, alpha=alpha)

def pil(img): return Image.fromarray(img).convert('RGBA')
def arr(p): return np.array(p.convert('RGB'))

def rrect(size, r, fill, outline=None, width=0):
    p = Image.new('RGBA', size, (0, 0, 0, 0)); d = ImageDraw.Draw(p)
    d.rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), r, fill=fill, outline=outline, width=width)
    return np.array(p)

def soya(rgba, r=24, off=(0, 14), a=0.55):
    """RGBA elementga yumshoq soya (yangi kattaroq RGBA qaytaradi)"""
    h, w = rgba.shape[:2]; pad = r * 3
    out = Image.new('RGBA', (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    sh = Image.new('RGBA', (w, h), (0, 0, 0, int(255 * a))); sh.putalpha(Image.fromarray(rgba[..., 3]).point(lambda v: int(v * a)))
    out.paste(sh, (pad + off[0], pad + off[1]), sh); out = out.filter(ImageFilter.GaussianBlur(r))
    out.alpha_composite(Image.fromarray(rgba), (pad, pad)); return np.array(out)

def gradient(img, y0, y1, a0, a1, col=(0, 0, 0)):
    """vertikal qoraytirish: y0 da a0, y1 da a1 shaffoflik"""
    f = img.astype(np.float32); n = img.shape[0]
    ys = np.arange(n); a = np.clip((ys - y0) / max(1, (y1 - y0)), 0, 1); a = a0 + (a1 - a0) * a
    a[(ys < min(y0, y1)) if y0 < y1 else (ys > y0)] = a0
    a = a[:, None, None]; f = f * (1 - a) + np.array(col, np.float32) * a
    return np.clip(f, 0, 255).astype(np.uint8)

def qorayt(img, y0, y1, a, col=(0, 0, 0), yumshoq=120):
    """[y0,y1] oralig'ini qoraytirish, chetlari yumshoq"""
    ys = np.arange(img.shape[0]).astype(np.float32)
    m = np.clip(np.minimum((ys - (y0 - yumshoq)) / yumshoq, ((y1 + yumshoq) - ys) / yumshoq), 0, 1) * a
    f = img.astype(np.float32) * (1 - m[:, None, None]) + np.array(col, np.float32) * m[:, None, None]
    return np.clip(f, 0, 255).astype(np.uint8)

def chiziq(p, pts, col, w=4, dash=None):
    d = ImageDraw.Draw(p)
    if not dash:
        d.line(pts, fill=col, width=w, joint='curve'); return
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); n = int(L // (dash[0] + dash[1])) + 1
        for k in range(n):
            a = k * (dash[0] + dash[1]) / L; b = min(1, (k * (dash[0] + dash[1]) + dash[0]) / L)
            if a >= 1: break
            d.line((x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b), fill=col, width=w)

def strelka_uch(p, p0, p1, col, w=4, s=22):
    d = ImageDraw.Draw(p); dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L
    a = (p1[0] - ux * s - uy * s * 0.6, p1[1] - uy * s + ux * s * 0.6); b = (p1[0] - ux * s + uy * s * 0.6, p1[1] - uy * s - ux * s * 0.6)
    d.polygon([p1, a, b], fill=col)

def glow(img, layer_rgba, r=18, kuch=1.0):
    """yorug' chiziq qatlamiga nur (glow) qo'shib qo'yish"""
    L = Image.fromarray(layer_rgba); g = L.filter(ImageFilter.GaussianBlur(r))
    base = Image.fromarray(img).convert('RGBA')
    ga = np.array(g).astype(np.float32); ga[..., 3] *= kuch; g = Image.fromarray(np.clip(ga, 0, 255).astype(np.uint8))
    base.alpha_composite(g); base.alpha_composite(L); return np.array(base.convert('RGB'))

def don(img, k=8, seed=1):
    r = np.random.default_rng(seed).normal(0, k, img.shape[:2])[..., None]
    return np.clip(img.astype(np.float32) + r, 0, 255).astype(np.uint8)

def varaq3(paths, out, w=560, gap=24, bg=(18, 18, 20), sarlavha=None):
    ims = [Image.open(p).convert('RGB').resize((w, int(w * 16 / 9)), Image.LANCZOS) for p in paths]
    top = 90 if sarlavha else 0
    c = Image.new('RGB', (len(ims) * w + (len(ims) + 1) * gap, ims[0].height + 2 * gap + top), bg)
    for i, im in enumerate(ims): c.paste(im, (gap + i * (w + gap), gap + top))
    if sarlavha:
        t = Image.fromarray(T(sarlavha, 'inter_b', 40, (235, 235, 235)))
        c.paste(t, (gap, 24), t)
    c.save(out, quality=92)
