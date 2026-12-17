# MULTIK (Inkframe Stories, EN) — «Case File»: haqiqiy arxiv hujjatlari (jamoat mulki) qorong'i stol ustida,
# Playfair sarlavha + bitta qizil urg'u, yozuv mashinkasi kartalari, aniq (chizma emas) qizil belgilar. Bolalarcha element yo'q.
import sys; sys.path.insert(0, '/home/claude/uslub')
from ui import *
D = '/home/claude/uslub/m/'
CREAM = (237, 230, 214); RED = (200, 16, 46); INK = (24, 22, 20); GOLD = (201, 162, 39)

def sepia(im, k=0.85):
    g = np.array(im.convert('L')).astype(np.float32) / 255
    t = np.stack([g * 255 * 1.0, g * 255 * 0.93, g * 255 * 0.80], -1)
    return Image.fromarray(np.clip(t * k + (1 - k) * np.stack([g * 255] * 3, -1), 0, 255).astype(np.uint8))

def fon(src, blur=34, qora=0.78):
    b = cover(Image.open(src).convert('RGB'), W, H).filter(ImageFilter.GaussianBlur(blur))
    a = np.array(sepia(b, 0.6)).astype(np.float32) * (1 - qora)
    a = vignette(np.clip(a, 0, 255).astype(np.uint8), 0.55)
    return don(a, 7, 3)

def bosma(im, w, border=22, rot=0.0, col=(240, 235, 222)):
    """oq hoshiyali arxiv bosmasi + soya"""
    im = im.convert('RGB'); h = int(im.height * w / im.width); im = im.resize((w, h), Image.LANCZOS)
    c = Image.new('RGBA', (w + 2 * border, h + 2 * border + 10), col + (255,)); c.paste(im, (border, border))
    a = np.array(c); a = transform(a, 1.0, rot) if rot else a
    return soya(a, 26, (0, 18), 0.65)

def lenta(w=170, h=46, rot=0.0):
    p = Image.new('RGBA', (w, h), (226, 214, 180, 150)); d = ImageDraw.Draw(p)
    for x in range(0, w, 7): d.line((x, 0, x, h), fill=(255, 255, 255, 18))
    a = np.array(p); return transform(a, 1.0, rot)

def karta(qatorlar, w=640, rot=0.0, sarlavha='CASE NOTE'):
    """yozuv mashinkasi indeks kartasi"""
    lh = 46; h = 110 + lh * len(qatorlar)
    p = Image.new('RGBA', (w, h), (236, 229, 210, 255)); d = ImageDraw.Draw(p)
    for k in range(3, 40): d.line((0, 70 + (k - 2) * lh, w, 70 + (k - 2) * lh), fill=(150, 175, 200, 90), width=2)
    d.line((0, 62, w, 62), fill=(200, 60, 60, 160), width=3)
    p.alpha_composite(Image.fromarray(T(sarlavha, 'mono_b', 26, (120, 30, 30))), (30, 16))
    for i, (a, b) in enumerate(qatorlar):
        t1 = Image.fromarray(T(a, 'mono_b', 27, (40, 36, 32))); t2 = Image.fromarray(T(b, 'mono', 27, (40, 36, 32)))
        p.alpha_composite(t1, (28, 66 + i * lh)); p.alpha_composite(t2, (28 + t1.width + 4, 66 + i * lh))
    a = np.array(don(np.array(p.convert('RGB')), 5)); a = np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
    a = transform(a, 1.0, rot) if rot else a
    return soya(a, 18, (0, 12), 0.6)

def dymo(text):
    t = T(text, 'mono_b', 34, (245, 245, 245), track=4); h, w = t.shape[:2]
    p = rrect((w + 40, h + 18), 6, (16, 16, 18, 255)); p = Image.fromarray(p); p.alpha_composite(Image.fromarray(t), (20, 9)); return soya(np.array(p), 8, (0, 6), 0.6)

def sarlavha(img, q1, q2, y=360, s1=86, s2=96):
    img = qorayt(img, 250, 600, 0.55)
    put(img, T('CASE FILE  №014   ·   PARIS, 1925', 'mono', 26, CREAM, track=2), 72, 300, 'l', alpha=0.75)
    p = pil(img); ImageDraw.Draw(p).line((72, 326, 1008, 326), fill=RED + (230,), width=3); img = arr(p)
    put(img, T(q1, 'playfair', s1, CREAM, wght=900), 70, y + 70, 'l')
    put(img, T(q2, 'iserif_i', s2, RED), 72, y + 170, 'l')
    return img

def halqa(img, cx, cy, rx, ry, col=RED, w=5):
    p = pil(img); d = ImageDraw.Draw(p)
    for k in range(2): d.ellipse((cx - rx - k * 3, cy - ry + k * 2, cx + rx + k * 2, cy + ry - k), outline=col + (235,), width=w - k * 2)
    return arr(p)

def subt(img, a, b, y=1450):
    t1 = T(a, 'inter_b', 58, (255, 255, 255), stroke=5, stroke_col=(12, 10, 10)); t2 = T(b, 'inter_b', 58, GOLD, stroke=5, stroke_col=(12, 10, 10))
    gap = 10; w = t1.shape[1] + t2.shape[1] + gap
    box = rrect((w + 40, max(t1.shape[0], t2.shape[0]) + 14), 14, (10, 9, 9, 170)); put(img, box, 540, y)
    put(img, t1, 540 - w / 2, y, 'l'); put(img, t2, 540 - w / 2 + t1.shape[1] + gap, y, 'l'); return img

# ---------- A: hook ----------
ef = Image.open(D + 'eiffel.jpg'); ef = ef.crop((300, 250, 3540, 4300))
img = fon(D + 'eiffel.jpg')
pr = bosma(sepia(ef, 0.75), 640, rot=-2.2); put(img, pr, 520, 1000)
put(img, lenta(180, 46, 14), 300, 635); put(img, lenta(180, 46, -10), 740, 628)
img = halqa(img, 520, 735, 52, 128)
p = pil(img); d = ImageDraw.Draw(p); d.line((566, 700, 770, 760), fill=RED + (230,), width=3); img = arr(p)
put(img, karta([('IRON:', ' 7,300 tonnes'), ('FOR SALE?', ' "scrap"')], 360, 3, 'EXHIBIT A'), 860, 820)
img = subt(img, 'In 1925, a stranger', 'sold it.')
img = sarlavha(img, 'He sold the Eiffel Tower.', 'For scrap.', y=330)
Image.fromarray(img).save(D + 'A.png')

# ---------- B: odam ----------
mg = sepia(Image.open(D + 'mugshot.jpg').crop((0, 0, 1280, 790)), 0.55)
img = fon(D + 'mugshot.jpg', 40, 0.8)
put(img, bosma(Image.open(D + 'doj.jpg'), 430, 14, rot=6, col=(232, 226, 210)), 800, 1240)
put(img, bosma(mg, 860, 20, rot=-1.5), 520, 905)
put(img, lenta(200, 50, -8), 230, 630); put(img, lenta(200, 50, 9), 860, 617)
img = halqa(img, 634, 885, 140, 188)
put(img, dymo('VICTOR LUSTIG'), 330, 1108)
put(img, karta([('POSED AS', ' — a government official'), ('SOLD', ' — the tower, "for scrap"'), ('BUYER', ' — André Poisson')], 690, -2), 420, 1300)
img = sarlavha(img, 'The buyer was real.', 'The seller was not.', y=330)
img = subt(img, 'He played', 'an official.')
Image.fromarray(img).save(D + 'B.png')

# ---------- C: burilish ----------
img = fon(D + 'eiffel.jpg', 50, 0.84)
put(img, bosma(Image.open(D + 'banknote.jpg'), 520, 12, rot=-9, col=(230, 224, 208)), 760, 1330)
put(img, bosma(sepia(ef, 0.75), 470, 18, rot=4), 720, 900)
face = mg.crop((640, 120, 1180, 700))
put(img, bosma(face, 380, 18, rot=-6), 290, 960)
put(img, lenta(150, 42, 20), 230, 720)
p = pil(img); d = ImageDraw.Draw(p)
d.line((420, 900, 610, 820), fill=RED + (240,), width=4); d.ellipse((410, 890, 430, 910), fill=RED + (255,)); d.ellipse((600, 810, 620, 830), fill=RED + (255,))
img = arr(p)
put(img, karta([('ATTEMPT #2', ' — same pitch, new buyer'), ('RESULT', ' — the buyer went to police')], 700, 2, 'CASE NOTE'), 470, 1230)
img = subt(img, 'He', 'came back.')
img = sarlavha(img, 'Then he came back.', 'To sell it again.', y=330)
Image.fromarray(img).save(D + 'C.png')
varaq3([D + 'A.png', D + 'B.png', D + 'C.png'], D + 'varaq.jpg', sarlavha='MULTIK (Inkframe) — «Case File»: arxiv hujjatlari, kattalar uchun')
print('ok')
