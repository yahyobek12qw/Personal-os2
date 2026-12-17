# 03 · Dolly zoom (Vertigo effekti) — Kino. Qahramon o'lchami o'zgarmaydi, fon esa "yaqinlashib" kattalashadi.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

DUR = 7.6
fr = klip(yol('f/202753.mp4'), 2.6, DUR + 0.1, fps=30)
N = int(DUR * FPS)
# niqob: har 2-kadrda, oralig'i interpolyatsiya
import os
KESH = yol('kesh_03.npz')
if os.path.exists(KESH):
    z = np.load(KESH); mk = {int(k): z[k].astype(np.float32) / 255 for k in z.files}
else:
    mk = {}
    for i in range(0, N + 2, 2):
        mk[i] = segment(fr[min(i, len(fr) - 1)])
        if i % 20 == 0: print('seg', i, flush=True)
    np.savez_compressed(KESH, **{str(k): (v * 255).astype(np.uint8) for k, v in mk.items()})
def niqob(i):
    a = (i // 2) * 2; b = a + 2
    if i == a or b not in mk: return mk[a]
    return (mk[a] + mk[b]) * 0.5

l1 = kes_bosh(matn_rgba('o‘sha kuni u tushundi:', 'iserif_i', 78, fill=(255, 245, 235, 255), shadow=(0, 4, 10, (0, 0, 0, 170))))
SOZ = ['orqaga', 'yo‘l yo‘q.']
soz = [kes_bosh(matn_rgba(w.upper(), 'playfair', 132, wght=800, fill=(255, 255, 255, 255), tracking=6, shadow=(0, 6, 14, (0, 0, 0, 190)))) for w in SOZ]
TEG = teg_rgba('03 · DOLLY ZOOM (VERTIGO)')
yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
GRAD = 1 - 0.45 * np.exp(-((yy - 0.2) / 0.16) ** 2)

# qahramon balandligi (silliqlangan) — o'lchamini o'zgarmas ushlash uchun
hs, fs_ = [], []
for i in range(N):
    mb = niqob(i) > 0.25; ys = np.where(mb.any(1))[0]; xs = np.where(mb.any(0))[0]
    hs.append(ys.max() - ys.min() if len(ys) else 1); fs_.append((float(xs.mean()) if len(xs) else W / 2, float(ys.max()) if len(ys) else H * 0.7))
hs = np.convolve(np.pad(np.array(hs, np.float32), 7, mode='edge'), np.ones(15) / 15, 'valid')
fx_ = np.convolve(np.pad(np.array([a for a, b in fs_]), 7, mode='edge'), np.ones(15) / 15, 'valid')
fy_ = np.convolve(np.pad(np.array([b for a, b in fs_]), 7, mode='edge'), np.ones(15) / 15, 'valid')
yoz = Yoz(yol('out/03_v.mp4'))
for i in range(N):
    t = i / FPS
    img = fr[min(i, len(fr) - 1)]
    m = niqob(i)
    mb = (m > 0.25).astype(np.uint8)
    ys, xs = np.where(mb > 0)
    px, py = float(fx_[i]), float(fy_[i])
    kk = float(hs[0] / hs[i])
    md = cv2.dilate(mb, np.ones((31, 31), np.uint8))
    sm = cv2.resize(img, (540, 960)); mm = cv2.resize(md, (540, 960), interpolation=cv2.INTER_NEAREST)
    fill = cv2.resize(cv2.inpaint(sm, mm, 6, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC)
    fill = np.where(md[..., None] > 0, fill, img)
    s = 1.0 + 0.5 * e_io(lin(t, 0.7, 6.6))
    bg = zoom_nokta(fill, s * kk, px, py, 0)
    img = zoom_nokta(img, kk, px, py, 0)
    m = zoom_nokta(m, kk, px, py, 0)
    mf = cv2.GaussianBlur(np.clip(m, 0, 1), (0, 0), 1.5)[..., None]
    comp = (bg.astype(np.float32) * (1 - mf) + img.astype(np.float32) * mf)
    comp = (comp * GRAD).astype(np.uint8)
    comp = grade(comp, kontrast=1.12, sat=1.08, issiq=0.04)
    comp = vignette(comp, 0.5)
    # matn
    a1 = e_out(lin(t, 1.6, 2.4))
    ust(comp, l1, W / 2, H * 0.17 - 20 * (1 - a1), alpha=a1)
    for k in range(2):
        ak = e_out(lin(t, 3.0 + k * 0.55, 3.55 + k * 0.55))
        ust(comp, soz[k], W / 2, H * 0.17 + 150 + k * 150 + 30 * (1 - ak), alpha=ak)
    comp = grain(comp, 6, i)
    if t < 0.5: comp = (comp * e_out(t / 0.5)).astype(np.uint8)
    if t > DUR - 0.6: comp = (comp * (1 - lin(t, DUR - 0.6, DUR))).astype(np.uint8)
    teg(comp, TEG, 0.85)
    yoz(comp)
yoz.yop()
ovoz(yol('out/03_a.wav'), DUR, musiqa=(yol('aud/drone.wav'), 0, -4, 0.8, 0.8),
     sfx=[(yol('aud/riser.wav'), 4.6, -8), (yol('aud/boom.wav'), 6.6, -4), ('amb.mp3', 0, -26)])
birlashtir(yol('out/03_v.mp4'), yol('out/03_a.wav'), yol('out/03-dolly-zoom-vertigo.mp4'))
print('OK', N)
