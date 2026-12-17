# 12 · Kinetik tipografiya (bold minimalizm): matn — asosiy vizual, har zarbada yangi harakat va rang — Ingliz tili.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

B = 60 / 123
SAH = [0, 2, 4, 6, 8, 10, 12, 15]           # zarbalar (sahna chegaralari)
DUR = SAH[-1] * B
Y, K, O, Q = (255, 212, 0), (14, 14, 14), (248, 246, 240), (232, 52, 40)
TEG = teg_rgba('12 · KINETIK TIPOGRAFIYA')

def fon(r): return np.full((H, W, 3), r, np.uint8)
big60 = kes_bosh(matn_rgba('60', 'anton', 1000, fill=(*K, 255)))
kun = [kes_bosh(matn_rgba(c, 'anton', 520, fill=(*O, 255))) for c in 'KUN']
soz = kes_bosh(matn_rgba('SO‘Z', 'anton', 300, fill=(*K, 255), tracking=6))
bir = kes_bosh(matn_rgba('BIR', 'anton', 380, fill=(*O, 255), tracking=4))
yangi = kes_bosh(matn_rgba('YANGI', 'anton', 380, fill=(*Y, 255), tracking=4))
til = kes_bosh(matn_rgba('TIL.', 'anton', 640, fill=(*Y, 255), tracking=4))
l1 = kes_bosh(matn_rgba('INGLIZ TILI · 60 KUN', 'inter_x', 58, fill=(*K, 255), tracking=10))
l2 = kes_bosh(matn_rgba('1-kun: bugun.', 'playfair_i', 120, wght=700, fill=(*K, 255)))
ech_o = kes_bosh(matn_rgba('HAR KUNI 10 TA', 'anton', 170, fill=(0, 0, 0, 0), stroke=3, stroke_fill=(*O, 255), tracking=4))
ech_s = kes_bosh(matn_rgba('HAR KUNI 10 TA', 'anton', 170, fill=(*Y, 255), tracking=4))
DIG = {}
def raqam(n):
    if n not in DIG: DIG[n] = kes_bosh(matn_rgba(f'{n:03d}', 'anton', 560, fill=(*K, 255), tracking=8))
    return DIG[n]

yoz = Yoz(yol('out/12_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS; b = t / B
    k = sum(1 for s in SAH if b >= s) - 1; tl = (b - SAH[k]) * B
    if k == 0:                       # zoom-punch: 3x → 1x, xiralik bilan
        img = fon(Y); x = e_expo(lin(tl, 0, 0.32)); s = 3.2 - 2.2 * x
        lay = transform(big60, s); ust(img, lay, W / 2, H * 0.5)
        if x < 0.95: img = zoom_blur(img, 0.12 * (1 - x))
        img = zoomla(img, 1 + 0.03 * tl)
    elif k == 1:                     # harflar sakrab tushadi
        img = fon(K); ws = [c.shape[1] for c in kun]; tot = sum(ws) + 20 * 2; x0 = W / 2 - tot / 2
        for j, c in enumerate(kun):
            p = lin(tl, 0.08 * j, 0.08 * j + 0.42)
            yb = H * 0.5 - (1 - e_back(p, 2.6)) * 900 if p > 0 else -999
            if p > 0: ust(img, c, x0 + ws[j] / 2, yb)
            x0 += ws[j] + 20
    elif k == 2:                     # takroriy kontur matn (echo) — o'rtasi to'liq
        img = fon(K); off = (tl / (2 * B)) * 190
        for r in range(-6, 7):
            y = H * 0.5 + r * 190 - off + 95
            lay = ech_s if r == 0 else ech_o
            ust(img, lay, W / 2, y, alpha=1.0 if r == 0 else max(0.15, 1 - abs(r) * 0.14))
    elif k == 3:                     # hisoblagich 000 → 600
        img = fon(O); n = int(600 * e_out(lin(tl, 0, 0.75), 3)); n = n // 10 * 10 if n < 600 else 600
        ust(img, raqam(n), W / 2, H * 0.43)
        a = e_out(lin(tl, 0.5, 0.75)); ust(img, soz, W / 2, H * 0.43 + 400 + 60 * (1 - a), alpha=a)
    elif k == 4:                     # ikki tomondan siljib kirish
        img = fon(Q); a = e_expo(lin(tl, 0, 0.35)); c = e_expo(lin(tl, 0.18, 0.5))
        ust(img, bir, W / 2 - (1 - a) * 1200, H * 0.40); ust(img, yangi, W / 2 + (1 - c) * 1300, H * 0.40 + 330)
        if 0.05 < tl < 0.3: img = harakat_blur(img, 60, 0)
    elif k == 5:                     # niqobli ochilish + vertikal cho'zilish
        img = fon(K); p = e_io(lin(tl, 0, 0.4))
        sy = 1 + 0.35 * math.sin(math.pi * lin(tl, 0.45, 0.85))
        lay = cv2.resize(til, (til.shape[1], int(til.shape[0] * sy)))
        h = lay.shape[0]; cut = int(h * p)
        if cut > 2: ust(img, lay[h - cut:], W / 2, H * 0.5 + h / 2 - cut / 2)
    else:                            # yakuniy lockup + chiziq chizish
        img = fon(Y); a = e_out(lin(tl, 0, 0.3)); ust(img, l1, W / 2, H * 0.42 - 20 * (1 - a), alpha=a)
        c = e_out(lin(tl, 0.2, 0.55)); ust(img, l2, W / 2, H * 0.50 + 30 * (1 - c), alpha=c)
        p = e_io(lin(tl, 0.5, 1.0)); x0, x1 = W / 2 - l2.shape[1] / 2, W / 2 + l2.shape[1] / 2
        if p > 0: cv2.line(img, (int(x0), int(H * 0.56)), (int(x0 + (x1 - x0) * p), int(H * 0.56)), K, 12, cv2.LINE_AA)
    # kesimda 1 kadrlik teskari chaqnash
    if k > 0 and tl < 1 / FPS: img = 255 - img
    img = grain(img, 5, i)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
m0 = beat_fazasi('mus_623.mp3', 123, 60)
sfx = [('sfx_772.mp3', 0.0, -8), (yol('aud/boom.wav'), 0.0, -8)]
sfx += [('sfx_3115.mp3', SAH[4] * B - 0.12, -10), ('sfx_2299.mp3', SAH[5] * B, -10), (yol('aud/tick.wav'), SAH[3] * B, -12), ('sfx_1490.mp3', SAH[2] * B - 0.1, -12)]
ovoz(yol('out/12_a.wav'), DUR, musiqa=('mus_623.mp3', m0, -3, 0.02, 0.5), sfx=sfx)
birlashtir(yol('out/12_v.mp4'), yol('out/12_a.wav'), yol('out/12-kinetik-tipografiya.mp4'))
print('OK', N)
