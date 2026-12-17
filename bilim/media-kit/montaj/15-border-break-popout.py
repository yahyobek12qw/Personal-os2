# 15 · Border break / 3D pop-out (Pinterest'ning "Border Break" texnikasi): kadr kartochkaga aylanadi, mashina esa chegaradan chiqib turadi — Avtomobil.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

fr = klip(yol('f/377567.mp4'), 2.0, 7.2, fps=24)
NF = len(fr)
KESH = yol('kesh_15.npz')
if os.path.exists(KESH):
    z = np.load(KESH); MK = {int(k): z[k].astype(np.float32) / 255 for k in z.files}
else:
    MK = {}
    for k in range(0, NF, 2):
        MK[k] = segment(fr[k], 'isnet-general-use'); print('seg', k, flush=True) if k % 20 == 0 else None
    np.savez_compressed(KESH, **{str(k): (v * 255).astype(np.uint8) for k, v in MK.items()})
def niqob(k):
    a = (k // 2) * 2; b = a + 2
    return MK[a] if b not in MK or k == a else (MK[a] + MK[b]) * 0.5

DUR = 7.0
PAPER = np.full((H, W, 3), (240, 235, 226), np.uint8)
PAPER = grain(PAPER, 5, 0)
CARD = (170, 330, 900, 935)                       # x0, y0, x1, y1 (oxirgi holat)
cm = rounded_mask(CARD[2] - CARD[0], CARD[3] - CARD[1], 46).astype(np.float32) / 255
t1 = kes_bosh(matn_rgba('CHEGARADAN', 'anton', 150, fill=(22, 22, 22, 255), tracking=4))
t2 = kes_bosh(matn_rgba('chiqib yashang.', 'playfair_i', 96, wght=600, fill=(200, 60, 30, 255)))
kick = kes_bosh(matn_rgba('AVTOMOBIL · 3D POP-OUT', 'inter_b', 32, fill=(90, 85, 80, 255), tracking=10))
TEG = teg_rgba('15 · BORDER BREAK (3D POP-OUT)')

yoz = Yoz(yol('out/15_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS; k = min(NF - 1, int(t * 24))
    img_src = grade(fr[k], kontrast=1.08, sat=1.1, issiq=0.03)
    m = niqob(k)
    p = e_io(lin(t, 1.0, 2.1))
    s = 1 - 0.22 * p
    M = np.float32([[s, 0, 540 - 540 * s + 0], [0, s, 960 - 960 * s - 60 * p]])
    foot = cv2.warpAffine(img_src, M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
    mm = cv2.warpAffine(m, M, (W, H), flags=cv2.INTER_LINEAR)
    # kartochka niqobi: to'liq ekrandan CARD ga
    x0 = int(mix(0, CARD[0], p)); y0 = int(mix(0, CARD[1], p)); x1 = int(mix(W, CARD[2], p)); y1 = int(mix(H, CARD[3], p))
    r = int(46 * p)
    card = np.zeros((H, W), np.float32)
    if x1 - x0 > 4 and y1 - y0 > 4:
        card[y0:y1, x0:x1] = rounded_mask(x1 - x0, y1 - y0, max(1, r)).astype(np.float32) / 255
    # soya va oq ramka
    img = PAPER.copy().astype(np.float32)
    if p > 0:
        sh = cv2.GaussianBlur(np.roll(card, 22, 0), (0, 0), 24) * 0.45 * p
        img *= (1 - sh[..., None])
        fr_m = cv2.dilate(card, np.ones((29, 29), np.uint8))
        img = img * (1 - fr_m[..., None]) + 252 * fr_m[..., None]
    img = img * (1 - card[..., None]) + foot.astype(np.float32) * card[..., None]
    # mashina — kartochkadan tashqarida ham (soyasi bilan)
    if p > 0:
        cs = cv2.GaussianBlur(np.roll(np.roll(mm, 26, 0), 10, 1), (0, 0), 14) * 0.4 * p * (1 - card)
        img *= (1 - cs[..., None])
    mf = cv2.GaussianBlur(np.clip(mm, 0, 1), (0, 0), 1.0)[..., None]
    img = img * (1 - mf) + foot.astype(np.float32) * mf
    img = np.clip(img, 0, 255).astype(np.uint8)
    # matn
    a = e_out(lin(t, 2.2, 2.7)); ust(img, kick, W / 2, 230 - 20 * (1 - a), alpha=a)
    b = e_out(lin(t, 2.5, 3.0)); ust(img, t1, W / 2, 1290 + 30 * (1 - b), alpha=b)
    c = e_out(lin(t, 2.8, 3.3)); ust(img, t2, W / 2, 1450 + 30 * (1 - c), alpha=c)
    img = grain(img, 3, i)
    if t > DUR - 0.3: img = (img * (1 - lin(t, DUR - 0.3, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ovoz(yol('out/15_a.wav'), DUR, musiqa=('mus_130.mp3', 40.0, -6, 0.3, 0.6),
     sfx=[('driveby.mp3', 0.2, -12), ('sfx_3220.mp3', 1.0, -10), (yol('aud/boom.wav'), 2.1, -10), (yol('aud/tick.wav'), 2.55, -12)])
birlashtir(yol('out/15_v.mp4'), yol('out/15_a.wav'), yol('out/15-border-break-3d-popout.mp4'))
print('OK', N)
