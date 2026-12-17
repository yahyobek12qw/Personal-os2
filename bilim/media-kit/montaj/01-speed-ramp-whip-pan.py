# 01 · Speed ramp + whip pan (Avtomobil). Musiqa zarbasiga: kesimlar 8 va 13-zarbada, sarlavha 15-zarbada.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

B = 60 / 123
T_CUT1, T_CUT2, T_TITLE, DUR = 8 * B, 13 * B, 15 * B, 20 * B
src = yol('f') + '/'
A = klip(src + '377567.mp4', 0.6, 6.0, fx=0.5, fy=0.55, fps=24)          # mashina, quyosh botishi
Bk = klip(src + '337432.mp4', 1.0, 6.0, fx=0.56, fy=0.6, zoom=1.0, fps=30)  # yaqin plan: g'ildirak va motor
C = klip(src + '190482.mp4', 0.0, 9.0, fx=0.5, fy=0.5, fps=30)           # tungi shahar chiziqlari
oA, oB = Oqim(A), Oqim(Bk)
TEG = teg_rgba('01 · SPEED RAMP + WHIP PAN')

# vaqt xaritasi: chiqish t → manba t (tezlik integrali)
def manba_vaqti(t, segs):
    s, prev = 0.0, 0.0
    for t1, v0, v1 in segs:
        if t <= t1:
            x = (t - prev) / max(1e-6, t1 - prev); dt = t - prev
            return s + dt * (v0 + (v1 - v0) * x / 2)
        s += (t1 - prev) * (v0 + v1) / 2; prev = t1
    return s
SA = [(1.55, 1.0, 1.0), (2.15, 1.0, 0.18), (3.45, 0.18, 0.18), (T_CUT1, 0.18, 2.4)]
SB = [(0.25, 2.4, 1.0), (1.2, 1.0, 1.0), (1.55, 1.0, 0.2), (T_CUT2 - T_CUT1, 0.2, 2.6)]

title = kes_bosh(matn_rgba('TEZLIK', 'anton', 330, fill=(255, 255, 255, 255), tracking=6))
sub = kes_bosh(matn_rgba('NAZORATDA BO‘LSIN', 'inter_x', 52, fill=(255, 214, 10, 255), tracking=10))
yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
GRAD = 1 - 0.55 * np.exp(-((yy - 0.36) / 0.13) ** 2)
yoz = Yoz(yol('out/01_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    if t < T_CUT1:
        st = manba_vaqti(t, SA); img = oA(st, 24)
        img = zoomla(img, 1.0 + 0.06 * e_io(t / T_CUT1))
        w = e_in(lin(t, T_CUT1 - 0.32, T_CUT1), 2.4)          # whip chiqish
        if w > 0: img = harakat_blur(zoomla(img, 1.0, dx=-1500 * w), 900 * w, 0, n=14)
    elif t < T_CUT2:
        tb = t - T_CUT1; st = manba_vaqti(tb, SB); img = oB(st, 30)
        w = 1 - e_out(lin(tb, 0, 0.3), 2.4)                    # whip kirish
        if w > 0: img = harakat_blur(zoomla(img, 1.0, dx=1500 * w), 900 * w, 0, n=14)
        img = grade(img, kontrast=1.08, sat=1.1, issiq=0.03)
        wv = e_in(lin(t, T_CUT2 - 0.3, T_CUT2), 2.4)           # vertikal whip (tilt)
        if wv > 0: img = harakat_blur(zoomla(img, 1.0, dy=-2200 * wv), 0, 1300 * wv, n=14)
    else:
        tc = t - T_CUT2
        img = olib(C, tc * 1.6)
        wv = 1 - e_out(lin(tc, 0, 0.3), 2.4)
        if wv > 0: img = harakat_blur(zoomla(img, 1.0, dy=2200 * wv), 0, 1300 * wv, n=14)
        img = zoomla(img, 1.05 + 0.08 * e_out(lin(tc, 0, DUR - T_CUT2)))
        img = grade(img, kontrast=1.12, sat=1.15, teal=0.25)
        img = (img.astype(np.float32) * GRAD).astype(np.uint8)
        # sarlavha zarbasi
        if t >= T_TITLE - 0.05:
            tt = t - T_TITLE
            sx, sy = silkinish(tt, 26 * math.exp(-tt * 7), 17)
            img = zoomla(img, 1.0, dx=sx, dy=sy)
            img = vignette(img, 0.55)
            s = 1.0 + 0.9 * (1 - e_out(lin(tt, 0, 0.18), 3))
            ust(img, transform(title, s), W / 2 + sx, H * 0.34 + sy, alpha=clamp(lin(tt, -0.05, 0.06)))
            ust(img, sub, W / 2, H * 0.34 + title.shape[0] / 2 + 60, alpha=e_out(lin(tt, 0.25, 0.55)))
            fl = 1 - lin(tt, 0, 0.12)
            if fl > 0: img = aralash(img, np.full_like(img, 255), fl * 0.6)
    img = vignette(img, 0.35)
    img = grain(img, 5, i)
    if t > DUR - 0.35: img = (img * (1 - lin(t, DUR - 0.35, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
m0 = beat_fazasi('mus_130.mp3', 123, 60)
ovoz(yol('out/01_a.wav'), DUR, musiqa=('mus_130.mp3', m0, -4, 0.05, 0.4),
     sfx=[('sfx_3115.mp3', T_CUT1 - 0.35, -6), ('sfx_1490.mp3', T_CUT2 - 0.33, -6), ('sfx_2299.mp3', T_TITLE - 0.02, -3),
          (yol('aud/boom.wav'), T_TITLE - 0.02, -4), ('driveby.mp3', 0.3, -12)])
birlashtir(yol('out/01_v.mp4'), yol('out/01_a.wav'), yol('out/01-speed-ramp-whip-pan.mp4'))
varaq(yol('out/01-speed-ramp-whip-pan.mp4'), yol('out/01_varaq.jpg'))
print('OK', N)
