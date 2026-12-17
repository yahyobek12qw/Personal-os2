# 13 · Kinematografik title-opener: kino barlari, chaqmoq bilan yorishgan sarlavha, harf oralig'i animatsiyasi,
# "day-for-night" rang (kunduzgi kadr — tungi), uzun fade'lar, kredit bloki — Kino.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

src = yol('f') + '/'
L1 = klip(src + '370046.mp4', 0.0, 3.6, fps=30)          # chaqmoq 1.83 s da
NIGHT = klip(src + '80965.mp4', 6.0, 3.2, fx=0.55, fps=30)
L2 = klip(src + '370046.mp4', 6.6, 1.6, fps=30)         # chaqmoq 19.5 s da (0.5 s ichida)
T_A, T_B, T_C, DUR = 0.0, 3.4, 6.4, 9.8
TEG = teg_rgba('13 · KINEMATOGRAFIK OPENER')
BAR = 150

def tracking_matn(s, nom, sz, tr, rang, wght=None):
    return kes_bosh(matn_rgba(s, nom, sz, fill=(*rang, 255), tracking=int(tr), wght=wght))
small = tracking_matn('STUDIYA TAQDIM ETADI', 'inter_b', 30, 14, (220, 220, 225))
sana = tracking_matn('SAMARQAND · 1999', 'inter_b', 30, 16, (210, 214, 230))
end1 = tracking_matn('TEZ KUNDA', 'inter_b', 40, 22, (235, 235, 240))
kred = [tracking_matn(x, 'inter', 26, 6, (170, 172, 180)) for x in ['REJISSYOR  ·  STUDIYA OS', 'OPERATOR  ·  PIXABAY ARXIVI', 'MUSIQA  ·  MIXKIT']]

def day_for_night(img):
    x = img.astype(np.float32) / 255
    x = x ** 1.6 * 0.55                                    # qorong'ilashtirish
    g = x.mean(2, keepdims=True); x = g + (x - g) * 0.45  # rangni so'ndirish
    x = x * np.array([0.62, 0.82, 1.18], np.float32)      # oy nuri — ko'k
    yy = np.linspace(1.15, 0.7, H, dtype=np.float32)[:, None, None]; x *= yy
    return np.clip(x * 255, 0, 255).astype(np.uint8)

yoz = Yoz(yol('out/13_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    if t < T_B:
        img = olib(L1, t); img = zoomla(img, 1.05 + 0.03 * t / T_B)
        img = grade(img, kontrast=1.2, sat=0.8, gamma=0.72, yorq=0.02)
        img = (img * e_io(lin(t, 0, 1.4))).astype(np.uint8)
        ust(img, small, W / 2, H * 0.5, alpha=e_out(lin(t, 0.3, 0.9)) * (1 - lin(t, 1.45, 1.75)))
        # sarlavha chaqmoqda paydo bo'ladi, harf oralig'i torayadi
        tt = t - 1.83
        if tt > -0.02:
            tr = 48 - 30 * e_out(lin(tt, 0, 1.5)); a = clamp(lin(tt, -0.02, 0.05)) * (1 - 0.35 * lin(tt, 0.1, 0.6))
            title = tracking_matn('DOVUL', 'cormorant', 215, tr, (245, 243, 238), wght=600)
            blur = max(0, 6 * (1 - lin(tt, 0, 0.5)))
            if blur > 0.5: title = cv2.GaussianBlur(title, (0, 0), blur)
            ust(img, title, W / 2, H * 0.46, alpha=max(a, 0.65 if tt > 0.6 else a))
            ust(img, sana, W / 2, H * 0.46 + 170, alpha=e_out(lin(tt, 0.6, 1.2)))
        if 0 <= t - 1.83 < 0.12: img = aralash(img, np.full_like(img, 255), 0.5 * (1 - (t - 1.83) / 0.12))
        img = (img * (1 - lin(t, T_B - 0.5, T_B))).astype(np.uint8)
    elif t < T_C:
        tb = t - T_B
        img = olib(NIGHT, tb); img = zoomla(img, 1.08 - 0.04 * tb / 3)
        img = day_for_night(img)
        img = (img * e_io(lin(tb, 0, 0.8)) * (1 - lin(t, T_C - 0.6, T_C))).astype(np.uint8)
        q = tracking_matn('U QAYTIB KELDI.', 'cormorant', 92, 14, (225, 230, 245), wght=500)
        ust(img, q, W / 2, H * 0.74, alpha=e_out(lin(tb, 0.9, 1.6)) * (1 - lin(t, T_C - 0.7, T_C - 0.3)))
    else:
        tc = t - T_C
        if tc < 1.2:
            img = olib(L2, tc); img = grade(img, kontrast=1.2, sat=0.75, gamma=0.7, yorq=0.03); img = zoomla(img, 1.06)
            img = (img * e_io(lin(tc, 0, 0.25))).astype(np.uint8)
            if 0 <= tc - 0.5 < 0.07: img = aralash(img, np.full_like(img, 255), 0.18)
            if tc > 1.0: img = (img * (1 - lin(tc, 1.0, 1.05))).astype(np.uint8)
        else:
            img = np.zeros((H, W, 3), np.uint8); td = tc - 1.2
            ust(img, end1, W / 2, H * 0.44, alpha=e_out(lin(td, 0.1, 0.6)))
            for j, kk in enumerate(kred): ust(img, kk, W / 2, H * 0.55 + j * 52, alpha=e_out(lin(td, 0.5 + j * 0.15, 1.0 + j * 0.15)))
            img = (img * (1 - lin(t, DUR - 0.4, DUR))).astype(np.uint8)
    img[:BAR] = 0; img[H - BAR:] = 0                       # kino barlari
    img = grain(img, 9, i)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ovoz(yol('out/13_a.wav'), DUR, musiqa=(yol('aud/drone2.wav'), 0, -2, 1.5, 1.0),
     sfx=[(yol('aud/thunder.wav'), 1.8, -2), (yol('aud/boom.wav'), 1.83, -4), (yol('aud/riser.wav'), T_C - 1.4, -10),
          (yol('aud/thunder2.wav'), T_C + 0.48, -1), (yol('aud/boom.wav'), T_C + 1.2, -6), (yol('aud/bell.wav'), T_C + 1.3, -12)])
birlashtir(yol('out/13_v.mp4'), yol('out/13_a.wav'), yol('out/13-kinematografik-opener.mp4'))
print('OK', N)
