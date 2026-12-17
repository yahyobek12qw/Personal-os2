# 08 · Glitch / RGB split o'tishlari + "negative" (difference) matn — Qurilish Global (kelajak shahri).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

B = 60 / 144
CUTS = [0.0, 7 * B, 13 * B]; DUR = 21 * B + 0.25
src = yol('f') + '/'
clips = [klip(src + '364320.mp4', 1.0, 3.2, fps=30), klip(src + '335582.mp4', 0.0, 3.0, fps=30), klip(src + '28860.mp4', 2.0, 4.0, fx=0.45, fps=30)]
TEG = teg_rgba('08 · GLITCH + NEGATIVE MATN')
rng = np.random.default_rng(5)

def glitch(img, k, i):
    """k 0..1 — kuchi. Kanal siljishi, gorizontal bo'lak siljishlari, blok "datamosh", skan chiziqlar."""
    if k <= 0: return img
    o = rgb_split(img, 30 * k * (1 if i % 2 else -1), 4 * k)
    n = int(4 + 14 * k)
    for _ in range(n):
        y = int(rng.uniform(0, H)); hh = int(rng.uniform(8, 120 * k + 10)); dx = int(rng.normal(0, 160 * k))
        y1 = min(H, y + hh); o[y:y1] = np.roll(o[y:y1], dx, axis=1)
    for _ in range(int(6 * k)):
        bw, bh = int(rng.uniform(60, 260)), int(rng.uniform(20, 120)); x, y = int(rng.uniform(0, W - bw)), int(rng.uniform(0, H - bh))
        sx, sy = int(np.clip(x + rng.normal(0, 200), 0, W - bw)), int(np.clip(y + rng.normal(0, 200), 0, H - bh))
        o[y:y + bh, x:x + bw] = o[sy:sy + bh, sx:sx + bw]
    o[::3] = (o[::3].astype(np.float32) * (1 - 0.35 * k)).astype(np.uint8)
    if k > 0.6 and rng.random() < 0.5:  # rang inversiyasi chaqnashi
        y = int(rng.uniform(0, H * 0.8)); o[y:y + int(H * 0.2)] = 255 - o[y:y + int(H * 0.2)]
    return o

def diff_matn(img, rgba, x, y):
    """Difference blend: matn ostidagi video rangi teskari (oq matn → inversiya)."""
    h, w = rgba.shape[:2]; x0, y0 = int(x - w / 2), int(y - h / 2)
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
    a = rgba[ya - y0:yb - y0, xa - x0:xb - x0, 3:4].astype(np.float32) / 255
    reg = img[ya:yb, xa:xb].astype(np.float32)
    img[ya:yb, xa:xb] = (reg * (1 - a) + np.abs(255 - reg) * a).astype(np.uint8)
    return img

big = kes_bosh(matn_rgba('2050', 'archivo', 400, fill=(255, 255, 255, 255), tracking=-6))
w2 = kes_bosh(matn_rgba('SHAHARLAR', 'unbounded', 120, wght=900, fill=(255, 255, 255, 255), tracking=4))
w3a = kes_bosh(matn_rgba('QANDAY', 'unbounded', 150, wght=900, fill=(255, 255, 255, 255), tracking=2))
w3b = kes_bosh(matn_rgba('BO‘LADI?', 'unbounded', 150, wght=900, fill=(0, 255, 210, 255), tracking=2))
kick = kes_bosh(matn_rgba('QURILISH · KELAJAK', 'mono_b', 40, fill=(0, 255, 210, 255), tracking=8))

yoz = Yoz(yol('out/08_v.mp4'))
N = int(DUR * FPS)
sfx = []
for c in CUTS[1:]: sfx += [(fyol('aud/glitch{int(c * 10) % 4}.wav'), c - 0.12, -6), ('sfx_2299.mp3', c, -10)]
sfx += [(yol('aud/glitch0.wav'), 0, -8), (yol('aud/glitch3.wav'), 21 * B - 0.15, -6)]
for i in range(N):
    t = i / FPS
    k = sum(1 for c in CUTS if t >= c) - 1; tl = t - CUTS[k]
    img = olib(clips[k], tl)
    img = zoomla(img, 1.06 + 0.05 * tl / 3)
    img = grade(img, kontrast=1.2, sat=1.1, teal=0.35, yorq=-0.03)
    # glitch kuchi: kesim atrofida + zarbalarda qisqa "tutilish"
    g = 0
    for c in CUTS[1:] + [0.0, 21 * B]:
        d = abs(t - c); g = max(g, 1 - d / 0.18) if d < 0.18 else g
    bt = (t / B) % 1
    if bt < 0.06 and rng.random() < 0.6: g = max(g, 0.25)
    if t > 21 * B - 0.1: img = (img * 0.1).astype(np.uint8)
    # matnlar
    if k == 0:
        a = lin(tl, 0.25, 0.3)
        if a > 0:
            img = diff_matn(img, transform(big, 1 + 0.05 * tl), W / 2, H * 0.47)
            ust(img, kick, W / 2, H * 0.47 - big.shape[0] / 2 - 40, alpha=e_out(lin(tl, 0.6, 0.9)))
    elif k == 1:
        n = int(len('SHAHARLAR') * lin(tl, 0.15, 0.75))
        if n:
            lay = kes_bosh(matn_rgba('SHAHARLAR'[:n], 'unbounded', 120, wght=900, fill=(255, 255, 255, 255), tracking=4))
            ust(img, lay, W / 2 - (w2.shape[1] - lay.shape[1]) / 2, H * 0.5)
    else:
        ust(img, w3a, W / 2, H * 0.44, alpha=clamp(lin(tl, 0.1, 0.14)))
        img = diff_matn(img, w3b, W / 2, H * 0.44 + 170) if tl > 0.5 else img
    img = glitch(img, g, i)
    img = grain(img, 6, i)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
m0 = beat_fazasi('mus_157.mp3', 144, 30)
ovoz(yol('out/08_a.wav'), DUR, musiqa=('mus_157.mp3', m0, -4, 0.05, 0.3), sfx=sfx)
birlashtir(yol('out/08_v.mp4'), yol('out/08_a.wav'), yol('out/08-glitch-negative-text.mp4'))
print('OK', N)
