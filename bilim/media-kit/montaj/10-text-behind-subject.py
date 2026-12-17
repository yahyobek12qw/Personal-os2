# 10 · Text behind subject: katta so'z yuguruvchi ORTIDA (AI niqob har kadrda) — sport / motivatsiya / Avtomobil uchun ham.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

src = yol('f/27539.mp4')
fr = klip(src, 0.9, 3.2, fx=0.5, fy=0.5, fps=30)
NF = len(fr)
KESH = yol('kesh_10.npz')
if os.path.exists(KESH):
    z = np.load(KESH); MK = [z[str(k)].astype(np.float32) / 255 for k in range(NF)]
else:
    MK = []
    for k in range(NF):
        MK.append(segment(fr[k])); print('seg', k, flush=True) if k % 15 == 0 else None
    np.savez_compressed(KESH, **{str(k): (v * 255).astype(np.uint8) for k, v in enumerate(MK)})

# --- niqobni mustahkamlash: statik kamera → toza fon (yuguruvchi o'tib ketgandan keyingi kadrlar medianasi) bilan farq ---
PLATE = np.median(klip(src, 4.15, 0.9, fx=0.5, fy=0.5, fps=10).astype(np.float32), axis=0)
PLATE_b = cv2.GaussianBlur(PLATE, (0, 0), 2.0)
K5, K15 = np.ones((5, 5), np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))
PG = cv2.cvtColor(PLATE.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
def _chet(g):  # chap va o'ng chekka chiziqlar (yuguruvchi asosan markazda)
    return np.concatenate([g[:int(H * 0.62), :190], g[:int(H * 0.62), -190:]], 1)
def tuzat(k):
    g = cv2.cvtColor(fr[k], cv2.COLOR_RGB2GRAY).astype(np.float32)
    (dx, dy), _ = cv2.phaseCorrelate(_chet(PG), _chet(g))
    pl = cv2.warpAffine(PLATE_b, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    f = cv2.GaussianBlur(fr[k].astype(np.float32), (0, 0), 2.0)
    ga = _chet(g).mean() / max(1, _chet(cv2.cvtColor(pl.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)).mean())
    # Lab rang farqi: qorong'i teri va qorong'i barg yorqinlikda o'xshash, lekin rangda (a*, b*) farq qiladi
    la = cv2.cvtColor(np.clip(f, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    lb = cv2.cvtColor(np.clip(pl * ga, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    d = np.sqrt(((la - lb) * np.array([0.6, 1.6, 1.6], np.float32)) ** 2).sum(2) if False else np.sqrt((((la - lb) * np.array([0.6, 1.6, 1.6], np.float32)) ** 2).sum(2))
    Y0, Y1 = int(H * 0.22), int(H * 0.68)                 # faqat matn turadigan bant (fon — daraxt va panjara)
    dm = np.zeros((H, W), np.uint8); dm[Y0:Y1] = (d[Y0:Y1] > 22).astype(np.uint8)
    dm = cv2.morphologyEx(dm, cv2.MORPH_OPEN, K5); dm = cv2.morphologyEx(dm, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    dm = cv2.morphologyEx(dm, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (19, 91)))   # oyoqlar vertikal — bo'ylama teshiklarni yopish
    n, lab, st, _ = cv2.connectedComponentsWithStats(dm)
    keep = np.zeros_like(dm)
    for j in range(1, n):
        if st[j, cv2.CC_STAT_AREA] > 2500: keep[lab == j] = 1
    if keep[Y0:Y1].mean() > 0.8: keep[:] = 0                      # kamera silkingan — farqqa ishonib bo'lmaydi
    ai = (MK[k] > 0.4).astype(np.uint8)
    near = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45)))   # AI faqat harakat ichidagi teshiklarni to'ldiradi
    if keep.sum() < 3000: return np.zeros((H, W), np.float32)          # yuguruvchi kadrda yo'q
    m = np.maximum(keep, ai & near).astype(np.uint8)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))   # chekkada matn sizib chiqmasin
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)
MK = [tuzat(k) for k in range(NF)]
# vaqt bo'yicha: qo'shni kadrlar bilan birlashma (bir kadrlik "tushib qolish"larni yopadi)
MK = [np.maximum.reduce([MK[max(0, k - 1)], MK[k], MK[min(NF - 1, k + 1)]]) for k in range(NF)]

# vaqt xaritasi: 1x, keyin 0.35x (oyoqlar kamera ustidan o'tadi)
T1, T2 = 2.25, 3.0
def manba(t):
    return t if t < T1 else T1 + (t - T1) * 0.35
DUR = T1 + (T2 - T1) / 0.35 + 0.6
oq = Oqim(fr)

word = kes_bosh(matn_rgba('YUGUR', 'anton', 400, fill=(255, 255, 255, 255), tracking=10))
w2 = kes_bosh(matn_rgba('TO‘XTAMA.', 'anton', 250, fill=(255, 225, 60, 255), tracking=8))
info = kes_bosh(matn_rgba('06:00 · 5 KM · HAR KUNI', 'mono_b', 42, fill=(255, 255, 255, 255), tracking=6, shadow=(0, 3, 8, (0, 0, 0, 200))))
TEG = teg_rgba('10 · TEXT BEHIND SUBJECT')

yoz = Yoz(yol('out/10_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS; st = min(manba(t), (NF - 1.01) / 30)
    img = oq(st) if t >= T1 else olib(fr, st)
    x = st * 30; a_ = int(x); b_ = min(a_ + 1, NF - 1); f = x - a_
    m = MK[a_] * (1 - f) + MK[b_] * f
    img = grade(img, kontrast=1.18, sat=0.9, teal=0.3, yorq=-0.02)
    bg = img.copy()
    # so'z (fon va qahramon orasida)
    if t < T1 + 0.35:
        s = 1.0 + 0.04 * t; a = e_out(lin(t, 0.15, 0.55))
        trk = transform(word, s)
        ust(bg, trk, W / 2, H * 0.44 + 60 * (1 - a), alpha=a)
    else:
        tt = t - T1 - 0.35; a = e_back(lin(tt, 0, 0.35))
        ust(bg, transform(w2, 0.7 + 0.3 * a), W / 2, H * 0.44, alpha=clamp(lin(tt, 0, 0.1)))
    mf = np.clip(m, 0, 1)[..., None]
    img = (bg.astype(np.float32) * (1 - mf) + img.astype(np.float32) * mf).astype(np.uint8)
    ust(img, info, W / 2, H * 0.80, alpha=e_out(lin(t, 0.6, 1.0)) * (1 - lin(t, T1 - 0.2, T1)))
    img = vignette(img, 0.45)
    img = grain(img, 5, i)
    if t > DUR - 0.3: img = (img * (1 - lin(t, DUR - 0.3, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ovoz(yol('out/10_a.wav'), DUR, musiqa=('mus_580.mp3', 40.0, -4, 0.1, 0.4),
     sfx=[('sfx_3220.mp3', T1 - 0.2, -8), (yol('aud/boom.wav'), T1 + 0.35, -5), ('sfx_2299.mp3', T1 + 0.35, -9)])
birlashtir(yol('out/10_v.mp4'), yol('out/10_a.wav'), yol('out/10-text-behind-subject.mp4'))
print('OK', N)
