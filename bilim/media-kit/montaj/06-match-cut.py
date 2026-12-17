# 06 · Match cut (shakl mosligi): soat mexanizmi → Big Ben siferblati → oy → yana soat (aylana, loop) — Kino / Ingliz tili.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

src = yol('f') + '/'
R = 373.0; C = (540.0, 960.0)
T1, T2, DUR = 2.4, 6.9, 8.6
# soat: balans g'ildiragi markazi (4K) va radiusi
WC, WR = (1950.0, 1350.0), 420.0
wx0 = int(WC[0] - 608) // 2 * 2
Wf = klip_native(src + '136740.mp4', 2.0, 4.5, wx0, 0, 1216, 2160)
# Big Ben: siferblat (t=9 da) va oy harakati
CC, CR = (1307.0, 1628.0), 140.0
bx0 = 822
Bf = klip_native(src + '19742.mp4', 8.4, 4.8, bx0, 0, 1700, 2160)
MOON0, MR, MV = (1877.0, 763.0), 443.0, (64.0, -97.0)   # t=11.3 da markaz, radius, tezlik px/s
R2 = 465.0; C2 = (540.0, 760.0)
TEG = teg_rgba('06 · MATCH CUT (SHAKL MOSLIGI)')

def txt(s, nom='playfair_i', sz=84, rang=(255, 246, 232, 255)):
    return kes_bosh(matn_rgba(s, nom, sz, wght=600, fill=rang, shadow=(0, 4, 14, (0, 0, 0, 235))))
tk1, tk2 = txt('Tik…'), txt('…tak.')
q1, q2 = txt('Vaqt hamma uchun'), txt('bir xil o‘tadi.')
q3 = txt('Farqi — uni qanday o‘tkazishingizda.', 'playfair_i', 56)

yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
GR = 1 - 0.5 * np.exp(-((yy - 0.15) / 0.12) ** 2) - 0.45 * np.exp(-((yy - 0.84) / 0.08) ** 2)
yoz = Yoz(yol('out/06_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    if t < T1 or t >= T2:
        tw = t if t < T1 else t - T2 + T1 + 0.3
        fr = olib(Wf, tw)
        if t < T1:
            k = R / WR * (1 + 0.06 * t / T1); img = ekranga(fr, k, WC[0] - wx0, WC[1], *C)
        else:
            k = R2 / WR * (1 + 0.05 * (t - T2) / (DUR - T2)); img = ekranga(fr, k, WC[0] - wx0, WC[1], *C2)
        img = grade(img, kontrast=1.1, sat=1.05, issiq=0.03)
    else:
        tb = t - T1; ts = 8.4 + tb
        fr = olib(Bf, tb)
        moon = (MOON0[0] + MV[0] * (ts - 11.3), MOON0[1] + MV[1] * (ts - 11.3))
        kc = R / CR; kf = 1080 / 1216; kmn = R2 / MR
        # 1) siferblatdan uzoqlashish  2) ushlab turish  3) oyga yaqinlashish
        p1 = e_io(lin(tb, 0.15, 2.3)); p3 = e_io(lin(tb, 3.0, T2 - T1))
        if p3 <= 0:
            k = kc * (kf / kc) ** p1                      # log-masshtab bo'yicha silliq
            sx, sy = CC[0] - bx0, CC[1]
            dx = mix(C[0], (CC[0] - bx0) * kf, p1); dy = mix(C[1], CC[1] * kf, p1)
            img = ekranga(fr, k, sx, sy, dx, dy)
        else:
            k = kf * (kmn / kf) ** p3
            sx, sy = moon[0] - bx0, moon[1]
            dx = mix((moon[0] - bx0) * kf - (CC[0] - bx0) * kf + (CC[0] - bx0) * kf, C2[0], p3); dy = mix(moon[1] * kf, C2[1], p3)
            img = ekranga(fr, k, sx, sy, dx, dy)
        img = grade(img, kontrast=1.08, sat=1.05)
    img = vignette(img, 0.5)
    img = (img.astype(np.float32) * GR).astype(np.uint8)
    # matnlar
    if t < T1:
        ust(img, tk1, W * 0.36, H * 0.2, alpha=e_out(lin(t, 0.45, 0.8)) * (1 - lin(t, T1 - 0.25, T1)))
        ust(img, tk2, W * 0.64, H * 0.2 + 90, alpha=e_out(lin(t, 1.2, 1.55)) * (1 - lin(t, T1 - 0.25, T1)))
    elif t < T2:
        tb = t - T1; a = e_out(lin(tb, 2.0, 2.5)) * (1 - lin(tb, 3.6, 3.9))
        ust(img, q1, W / 2, H * 0.12, alpha=a); ust(img, q2, W / 2, H * 0.12 + 100, alpha=e_out(lin(tb, 2.3, 2.8)) * (1 - lin(tb, 3.6, 3.9)))
    else:
        ust(img, q3, W / 2, H * 0.83, alpha=e_out(lin(t, T2 + 0.4, T2 + 0.9)))
    img = grain(img, 5, i)
    if t < 0.3: img = (img * (t / 0.3)).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ticks = [(yol('aud/tick.wav') if k % 2 == 0 else yol('aud/tock.wav'), 0.2 + k * 0.5, -10) for k in range(5)]
ticks += [(yol('aud/tick.wav') if k % 2 == 0 else yol('aud/tock.wav'), T2 + 0.1 + k * 0.5, -10) for k in range(4)]
ovoz(yol('out/06_a.wav'), DUR, musiqa=('mus_443.mp3', 20.0, -8, 0.5, 0.8),
     sfx=ticks + [(yol('aud/bell.wav'), T1, -3), (yol('aud/riser.wav'), T2 - 1.6, -16), ('sfx_2350.mp3', T2 - 0.1, -14)])
birlashtir(yol('out/06_v.mp4'), yol('out/06_a.wav'), yol('out/06-match-cut.mp4'))
print('OK', N)
