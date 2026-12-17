# QURILISH O'ZBEK — «Uy ekspertizasi»: real nuqson surati + raqamli pinlar (ekspert ko'rigi), lupa ostida yaqin kadr,
# qog'oz dalolatnoma, iliq texnik chizma (krem qog'oz, g'isht rangi chiziq), muhr. Global'dan rang, shrift va til bilan farq qiladi.
import sys; sys.path.insert(0, '/home/claude/uslub')
from ui import *
D = '/home/claude/uslub/qu/'
BR = (36, 25, 20); SAND = (242, 227, 198); TER = (200, 85, 61); GOLD = (233, 196, 106); PAPER = (246, 238, 222); INK = (52, 36, 28)

def foto(src, zoom=1.0, fx=0.5, fy=0.5, blur=0):
    im = Image.open(src).convert('RGB'); w, h = im.size
    cw = min(w, h * 9 / 16) / zoom; ch = cw * 16 / 9
    x = max(0, min(w - cw, fx * w - cw / 2)); y = max(0, min(h - ch, fy * h - ch / 2))
    im = im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.LANCZOS)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return vignette(grade(np.array(im), kontrast=1.05, sat=0.92, issiq=0.08), 0.45)

def tag(img, text, x=72, y=300):
    t = T(text, 'mono_b', 28, SAND, track=3); h, w = t.shape[:2]
    put(img, rrect((w + 32, h + 14), 6, TER + (255,)), x, y, 'l'); put(img, t, x + 16, y, 'l'); return img

def bosh(img, a, b, y=420, s=100, sub=None):
    put(img, T(a, 'dmserif', s, SAND), 70, y, 'l'); put(img, T(b, 'dmserif', s, GOLD), 70, y + s * 1.02, 'l')
    if sub: put(img, T(sub, 'inter', 44, SAND), 72, y + s * 1.02 + 92, 'l', alpha=0.85)
    return img

def pin(img, x, y, n, text, tx, ty):
    p = pil(img); d = ImageDraw.Draw(p)
    d.line((x, y, tx, ty), fill=SAND + (230,), width=3)
    d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=SAND + (255,))
    d.ellipse((tx - 34, ty - 34, tx + 34, ty + 34), fill=TER + (255,), outline=SAND + (255,), width=4)
    img = arr(p); put(img, T(str(n), 'inter_b', 40, SAND), tx, ty)
    t = T(text, 'inter_b', 36, SAND); h, w = t.shape[:2]
    put(img, rrect((w + 34, h + 16), 10, BR + (215,)), tx + 50, ty, 'l'); put(img, t, tx + 67, ty, 'l')
    return img

def qogoz(w, h, seed=2):
    a = np.zeros((h, w, 3), np.float32) + np.array(PAPER, np.float32)
    a += np.random.default_rng(seed).normal(0, 4, (h, w, 1))
    return np.clip(a, 0, 255).astype(np.uint8)

def muhr(text1, text2, d_=300, rot=-12):
    p = Image.new('RGBA', (d_, d_), (0, 0, 0, 0)); dr = ImageDraw.Draw(p); c = (TER[0], TER[1], TER[2], 235)
    dr.ellipse((6, 6, d_ - 6, d_ - 6), outline=c, width=10); dr.ellipse((30, 30, d_ - 30, d_ - 30), outline=c, width=4)
    t1 = Image.fromarray(T(text1, 'inter_x', 64, TER)); t2 = Image.fromarray(T(text2, 'mono_b', 22, TER, track=2))
    p.alpha_composite(t1, ((d_ - t1.width) // 2, (d_ - t1.height) // 2 - 6)); p.alpha_composite(t2, ((d_ - t2.width) // 2, (d_ + t1.height) // 2 + 4))
    a = np.array(p); m = np.random.default_rng(5).random(a.shape[:2]) > 0.18; a[..., 3] = (a[..., 3] * m * 0.92).astype(np.uint8)
    return transform(a, 1.0, rot)

# ---------- A: ko'rik ----------
img = foto(D + '../qg/u9.jpg')
img = qorayt(img, 230, 650, 0.72, BR)
img = tag(img, 'UY EKSPERTIZASI · 01'); img = bosh(img, 'Tarnov suvi', 'qayerga ketyapti?', 400, 92, 'Lyoss gruntda bu — poydevor savoli.')
img = pin(img, 590, 815, 1, 'Suv quvurga tushmayapti', 170, 900)
img = pin(img, 585, 1150, 2, 'Devor bo‘ylab oqyapti', 170, 1160)
img = pin(img, 570, 1400, 3, 'Devor tagi — poydevor', 170, 1400)
Image.fromarray(img).save(D + 'A.png')

# ---------- B: lupa + dalolatnoma ----------
img = foto(D + '../qg/u9.jpg', 1.0, 0.5, 0.6, blur=22)
img = np.clip(img.astype(np.float32) * 0.45, 0, 255).astype(np.uint8)
img = tag(img, 'YAQINDAN'); img = bosh(img, 'Bu oddiy dog‘ emas.', 'Bu — signal.', 400, 84)
br = Image.open('/home/claude/demo/g/brick.jpg').convert('RGB'); br = br.crop((150, 0, 998, 848)).resize((600, 600), Image.LANCZOS)
m = Image.new('L', (600, 600), 0); ImageDraw.Draw(m).ellipse((0, 0, 599, 599), fill=255)
lp = Image.new('RGBA', (600, 600), (0, 0, 0, 0)); lp.paste(br, (0, 0), m); lp = np.array(lp)
put(img, soya(lp, 24, (0, 16), 0.7), 540, 900)
p = pil(img); d = ImageDraw.Draw(p)
d.ellipse((240, 600, 840, 1200), outline=SAND + (255,), width=8); d.ellipse((226, 586, 854, 1214), outline=TER + (255,), width=4)
for k in range(60):
    a = k * math.pi / 30; r0 = 314; r1 = 330 if k % 5 else 342
    d.line((540 + r0 * math.cos(a), 900 + r0 * math.sin(a), 540 + r1 * math.cos(a), 900 + r1 * math.sin(a)), fill=SAND + (200,), width=3)
img = arr(p)
put(img, T('× 4', 'mono_b', 30, SAND), 840, 640)
kw, kh = 900, 330; card = qogoz(kw, kh); cp = Image.fromarray(card).convert('RGBA'); dc = ImageDraw.Draw(cp)
dc.rectangle((0, 0, kw - 1, 6), fill=TER + (255,))
cp.alpha_composite(Image.fromarray(T('DALOLATNOMA · 01', 'mono_b', 28, TER, track=2)), (34, 26))
for i, (a, b) in enumerate([('Muammo:', 'devor tagida nam va tuz dog‘lari'), ('Sabab:', 'tarnov suvi devor bo‘ylab tushyapti'), ('Xavf:', 'lyoss grunt namlansa — cho‘kadi')]):
    y = 92 + i * 74; dc.line((34, y + 58, kw - 34, y + 58), fill=(200, 180, 150, 255), width=2)
    t1 = Image.fromarray(T(a, 'inter_b', 36, INK)); cp.alpha_composite(t1, (34, y)); cp.alpha_composite(Image.fromarray(T(b, 'inter', 36, INK)), (34 + t1.width + 10, y))
card = np.array(cp); put(img, soya(transform(card, 1.0, -1.2), 20, (0, 12), 0.6), 540, 1300)
Image.fromarray(img).save(D + 'B.png')

# ---------- C: xulosa (iliq texnik chizma) ----------
img = qogoz(W, H, 7)
p = pil(img); d = ImageDraw.Draw(p)
for x in range(0, W, 48): d.line((x, 0, x, H), fill=TER + (26,), width=1)
for y in range(0, H, 48): d.line((0, y, W, y), fill=TER + (26,), width=1)
GY, WX0, WX1 = 1000, 160, 250
# lyoss grunt shtrixi
m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(WX1, GY + 30), (W, GY + 60), (W, H), (WX1, H)], fill=255)
hl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dh = ImageDraw.Draw(hl)
for k in range(-H, W, 26): dh.line((k, H, k + H, 0), fill=TER + (60,), width=2)
for k in range(0, 400): dh.point((np.random.default_rng(k).integers(WX1, W), np.random.default_rng(k + 999).integers(GY + 60, 1440)), fill=INK + (120,))
p.alpha_composite(Image.composite(hl, Image.new('RGBA', (W, H), (0, 0, 0, 0)), m))
d = ImageDraw.Draw(p)
d.rectangle((WX0, 640, WX1, GY + 230), outline=INK + (255,), width=5, fill=(234, 220, 196, 255))
d.rectangle((WX0 - 40, GY + 230, WX1 + 50, GY + 290), outline=INK + (255,), width=5, fill=(226, 208, 180, 255))
d.polygon([(WX1, GY - 8), (WX1 + 330, GY + 26), (WX1 + 330, GY + 46), (WX1, GY + 22)], fill=TER + (255,))              # otmostka
d.line((WX1, GY + 22, W, GY + 60), fill=INK + (255,), width=4)
d.line((WX1 + 24, 640, WX1 + 24, GY - 80, WX1 + 70, GY - 52, WX1 + 520, GY - 10), fill=INK + (255,), width=14, joint='curve')  # tarnov + uzaytirgich
for k in range(3): d.line((WX1 + 540 + k * 46, GY - 2 + k * 6, WX1 + 570 + k * 46, GY + 2 + k * 6), fill=(60, 120, 170, 255), width=6)
strelka_uch(p, (WX1 + 640, GY + 8), (WX1 + 690, GY + 14), (60, 120, 170, 255), 6, 22)
img = arr(p)
def yorliq(img, n, text, x, y):
    p = pil(img); d = ImageDraw.Draw(p); d.ellipse((x - 26, y - 26, x + 26, y + 26), fill=TER + (255,)); img = arr(p)
    put(img, T(str(n), 'inter_b', 32, PAPER), x, y); put(img, T(text, 'inter_b', 34, INK), x + 44, y, 'l'); return img
img = yorliq(img, 1, 'Tarnov suvi — poydevordan uzoqqa', 330, 880)
img = yorliq(img, 2, 'Otmostka — uzluksiz, uydan qiya', 330, 1090)
img = yorliq(img, 3, 'Lyoss grunt: namlansa cho‘kadi', 330, 1180)
put(img, T('Norma: QMQ 2.01.09-19 · cho‘kuvchan gruntlar', 'mono', 24, INK), 72, 1420, 'l', alpha=0.8)
img = tag(img, 'XULOSA')
put(img, T('Uy olishdan oldin', 'dmserif', 86, INK), 70, 420, 'l'); put(img, T('3 narsani tekshiring.', 'dmserif', 86, TER), 70, 508, 'l')
put(img, muhr('XULOSA', 'UY EKSPERTIZASI'), 860, 700)
Image.fromarray(img).save(D + 'C.png')
varaq3([D + 'A.png', D + 'B.png', D + 'C.png'], D + 'varaq.jpg', sarlavha='QURILISH O‘ZBEK — «Uy ekspertizasi»: real nuqson + dalolatnoma')
print('ok')
