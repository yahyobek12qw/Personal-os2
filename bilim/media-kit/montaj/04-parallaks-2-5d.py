# 04 · 2.5D parallaks: bitta suratni qatlamlarga ajratib "jonli" kamera harakati — Kino / hujjatli.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

DUR = 8.0
# tayyorlov: Pixabay 80965 (Go'ri Amir, 4K) 13-soniyadan o'tkir kadr va osmon niqobi (ko'k, tekis, yuqoriga tutashgan)
a = kadr_zoom(yol('f', '80965.mp4'), 13.0, 0.5, 0.5, 1.0, sw=1242, sh=2208)
_x = a.astype(np.float32); _r, _g, _b = _x[..., 0], _x[..., 1], _x[..., 2]
_gr = _x.mean(2); _mu = cv2.blur(_gr, (9, 9)); _sd = np.sqrt(np.maximum(cv2.blur(_gr * _gr, (9, 9)) - _mu * _mu, 0))
_m = ((_b > 150) & (_b > _r + 35) & (_sd < 7)).astype(np.uint8)
_n, _lab, _st, _ = cv2.connectedComponentsWithStats(_m)
sky = np.isin(_lab, [i for i in range(1, _n) if _st[i, cv2.CC_STAT_TOP] < 20]).astype(np.uint8)
sky = cv2.morphologyEx(sky, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)).astype(np.float32)
h0, w0 = a.shape[:2]
# qatlamlar: osmon / uzoq (gumbaz) / yaqin (peshtoq va devorlar)
yy, xx = np.mgrid[0:h0, 0:w0]
top = np.where(xx < 450, 1695, np.where(xx < 1104, 1434, 1500))
near = ((yy > top) & (sky < 0.5)).astype(np.float32)
far = ((yy <= top) & (sky < 0.5)).astype(np.float32)
feather = lambda m: cv2.GaussianBlur(m, (0, 0), 1.2)
near_f, far_f = feather(near), feather(far)
sky_img = tuldir(a, 1 - sky, 8)               # osmonni bino ortida davom ettirish
sky_img = cv2.GaussianBlur(sky_img, (0, 0), 2)
far_img = a.copy()
ANC = (w0 / 2, h0 * 0.97)

def qatlam(img, s, dy):
    M = cv2.getRotationMatrix2D(ANC, 0, s); M[1, 2] += dy
    return cv2.warpAffine(img, M, (w0, h0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

rng = np.random.default_rng(11)
P = [(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1.5, 6), rng.uniform(0.1, 0.45), rng.uniform(-30, 30), rng.uniform(-60, -15)) for _ in range(26)]
BIRDS = [(rng.uniform(-300, -40), rng.uniform(260, 620), rng.uniform(0.8, 1.2), rng.uniform(0, 6)) for _ in range(7)]

kick = kes_bosh(matn_rgba('SAMARQAND · 1404', 'inter_b', 34, fill=(16, 32, 56, 255), tracking=12))
tit = kes_bosh(matn_rgba('Go‘ri Amir', 'playfair', 150, wght=700, fill=(14, 28, 48, 255)))
sub = kes_bosh(matn_rgba('Amir Temur maqbarasi', 'iserif_i', 64, fill=(24, 44, 70, 255)))
TEG = teg_rgba('04 · 2.5D PARALLAX (SURATDAN VIDEO)')

yoz = Yoz(yol('out/04_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS; p = e_io(t / DUR)
    s0, s1, s2 = 1 + 0.02 * p, 1 + 0.07 * p, 1 + 0.24 * p
    L0 = qatlam(sky_img, s0, 30 * p); L1 = qatlam(far_img, s1, 70 * p); L2 = qatlam(a, s2, 40 * p)
    m1 = qatlam(far_f, s1, 70 * p)[..., None]; m2 = qatlam(near_f, s2, 40 * p)[..., None]
    img = L0.astype(np.float32)
    # qushlar (osmon qatlamida, gumbaz ortida)
    bl = np.zeros((h0, w0, 3), np.uint8)
    for bx, by, sp, ph in BIRDS:
        x = bx + (t * 150 * sp) * 1.15; y = by + 25 * math.sin(t * 0.8 + ph)
        fl = math.sin(t * 9 * sp + ph) * 10
        pts = np.array([[x - 16, y - fl], [x, y + 4], [x + 16, y - fl]], np.int32)
        cv2.polylines(bl, [pts], False, (255, 255, 255), 3, cv2.LINE_AA)
    img = img * (1 - (bl[..., :1] > 0) * 0.75) + np.where(bl > 0, 30, 0)
    img = img * (1 - m1) + L1.astype(np.float32) * m1
    img = img * (1 - m2) + L2.astype(np.float32) * m2
    img = np.clip(img, 0, 255).astype(np.uint8)
    img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
    img = grade(img, kontrast=1.06, sat=1.08, issiq=0.05)
    # chang zarralari (eng yaqin qatlam)
    lay = np.zeros((H, W), np.float32)
    for x0, y0, r, a_, vx, vy in P:
        x = (x0 + vx * t) % W; y = (y0 + vy * t) % H
        cv2.circle(lay, (int(x), int(y)), int(r), a_ * 0.5, -1, cv2.LINE_AA)
    lay = cv2.GaussianBlur(lay, (0, 0), 2.5)
    img = qosh(img, (lay[..., None] * np.array([255, 235, 200], np.float32)), 1.0)
    # quyosh nuri (chap yuqori)
    img = ekran(img, light_leak(t * 0.3, ranglar=((255, 200, 120),), kuch=0.18, seed=2))
    img = vignette(img, 0.4)
    # matn: hujjatli film kirishi
    ak = e_out(lin(t, 0.8, 1.6)); ust(img, kick, W / 2, 205 + 20 * (1 - ak), alpha=ak)
    at = e_out(lin(t, 1.2, 2.2)); ust(img, tit, W / 2, 305 + 30 * (1 - at), alpha=at)
    asb = e_out(lin(t, 1.8, 2.7)); ust(img, sub, W / 2, 410 + 20 * (1 - asb), alpha=asb)
    img = grain(img, 4, i)
    if t < 0.6: img = (img * e_out(t / 0.6)).astype(np.uint8)
    if t > DUR - 0.5: img = (img * (1 - lin(t, DUR - 0.5, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ovoz(yol('out/04_a.wav'), DUR, musiqa=('mus_443.mp3', 8.0, -2, 1.0, 1.0))
birlashtir(yol('out/04_v.mp4'), yol('out/04_a.wav'), yol('out/04-2.5d-parallax.mp4'))
print('OK', N)
