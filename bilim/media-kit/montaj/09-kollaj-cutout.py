# 09 · Mixed-media kollaj / cutout craft (stop-motion 12 kadr/s): qog'oz fon, stiker-kesmalar, "ransom" harflar,
# label-lenta, marker chizgilar, qog'oz yirtilishi o'tishi — Qurilish (O'zbek).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

rng = np.random.default_rng(21)
SEC = [0.0, 2.1, 4.4, 6.7, 9.0]; DUR = 11.0

# ---------- qog'oz fon ----------
def qogoz(rang=(236, 228, 212), seed=0):
    r = np.random.default_rng(seed)
    b = np.zeros((H, W, 3), np.float32) + np.array(rang, np.float32)
    lo = cv2.resize(r.standard_normal((12, 7)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    b += lo[..., None] * 6
    fib = np.zeros((H, W), np.float32)
    for _ in range(900):
        x, y = r.uniform(0, W), r.uniform(0, H); a = r.uniform(0, np.pi); L = r.uniform(6, 30)
        cv2.line(fib, (int(x), int(y)), (int(x + L * np.cos(a)), int(y + L * np.sin(a))), float(r.uniform(-1, 1)), 1, cv2.LINE_AA)
    b += cv2.GaussianBlur(fib, (0, 0), 0.6)[..., None] * 10
    b += r.standard_normal((H, W, 1)).astype(np.float32) * 3
    return np.clip(b, 0, 255).astype(np.uint8)
FONS = [qogoz((236, 228, 212), 1), qogoz((214, 196, 160), 2), qogoz((232, 232, 226), 3), qogoz((240, 214, 180), 4), qogoz((226, 220, 206), 5)]

# ---------- stiker ----------
def stiker(path_or_arr, w, chegara=14, soya=True):
    im = Image.open(path_or_arr).convert('RGBA') if isinstance(path_or_arr, str) else Image.fromarray(path_or_arr)
    a = np.array(im); ys, xs = np.where(a[..., 3] > 30); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    k = w / a.shape[1]; a = cv2.resize(a, (int(a.shape[1] * k), int(a.shape[0] * k)), interpolation=cv2.INTER_AREA)
    p = chegara + 30; a = cv2.copyMakeBorder(a, p, p, p, p, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
    al = (a[..., 3] > 110).astype(np.uint8)
    border = cv2.dilate(al, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (chegara * 2 + 1, chegara * 2 + 1)))
    border = cv2.GaussianBlur(border.astype(np.float32), (0, 0), 1.0)
    o = np.zeros_like(a, np.float32)
    if soya:
        sh = cv2.GaussianBlur(np.roll(np.roll(border, 10, 0), 6, 1), (0, 0), 8) * 0.35
        o[..., 3] = sh * 255
    o[..., :3] = o[..., :3] * (1 - border[..., None]) + 252 * border[..., None]; o[..., 3] = np.maximum(o[..., 3], border * 255)
    fa = a[..., 3:4].astype(np.float32) / 255
    o[..., :3] = o[..., :3] * (1 - fa) + a[..., :3] * fa
    return np.clip(o, 0, 255).astype(np.uint8)

def yirtiq_qogoz(w, h, rang=(250, 248, 240), seed=0, matn=None, nom='mono_b', sz=56, tc=(20, 20, 20)):
    """Yirtilgan qirrali qog'oz parchasi (ixtiyoriy matn bilan)."""
    r = np.random.default_rng(seed); p = 30
    im = Image.new('RGBA', (w + 2 * p, h + 2 * p), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pts = []
    for x in np.linspace(0, w, 40): pts.append((p + x, p + r.uniform(-6, 6)))
    for y in np.linspace(0, h, 14): pts.append((p + w + r.uniform(-6, 6), p + y))
    for x in np.linspace(w, 0, 40): pts.append((p + x, p + h + r.uniform(-6, 6)))
    for y in np.linspace(h, 0, 14): pts.append((p + r.uniform(-6, 6), p + y))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).polygon([(x + 6, y + 9) for x, y in pts], fill=(0, 0, 0, 90))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(6))); d = ImageDraw.Draw(im)
    d.polygon(pts, fill=(*rang, 255))
    a = np.array(im)
    if matn:
        t = kes_bosh(matn_rgba(matn, nom, sz, fill=(*tc, 255), pad=4))
        a = ust_rgba(a, t, (a.shape[1] - t.shape[1]) // 2, (a.shape[0] - t.shape[0]) // 2)
    return a

def label(matn, sz=58):
    """Label-maker lentasi: qora plastik, oq bo'rtma harflar."""
    t = kes_bosh(matn_rgba(matn, 'mono_b', sz, fill=(245, 245, 240, 255), tracking=4, pad=4))
    w, h = t.shape[1] + 60, t.shape[0] + 40
    im = Image.new('RGBA', (w + 30, h + 30), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle((19, 22, w + 14, h + 17), fill=(0, 0, 0, 110))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(5))); d = ImageDraw.Draw(im)
    d.rectangle((12, 12, w + 8, h + 8), fill=(24, 24, 26, 255))
    a = np.array(im); return ust_rgba(a, t, (a.shape[1] - t.shape[1]) // 2, (a.shape[0] - t.shape[0]) // 2)

def ransom(soz, sz=170, seed=0):
    r = np.random.default_rng(seed); out = []
    fonts = ['anton', 'bowlby', 'playfair', 'oswald', 'rubikmono', 'dmserif', 'archivo', 'syne']
    cols = [((250, 248, 240), (15, 15, 15)), ((255, 214, 0), (15, 15, 15)), ((20, 20, 20), (250, 250, 245)), ((215, 40, 40), (255, 255, 255)), ((230, 225, 210), (20, 30, 120)), ((40, 90, 200), (255, 255, 255))]
    for c in soz:
        if c == ' ': out.append(None); continue
        f = fonts[r.integers(len(fonts))]; bg, fg = cols[r.integers(len(cols))]; s = int(sz * r.uniform(0.82, 1.12))
        t = kes_bosh(matn_rgba(c, f, s, fill=(*fg, 255), pad=4, wght=800 if f in ('playfair', 'oswald', 'syne') else None))
        pw, ph = t.shape[1] + int(r.uniform(24, 46)), t.shape[0] + int(r.uniform(24, 46))
        pc = yirtiq_qogoz(pw, ph, bg, int(r.integers(1000)))
        pc = ust_rgba(pc, t, (pc.shape[1] - t.shape[1]) // 2, (pc.shape[0] - t.shape[0]) // 2)
        out.append(transform(pc, 1.0, float(r.uniform(-9, 9))))
    return out

def qator_qoy(img, parchalar, cy, t_bosh, t, gap=-52, step=0.08):
    ws = [(p.shape[1] if p is not None else 60) for p in parchalar]; tot = sum(ws) + gap * (len(ws) - 1); x = W / 2 - tot / 2
    for k, (p, w) in enumerate(zip(parchalar, ws)):
        if p is not None and t >= t_bosh + k * step:
            jit = rng.normal(0, 2, 2) if True else (0, 0)
            ust(img, p, x + w / 2 + jit[0], cy + jit[1])
        x += w + gap

def marker_chiziq(img, pts, p, rang=(215, 30, 40), qal=12):
    """Marker chizig'i: pts bo'ylab p (0..1) qismigacha."""
    if p <= 0: return img
    pts = np.array(pts, np.float32); seg = np.linalg.norm(np.diff(pts, axis=0), axis=1); L = seg.sum() * p
    out = [pts[0]]; acc = 0
    for a, b, s in zip(pts[:-1], pts[1:], seg):
        if acc + s >= L: out.append(a + (b - a) * (L - acc) / max(s, 1e-6)); break
        out.append(b); acc += s
    lay = img.copy(); cv2.polylines(lay, [np.array(out, np.int32)], False, rang, qal, cv2.LINE_AA)
    return cv2.addWeighted(lay, 0.9, img, 0.1, 0)

def doira(cx, cy, rx, ry, n=60, aylana=1.15, seed=0):
    r = np.random.default_rng(seed); a = np.linspace(-0.6, -0.6 + 2 * np.pi * aylana, n)
    return [(cx + rx * np.cos(t) * (1 + r.normal(0, 0.02)), cy + ry * np.sin(t) * (1 + r.normal(0, 0.02))) for t in a]

def yirtish(prev, nxt, p, seed=0):
    """Qog'oz yirtilishi o'tishi: yuqoridan pastga yirtiq chegara siljiydi."""
    r = np.random.default_rng(seed); xs = np.arange(W)
    walk = np.cumsum(r.normal(0, 3.2, W)); walk -= np.linspace(walk[0], walk[-1], W)
    edge = (p * (H + 260) - 130 + walk * 3 + 40 * np.sin(xs / 140 + seed)).astype(np.float32)
    yy = np.arange(H, dtype=np.float32)[:, None]
    new = (yy < edge[None, :]).astype(np.float32)
    rim = ((yy >= edge[None, :]) & (yy < edge[None, :] + 14 + 6 * np.sin(xs / 9)[None, :])).astype(np.float32)
    shadow = np.clip(1 - (yy - edge[None, :] - 14) / 40, 0, 1) * (yy > edge[None, :]) * 0.35
    o = prev.astype(np.float32) * (1 - shadow[..., None])
    o = o * (1 - new[..., None]) + nxt.astype(np.float32) * new[..., None]
    o = o * (1 - rim[..., None]) + 250 * rim[..., None]
    return o.astype(np.uint8)

def tasma(w=220, h=64, rang=(255, 214, 90), alpha=170, seed=0, rot=0):
    r = np.random.default_rng(seed); im = Image.new('RGBA', (w + 20, h + 20), (0, 0, 0, 0))
    pts = [(10, 10)] + [(10 + w, 10 + y) for y in np.linspace(0, h, 7) + r.uniform(-3, 3, 7) * 0] 
    poly = [(10 + r.uniform(-4, 4), 10 + y) for y in np.linspace(0, h, 6)][::-1] + [(10 + w + r.uniform(-4, 4), 10 + y) for y in np.linspace(0, h, 6)]
    ImageDraw.Draw(im).polygon(poly, fill=(*rang, alpha))
    return transform(np.array(im), 1.0, rot)
T1_, T2_, T3_ = tasma(rot=-14, seed=1), tasma(rang=(150, 200, 255), rot=10, seed=2), tasma(rang=(255, 150, 170), rot=-6, seed=3)

# ---------- tayyorlov: kesmalar (Pixabay fotolari rasm/ papkasida: 1015125, 1636347, 4516177, 1474454; uy — video 15356) ----------
def _kes(manba, model, chiqish):
    if os.path.exists(chiqish): return
    im = np.array(Image.open(manba).convert('RGB')) if isinstance(manba, str) else manba
    m = segment(im, model, w=min(1024, im.shape[1]))
    Image.fromarray(np.dstack([im, (np.clip(m, 0, 1) * 255).astype(np.uint8)])).save(chiqish)
_kes(yol('rasm/1015125.jpg'), 'isnet-general-use', yol('rasm/c_calc.png'))
_kes(yol('rasm/1636347.jpg'), 'u2net_human_seg', yol('rasm/c_worker.png'))
_kes(yol('rasm/4516177.jpg'), 'isnet-general-use', yol('rasm/c_key.png'))
if not os.path.exists(yol('rasm/c_house.png')): _kes(kadr(yol('f/15356.mp4'), 6.0), 'isnet-general-use', yol('rasm/c_house.png'))

# ---------- elementlar ----------
R0 = ransom('UY', 190, 2); R1 = ransom('QURISHDAN', 96, 3); R2 = ransom('OLDIN', 150, 7)
hand = kes_bosh(matn_rgba('3 ta savol:', 'caveat', 120, wght=700, fill=(205, 30, 40, 255)))
calc = stiker(yol('rasm/c_calc.png'), 860)
plan = yirtiq_qogoz(820, 560, (250, 250, 250), 4)
pl = cv2.resize(np.array(Image.open(yol('rasm/1474454.jpg')).convert('RGB')), (780, 520))
plan[50:570, 50:830, :3] = pl; plan = transform(plan, 1.0, -4)
work = stiker(yol('rasm/c_worker.png'), 760)
house = stiker(yol('rasm/c_house.png'), 980)
key = stiker(yol('rasm/c_key.png'), 560)
L1, L2, L3 = label('1. BYUDJET ANIQMI?'), label('2. CHIZMA TAYYORMI?'), label('3. USTA ISHONCHLIMI?')
n1 = kes_bosh(matn_rgba('+20% zaxira!', 'caveat', 110, wght=700, fill=(205, 30, 40, 255)))
n2 = kes_bosh(matn_rgba('arxitektor bilan', 'caveat', 96, wght=700, fill=(30, 60, 190, 255)))
n3 = kes_bosh(matn_rgba('oldingi ishlarini ko‘ring', 'caveat', 90, wght=700, fill=(205, 30, 40, 255)))
fin1 = kes_bosh(matn_rgba('Keyin —', 'caveat', 120, wght=700, fill=(25, 25, 25, 255)))
fin2 = ransom('QURILISH!', 100, 11)
TEG = teg_rgba('09 · KOLLAJ / CUTOUT STOP-MOTION')

def sahna(k, tl, i):
    img = FONS[k].copy()
    pop = lambda d: e_back(lin(tl, d, d + 0.25), 2.2)
    if k == 0:
        qator_qoy(img, R0, H * 0.30, 0.1, tl); qator_qoy(img, R1, H * 0.43, 0.35, tl, step=0.05); qator_qoy(img, R2, H * 0.56, 0.9, tl)
        if tl > 1.35: ust(img, hand, W / 2 + 40, H * 0.69)
    elif k == 1:
        s = pop(0.1); ust(img, transform(calc, max(0.01, s), 3), W / 2, H * 0.47) if s > 0.02 else None
        if s > 0.9: ust(img, T1_, W * 0.62, H * 0.36)
        if tl > 0.55: ust(img, transform(L1, 1, -3), W / 2, H * 0.25)
        img = marker_chiziq(img, doira(W * 0.30, H * 0.52, 190, 150, seed=1), lin(tl, 0.9, 1.4))
        if tl > 1.45: ust(img, transform(n1, 1, -6), W * 0.36, H * 0.69)
    elif k == 2:
        if tl > 0.08: ust(img, plan, W / 2 + 120 * (1 - e_out(lin(tl, 0.08, 0.35))), H * 0.48)
        if tl > 0.35: ust(img, T2_, W * 0.2, H * 0.335); ust(img, T3_, W * 0.82, H * 0.335)
        if tl > 0.5: ust(img, transform(L2, 1, 2), W / 2, H * 0.24)
        for j, (cx, cy) in enumerate([(W * 0.3, H * 0.62), (W * 0.52, H * 0.62), (W * 0.74, H * 0.62)]):
            img = marker_chiziq(img, [(cx - 30, cy), (cx - 5, cy + 30), (cx + 45, cy - 40)], lin(tl, 0.8 + j * 0.2, 1.0 + j * 0.2), (30, 150, 60), 14)
        if tl > 1.5: ust(img, transform(n2, 1, -4), W / 2, H * 0.74)
    elif k == 3:
        s = pop(0.1); ust(img, transform(work, max(0.01, s), -2), W / 2 + 60, H * 0.53) if s > 0.02 else None
        if tl > 0.5: ust(img, transform(L3, 1, -2), W / 2, H * 0.22)
        img = marker_chiziq(img, [(W * 0.12, H * 0.80), (W * 0.5, H * 0.795), (W * 0.88, H * 0.805)], lin(tl, 1.0, 1.4), qal=14)
        if tl > 1.3: ust(img, transform(n3, 1, -3), W / 2, H * 0.745)
    else:
        s = pop(0.05); ust(img, transform(house, max(0.01, s), 0), W / 2, H * 0.40) if s > 0.02 else None
        s2 = pop(0.35); ust(img, transform(key, max(0.01, s2), 12), W * 0.66, H * 0.60) if s2 > 0.02 else None
        if tl > 0.7: ust(img, transform(fin1, 1, -4), W * 0.32, H * 0.70)
        qator_qoy(img, fin2, H * 0.79, 0.9, tl, step=0.06)
    return img

yoz = Yoz(yol('out/09_v.mp4'))
N = int(DUR * FPS)
sfx = []
for c in SEC[1:]: sfx.append((yol('aud/tear.wav'), c - 0.25, -6))
prev_q = None; cache = None
for i in range(N):
    t = i / FPS
    tq = math.floor(t * 12) / 12                         # stop-motion: 12 kadr/s
    k = sum(1 for c in SEC if tq >= c) - 1; tl = tq - SEC[k]
    if tq != prev_q:
        img = sahna(k, tl, i)
        # yirtilish o'tishi (oldingi sahna ustidan)
        if k > 0 and tl < 0.35:
            img = yirtish(sahna(k - 1, SEC[k] - SEC[k - 1] - 0.01, i), img, e_io(tl / 0.35), seed=k)
        img = vignette(img, 0.25)
        cache = img; prev_q = tq
    out = grain(cache, 4, i // 2)
    teg(out, TEG, 0.85)
    yoz(out)
yoz.yop()
ovoz(yol('out/09_a.wav'), DUR, musiqa=('mus_121.mp3', 30.0, -4, 0.3, 0.8), sfx=sfx + [(yol('aud/tick.wav'), 2.2, -8), (yol('aud/tick.wav'), 6.8, -8), (yol('aud/tick.wav'), 9.05, -8)])
birlashtir(yol('out/09_v.mp4'), yol('out/09_a.wav'), yol('out/09-kollaj-cutout-stopmotion.mp4'))
print('OK', N)
