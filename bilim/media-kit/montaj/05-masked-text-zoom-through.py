# 05 · Masked text + zoom-through (harf ichidan sahnaga o'tish) — Ingliz tili.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

DUR = 9.0
src = yol('f') + '/'
A = klip(src + '19248.mp4', 2.0, 5.0, fx=0.45, fy=0.83, zoom=1.75, fps=30)
Bm = klip(src + '19742.mp4', 3.0, 5.0, fx=0.5, fy=0.5, fps=30)
TEG = teg_rgba('05 · MASKED TEXT + ZOOM-THROUGH')

# so'z niqobi: har harf alohida (kirish animatsiyasi uchun)
WORD = 'LONDON'; SZ = 318
f = font('anton', SZ)
widths = [f.getlength(c) for c in WORD]; TR = 8
tot = sum(widths) + TR * (len(WORD) - 1)
x0 = (W - tot) / 2; ybase = H * 0.47
harf = []
x = x0
for c, cw in zip(WORD, widths):
    r = matn_rgba(c, 'anton', SZ, pad=0)
    harf.append((r[..., 3].astype(np.float32) / 255, x))
    x += cw + TR
hh = harf[0][0].shape[0]

def niqob_soz(t):
    m = np.zeros((H, W), np.float32)
    for k, (a, xx) in enumerate(harf):
        p = e_out(lin(t, 0.1 + k * 0.08, 0.6 + k * 0.08), 4)
        if p <= 0: continue
        dy = int(170 * (1 - p)); y = int(ybase - hh / 2 + dy)
        h, w = a.shape
        # pastki chiziq bo'yicha kesish (harf "teshikdan" chiqadi)
        clip = int(ybase + hh / 2 - y)
        aa = a[:max(0, min(h, clip))] * p
        y0, x1 = max(0, y), int(xx)
        hs = min(aa.shape[0], H - y0); ws = min(w, W - x1)
        m[y0:y0 + hs, x1:x1 + ws] = np.maximum(m[y0:y0 + hs, x1:x1 + ws], aa[:hs, :ws])
    return m

full = niqob_soz(5.0)
dt = cv2.distanceTransform((full > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
# eng qalin chiziq — markazdagi harflarda
dt[:, :int(W * 0.3)] = 0; dt[:, int(W * 0.7):] = 0
py, px = np.unravel_index(np.argmax(dt), dt.shape); px, py = float(px), float(py)
print('nuqta', px, py, dt.max())

yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]; xx_ = np.linspace(0, 1, W, dtype=np.float32)[None, :]
BG = np.zeros((H, W, 3), np.float32); BG[...] = (11, 14, 30)
BG += (np.exp(-((xx_ - 0.5) ** 2 + (yy - 0.45) ** 2) / 0.08) * 28)[..., None] * np.array([0.6, 0.7, 1.4], np.float32)
BG = BG.astype(np.uint8)
kap = kes_bosh(matn_rgba('INGLIZ TILI · 60 KUN', 'inter_b', 34, fill=(200, 210, 255, 255), tracking=10))
kap2 = kes_bosh(matn_rgba('so‘z #12', 'iserif_i', 54, fill=(230, 235, 255, 255)))

# so'z kartasi
c1 = kes_bosh(matn_rgba('BUGUNGI SO‘Z', 'inter_b', 34, fill=(255, 214, 120, 255), tracking=12))
c2 = kes_bosh(matn_rgba('gloomy', 'playfair_i', 210, wght=700, fill=(255, 255, 255, 255), shadow=(0, 6, 18, (0, 0, 0, 200))))
c3 = kes_bosh(matn_rgba('/ˈɡluː.mi/', 'inter', 52, fill=(220, 225, 255, 255)))
c4 = kes_bosh(matn_rgba('g‘amgin, qorong‘i, xira', 'inter_b', 56, fill=(255, 255, 255, 255), shadow=(0, 3, 8, (0, 0, 0, 200))))
c5 = kes_bosh(matn_rgba('“London is gloomy today.”', 'iserif_i', 62, fill=(255, 225, 160, 255), shadow=(0, 3, 8, (0, 0, 0, 200))))

T_Z0, T_Z1, T_CUT = 2.3, 3.15, 4.7
yoz = Yoz(yol('out/05_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    if t < T_Z1:
        m = niqob_soz(t)
        push = 1 + 0.12 * e_io(lin(t, 0.6, T_Z0))
        z = e_in(lin(t, T_Z0, T_Z1), 3.2)
        s = push * (1 + 55 * z)
        M = cv2.getRotationMatrix2D((px, py), 0, s); M[0, 2] += z * (W / 2 - px); M[1, 2] += z * (H / 2 - py)
        mm = cv2.warpAffine(m, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
        foot = olib(A, t)
        foot = zoomla(foot, 1.35 - 0.3 * z, dy=-470 * (1 - e_io(z)))
        foot = grade(foot, kontrast=1.15, sat=1.25, yorq=0.04)
        if z > 0.05: foot = zoom_blur(foot, 0.18 * math.sin(math.pi * z))
        img = (BG.astype(np.float32) * (1 - mm) + foot.astype(np.float32) * mm).astype(np.uint8)
        ak = e_out(lin(t, 0.5, 0.9)) * (1 - lin(t, T_Z0, T_Z0 + 0.25))
        ust(img, kap, W / 2, H * 0.47 - hh / 2 * push - 60, alpha=ak)
        ust(img, kap2, W / 2, H * 0.47 + hh / 2 * push + 70, alpha=ak)
    elif t < T_CUT:
        tt = t - T_Z1
        img = olib(A, t); img = zoomla(img, 1.05 + 0.05 * tt)
        img = grade(img, kontrast=1.15, sat=1.2, yorq=0.03)
        w = e_in(lin(t, T_CUT - 0.25, T_CUT), 2.4)
        if w > 0: img = harakat_blur(zoomla(img, 1.0, dx=-1400 * w), 800 * w, 0)
    else:
        tb = t - T_CUT
        img = olib(Bm, tb)
        w = 1 - e_out(lin(tb, 0, 0.28), 2.4)
        if w > 0: img = harakat_blur(zoomla(img, 1.0, dx=1400 * w), 800 * w, 0)
        img = zoomla(img, 1.04 + 0.03 * tb)
        img = grade(img, kontrast=1.1, sat=1.1)
        img = vignette(img, 0.55)
        ys = [0.56, 0.635, 0.715, 0.775, 0.845]
        for k, (c, y) in enumerate(zip([c1, c2, c3, c4, c5], ys)):
            a = e_out(lin(tb, 0.35 + k * 0.28, 0.75 + k * 0.28))
            ust(img, c, W / 2, H * y + 26 * (1 - a), alpha=a)
    img = grain(img, 5, i)
    if t > DUR - 0.4: img = (img * (1 - lin(t, DUR - 0.4, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
m0 = 12.0
ovoz(yol('out/05_a.wav'), DUR, musiqa=('mus_121.mp3', m0, -5, 0.4, 0.6),
     sfx=[(yol('aud/riser.wav'), T_Z0 - 1.2, -12), ('sfx_3115.mp3', T_Z0 + 0.25, -7), (yol('aud/boom.wav'), T_Z1 - 0.02, -10),
          ('sfx_1490.mp3', T_CUT - 0.33, -8), ('sfx_2350.mp3', T_CUT + 0.6, -14)])
birlashtir(yol('out/05_v.mp4'), yol('out/05_a.wav'), yol('out/05-masked-text-zoom-through.mp4'))
print('OK', N)
