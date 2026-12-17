# 16 · Komiks / halftone (rotoskop-uslub, "Spider-Verse" ruhida): real kadr → siyoh chiziqlar, posterizatsiya,
# halftone nuqtalar, rang siljishi, "ikkilik" ritm (12 kadr/s), komiks panellari, nutq pufagi va onomatopeya — Kino / Multik.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
FONTS['bangers'] = F + 'Bangers-Regular.ttf'; FONTS['comic'] = F + 'ComicNeue-Bold.ttf'

src = yol('f') + '/'
G = 26                                    # panel oralig'i
PW = W - 2 * 50
P = [(50, 150, W - 50, 700), (50, 700 + G, W - 50, 1250), (50, 1250 + G, W - 50, 1800)]
def ph(k): return P[k][3] - P[k][1]
A = klip(src + '130410.mp4', 2.0, 3.0, sw=PW, sh=ph(0), fx=0.62, fy=0.62, fps=30)
Bm = klip(src + '199623.mp4', 3.0, 3.0, sw=PW, sh=ph(1), fx=0.57, fy=0.45, zoom=1.3, fps=30)
C = klip(src + '136740.mp4', 2.0, 3.0, sw=PW, sh=ph(2), fx=0.5, fy=0.6, zoom=1.2, fps=30)
F = klip(src + '199623.mp4', 6.0, 3.0, fx=0.575, fy=0.42, zoom=1.2, fps=30)
DUR = 9.0
TEG = teg_rgba('16 · KOMIKS / HALFTONE')

_hp = {}
def halftone_maska(h, w, cell=12):
    if (h, w, cell) not in _hp:
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        # 45° burilgan katak
        u = (x + y) / 1.4142; v = (x - y) / 1.4142
        du = (u % cell) - cell / 2; dv = (v % cell) - cell / 2
        _hp[(h, w, cell)] = np.sqrt(du * du + dv * dv) / (cell / 2)
    return _hp[(h, w, cell)]

def komiks(img, seed=0):
    sm = cv2.bilateralFilter(img, 9, 60, 9)
    q = (sm.astype(np.int32) // 48 * 48 + 24).clip(0, 255).astype(np.uint8)          # posterizatsiya
    hsv = cv2.cvtColor(q, cv2.COLOR_RGB2HSV).astype(np.float32); hsv[..., 1] = np.clip(hsv[..., 1] * 1.45, 0, 255)
    q = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    g = cv2.cvtColor(sm, cv2.COLOR_RGB2GRAY)
    ed = cv2.adaptiveThreshold(cv2.medianBlur(g, 5), 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 11, 8)
    ink = (ed < 128).astype(np.float32)
    ink = cv2.GaussianBlur(ink, (0, 0), 0.6)
    # halftone: soyalarda qora nuqtalar
    dark = 1 - g.astype(np.float32) / 255
    dm = halftone_maska(*g.shape)
    dots = (dm < np.clip((dark - 0.35) * 1.8, 0, 1) * 1.1).astype(np.float32) * 0.85
    o = q.astype(np.float32) * (1 - dots[..., None] * 0.75)
    # yorug' joylarda qizil nuqtalar (Ben-Day)
    light = np.clip((g.astype(np.float32) / 255 - 0.78) * 4, 0, 1)
    rd = (halftone_maska(*g.shape, 18) < 0.35).astype(np.float32) * light * 0.22
    o = o * (1 - rd[..., None]) + np.array([235, 70, 80], np.float32) * rd[..., None]
    o = o * (1 - ink[..., None])
    o = rgb_split(np.clip(o, 0, 255).astype(np.uint8), 3, 2)                               # bosma siljishi
    return o

def pufak(matn, w=560, nom='comic', sz=46):
    """Nutq pufagi (oq ellips + dum)."""
    t = kes_bosh(matn_rgba(matn, nom, sz, fill=(15, 15, 15, 255), pad=4))
    bw, bh = max(w, t.shape[1] + 90), t.shape[0] + 90
    im = Image.new('RGBA', (bw + 20, bh + 90), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((6, 6, bw + 6, bh + 6), fill=(0, 0, 0, 255)); d.ellipse((10, 10, bw + 2, bh + 2), fill=(255, 255, 255, 255))
    d.polygon([(bw * 0.3, bh - 6), (bw * 0.22, bh + 80), (bw * 0.45, bh - 4)], fill=(0, 0, 0, 255))
    d.polygon([(bw * 0.31, bh - 12), (bw * 0.24, bh + 66), (bw * 0.43, bh - 10)], fill=(255, 255, 255, 255))
    a = np.array(im); return ust_rgba(a, t, (bw + 12 - t.shape[1]) // 2, (bh + 12 - t.shape[0]) // 2)

def caption_box(matn, rang=(255, 226, 60)):
    t = kes_bosh(matn_rgba(matn, 'comic', 40, fill=(15, 15, 15, 255), pad=4)); h, w = t.shape[:2]
    im = Image.new('RGBA', (w + 44, h + 30), (0, 0, 0, 255)); ImageDraw.Draw(im).rectangle((4, 4, w + 39, h + 25), fill=(*rang, 255))
    return ust_rgba(np.array(im), t, 22, 15)

def ono(matn, sz=200, rang=(255, 220, 0), rot=-10):
    t = kes_bosh(matn_rgba(matn, 'bangers', sz, fill=(*rang, 255), stroke=12, stroke_fill=(15, 15, 15, 255), tracking=6, shadow=(10, 12, 0, (220, 40, 50, 255))))
    return transform(t, 1.0, rot)

c1, c2, c3 = caption_box('08:58. Shahar shoshilyapti.'), caption_box('Aziz esa — yo‘q.'), caption_box('Chunki u bilardi:')
o1, o3 = ono('VRRRM!', 170, (255, 220, 0), -8), ono('TIK-TAK!', 170, (90, 220, 255), 7)
bub = pufak('Men hech qachon kechikmayman.', 620)
end = ono('DAVOMI BOR…', 150, (255, 255, 255), -4)

PAPER = grain(np.full((H, W, 3), (246, 240, 226), np.uint8), 6, 1)
cache = {}
yoz = Yoz(yol('out/16_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS; tq = math.floor(t * 12) / 12             # "ikkilik" ritm
    if tq in cache: img = cache[tq]
    else:
        if tq < 6.2:
            img = PAPER.copy()
            for k, (clipk, t0) in enumerate([(A, 0.2), (Bm, 1.9), (C, 3.6)]):
                if tq < t0: continue
                tl = tq - t0; x0, y0, x1, y1 = P[k]
                pop = e_back(lin(tl, 0, 0.25), 2.0)
                fr = komiks(olib(clipk, tl), k)
                fr = zoomla(fr, 1.0 + 0.04 * tl)
                # panel chizig'i
                pan = cv2.copyMakeBorder(fr, 8, 8, 8, 8, cv2.BORDER_CONSTANT, value=(15, 15, 15))
                s = 0.85 + 0.15 * pop
                rgba = np.dstack([pan, np.full(pan.shape[:2], 255, np.uint8)])
                ust(img, transform(rgba, s, 0), (x0 + x1) / 2, (y0 + y1) / 2, alpha=clamp(lin(tl, 0, 0.08)))
                cb = [c1, c2, c3][k]
                if tl > 0.3: ust(img, cb, x0 + 20 + cb.shape[1] / 2, y0 + 16 + cb.shape[0] / 2)
                if k == 0 and tl > 0.6: ust(img, transform(o1, 0.6 + 0.4 * e_back(lin(tl, 0.6, 0.85))), x1 - 250, y1 - 140)
                if k == 2 and tl > 0.6: ust(img, transform(o3, 0.6 + 0.4 * e_back(lin(tl, 0.6, 0.85))), x1 - 260, y1 - 130)
        else:
            tl = tq - 6.2
            img = komiks(olib(F, tl))
            img = zoomla(img, 1.0 + 0.05 * tl)
            ust(img, transform(bub, 0.7 + 0.3 * e_back(lin(tl, 0.2, 0.45))), W * 0.5, H * 0.2)
            if tl > 1.3: ust(img, transform(end, 0.7 + 0.3 * e_back(lin(tl, 1.3, 1.55))), W / 2, H * 0.86)
            if tl < 0.1: img = aralash(img, np.full_like(img, 255), 0.6)
        cache = {tq: img}
    out = img.copy()
    teg(out, TEG, 0.85)
    yoz(out)
yoz.yop()
ovoz(yol('out/16_a.wav'), DUR, musiqa=('mus_738.mp3', 30.0, -5, 0.2, 0.6),
     sfx=[(yol('aud/tick.wav'), 0.2, -10), ('driveby.mp3', 0.6, -10), (yol('aud/tick.wav'), 1.9, -10),
          (yol('aud/tick.wav'), 3.6, -10), (yol('aud/tick.wav'), 4.2, -8), (yol('aud/tock.wav'), 4.7, -8),
          ('sfx_3115.mp3', 5.95, -10), ('sfx_2299.mp3', 6.2, -8)])
birlashtir(yol('out/16_v.mp4'), yol('out/16_a.wav'), yol('out/16-komiks-halftone.mp4'))
print('OK', N)
