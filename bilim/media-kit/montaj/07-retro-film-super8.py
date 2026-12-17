# 07 · Retro film (Super 8): film lider, 18 kadr/s ritmi, gate weave, chang va tirnalishlar, film burn va light leak o'tishlari — Kino / Multik.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

src = yol('f') + '/'
S = [  # (fayl, boshi, uzunligi, fx, fy, zoom)
    ('1568.mp4', 2.0, 3.2, 0.5, 0.5, 1.0),
    ('125247.mp4', 1.5, 3.0, 0.5, 0.42, 1.0),
    ('80965.mp4', 0.5, 3.0, 0.52, 0.5, 1.0),
]
LEADER = 1.3
CUTS = [LEADER, LEADER + 3.0, LEADER + 5.8]
DUR = LEADER + 8.6
clips = [klip(src + f, a, d + 0.3, fx=fx, fy=fy, zoom=z, fps=30) for f, a, d, fx, fy, z in S]
TEG = teg_rgba('07 · RETRO FILM (SUPER 8)')
rng = np.random.default_rng(3)

def film(img, i, t):
    x = img.astype(np.float32) / 255
    # halatsiya: yorug' joylardan qizg'ish nur
    hl = np.clip(x.mean(2, keepdims=True) - 0.7, 0, 1) * 2.5
    halo = cv2.GaussianBlur(hl, (0, 0), 18)[..., None] if hl.ndim == 2 else cv2.GaussianBlur(hl[..., 0], (0, 0), 18)[..., None]
    x = x + halo * np.array([0.35, 0.12, 0.02], np.float32)
    # rang: so'lg'in, iliq, ko'tarilgan qora
    g = x.mean(2, keepdims=True); x = g + (x - g) * 0.78
    x = x * np.array([1.06, 1.0, 0.86], np.float32) + np.array([0.05, 0.035, 0.02], np.float32)
    x = (x - 0.5) * 1.08 + 0.5
    # miltillash
    x *= 1 + 0.035 * math.sin(i * 2.7) + 0.02 * rng.standard_normal()
    o = np.clip(x * 255, 0, 255).astype(np.uint8)
    # gate weave
    dx, dy = 2.5 * math.sin(t * 7.1) + rng.normal(0, 0.8), 3.5 * math.sin(t * 5.3 + 1) + rng.normal(0, 1.0)
    o = zoomla(o, 1.015, dx=dx, dy=dy)
    # chang, tuklar, tirnalish
    for _ in range(rng.integers(3, 9)):
        cx, cy, r = int(rng.uniform(0, W)), int(rng.uniform(0, H)), int(rng.uniform(1, 4))
        cv2.circle(o, (cx, cy), r, (20, 15, 10) if rng.random() < 0.7 else (240, 235, 220), -1, cv2.LINE_AA)
    if rng.random() < 0.25:
        x0 = int(rng.uniform(0, W)); pts = [(x0 + int(rng.normal(0, 6)), y) for y in range(0, H, 80)]
        cv2.polylines(o, [np.array(pts, np.int32)], False, (25, 20, 15), 1, cv2.LINE_AA)
    if rng.random() < 0.08:
        xs = int(rng.uniform(80, W - 80)); cv2.line(o, (xs, 0), (xs, H), (230, 225, 210), 2, cv2.LINE_AA)
    o = grain(o, 13, i)
    o = vignette(o, 0.62, 1.8)
    return o

def burn(t, cx, cy, seed):
    """Film kuyishi: o'tkir, pufakli chekka, qo'ng'ir kuygan halqa, markazi oq (v, rang, kuyik)."""
    s = 4; h, w = H // s, W // s
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt((x - cx / s) ** 2 + (y - cy / s) ** 2) / (w * 1.4)
    g = np.random.default_rng(seed)
    n = cv2.resize(g.random((9, 5)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * 0.3 + \
        cv2.resize(g.random((48, 27)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * 0.08
    raw = t * 1.3 - r - n
    raw = cv2.resize(raw, (W, H), interpolation=cv2.INTER_LINEAR)
    v = np.clip(raw * 9, 0, 1)
    char = np.exp(-((raw + 0.015) / 0.022) ** 2)
    col = np.stack([np.ones_like(v), 0.35 + 0.65 * v ** 1.4, 0.05 + 0.95 * v ** 3.5], -1)
    return v, col, char

def leader(t):
    """Universal film lider: 3-2-1 aylanuvchi chiziq."""
    img = np.full((H, W, 3), 38, np.uint8)
    n = 3 - int(t / (LEADER / 3)); ph = (t % (LEADER / 3)) / (LEADER / 3)
    c = (W // 2, H // 2)
    cv2.circle(img, c, 380, (190, 190, 185), 6, cv2.LINE_AA); cv2.circle(img, c, 320, (190, 190, 185), 3, cv2.LINE_AA)
    cv2.line(img, (0, H // 2), (W, H // 2), (150, 150, 145), 3); cv2.line(img, (W // 2, 0), (W // 2, H), (150, 150, 145), 3)
    ang = -90 + 360 * ph
    pts = [c] + [(int(c[0] + 1400 * math.cos(math.radians(a))), int(c[1] + 1400 * math.sin(math.radians(a)))) for a in np.linspace(-90, ang, 40)]
    ov = img.copy(); cv2.fillPoly(ov, [np.array(pts, np.int32)], (120, 120, 115)); img = cv2.addWeighted(ov, 0.55, img, 0.45, 0)
    d = kes_bosh(matn_rgba(str(max(1, n)), 'oswald', 520, wght=600, fill=(235, 235, 230, 255)))
    ust(img, d, W / 2, H / 2)
    return img

lab = kes_bosh(matn_rgba('Samarqand, 1987', 'caveat', 120, wght=700, fill=(255, 238, 210, 255), shadow=(2, 4, 6, (0, 0, 0, 170))))
lab2 = kes_bosh(matn_rgba('eski kinolentadan', 'caveat', 70, wght=500, fill=(255, 230, 200, 255), shadow=(2, 3, 5, (0, 0, 0, 170))))

yoz = Yoz(yol('out/07_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    tq = math.floor(t * 18) / 18          # Super 8 ritmi: 18 kadr/s
    if t < LEADER:
        img = leader(t); img = film(img, i, t)
    else:
        k = sum(1 for c in CUTS if tq >= c) - 1
        tl = tq - CUTS[k]
        img = olib(clips[k], tl)
        img = zoomla(img, 1.03 + 0.03 * tl / 3)
        img = film(img, i, t)
        if k == 0:
            a = e_out(lin(t, LEADER + 0.6, LEADER + 1.2)) * (1 - lin(t, CUTS[1] - 0.5, CUTS[1] - 0.2))
            ust(img, lab, 80, H * 0.78, alpha=a, markaz=False); ust(img, lab2, 100, H * 0.78 + lab.shape[0] + 10, alpha=a, markaz=False)
    # o'tishlar: lider→1 kuyish, 1→2 film burn, 2→3 light leak chaqnashi, oxiri kuyib oqarish
    for c, kind, seed in [(LEADER, 'burn', 1), (CUTS[1], 'burn', 2), (CUTS[2], 'leak', 3), (DUR - 0.15, 'burn', 4)]:
        d = t - (c - 0.3)
        if 0 <= d <= 0.55:
            if kind == 'burn':
                p_ = 1.25 * e_in(d / 0.3, 2) if d < 0.3 else 1.25 * (1 - e_out((d - 0.3) / 0.25, 2))
                if c >= DUR - 0.3: p_ = 1.25 * e_in(min(1, d / 0.3), 2)
                v, col, ch = burn(p_, W * (0.25 + 0.5 * (seed % 2)), H * (0.3 + 0.15 * (seed % 3)), seed)
                base = img.astype(np.float32) * (1 - 0.75 * ch[..., None]) + np.array([60, 25, 5], np.float32) * 0.75 * ch[..., None]
                img = np.clip(base * (1 - v[..., None]) + col * 255 * v[..., None], 0, 255).astype(np.uint8)
            else:
                k_ = math.sin(math.pi * d / 0.55)
                img = ekran(img, light_leak(t * 2, kuch=1.3 * k_, seed=seed))
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ovoz(yol('out/07_a.wav'), DUR, musiqa=('mus_443.mp3', 30.0, -6, 1.2, 1.0),
     sfx=[(yol('aud/proyektor.wav'), 0, -12), (yol('aud/tick.wav'), 0.05, -14), (yol('aud/tick.wav'), LEADER / 3, -14), (yol('aud/tick.wav'), 2 * LEADER / 3, -14)])
birlashtir(yol('out/07_v.mp4'), yol('out/07_a.wav'), yol('out/07-retro-film-super8.mp4'))
print('OK', N)
