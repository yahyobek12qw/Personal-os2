# AVTOMOBIL — «Chorraha 3D»: Blender'da yasalgan 3D chorraha (kunduzgi yorug'lik, real soyalar) + toza grafika:
# Oswald sarlavha, raqamli nishonlar, harakat lentalari, YHQ bandi kartasi. Bolalarcha element yo'q.
import sys, json; sys.path.insert(0, '/home/claude/uslub')
from ui import *
D = '/home/claude/uslub/a/'
YEL = (255, 196, 0); GRN = (34, 197, 94); AMB = (255, 159, 10); RED = (239, 68, 68); WH = (255, 255, 255); DK = (12, 14, 18)

def yuk(v):
    img = np.array(Image.open(D + f'r{v}.png').convert('RGB')); return img, json.load(open(D + f'r{v}.json'))

def tag(img, text, x=72, y=300):
    t = T(text, 'mono_b', 28, DK, track=3); h, w = t.shape[:2]
    put(img, rrect((w + 32, h + 14), 6, YEL + (255,)), x, y, 'l'); put(img, t, x + 16, y, 'l'); return img

def bosh(img, a, b, y=410, s=124):
    put(img, T(a, 'oswald', s, WH, wght=700), 66, y, 'l'); put(img, T(b, 'oswald', s, YEL, wght=700), 66, y + s * 1.0, 'l'); return img

def nishon(img, x, y, n, col=WH, ring=YEL, r=40):
    p = pil(img); d = ImageDraw.Draw(p)
    d.polygon([(x - 12, y + r - 6), (x + 12, y + r - 6), (x, y + r + 16)], fill=ring + (255,))
    d.ellipse((x - r - 6, y - r - 6, x + r + 6, y + r + 6), fill=ring + (255,)); d.ellipse((x - r, y - r, x + r, y + r), fill=col + (255,))
    img = arr(p); put(img, T(str(n), 'oswald', 54, DK, wght=700), x, y + 1); return img

def chip(img, text, x, y):
    t = T(text, 'inter_b', 32, WH, track=1); h, w = t.shape[:2]
    put(img, rrect((w + 44, h + 26), (h + 26) // 2, (12, 14, 18, 190), outline=(255, 255, 255, 70), width=2), x, y); put(img, t, x, y); return w + 44

def karta(img, x, y, sarl, matn, col, w=560):
    h = 118; c = rrect((w, h), 18, (10, 12, 16, 215)); c[:, :10, :3] = col; c[:, :10, 3] = np.where(c[:, :10, 3] > 0, 255, 0)
    put(img, soya(c, 14, (0, 8), 0.5), x, y)
    put(img, T(sarl, 'inter_b', 34, col), x - w / 2 + 34, y - 24, 'l'); put(img, T(matn, 'inter', 32, WH), x - w / 2 + 34, y + 24, 'l'); return img

# ---------- A: savol ----------
img, P = yuk('A')
img = qorayt(img, 230, 640, 0.62, DK)
img = tag(img, 'YO‘L TAHLILI · 07'); img = bosh(img, 'KIM BIRINCHI', 'O‘TADI?')
for k in (1, 2, 3): x, y = P[f'm{k}']; img = nishon(img, x, y - 62, k)
ws = []; tx = ['TENG YO‘LLAR', 'BELGI YO‘Q', 'SVETOFOR YO‘Q']
tot = sum(T(t, 'inter_b', 32, WH, track=1).shape[1] + 44 for t in tx) + 2 * 16; x = 540 - tot / 2
for t in tx:
    w = T(t, 'inter_b', 32, WH, track=1).shape[1] + 44; chip(img, t, x + w / 2, 1400); x += w + 16
Image.fromarray(img).save(D + 'A.png')

# ---------- B: tahlil ----------
img, P = yuk('B')
img = qorayt(img, 230, 640, 0.62, DK)
img = tag(img, 'TAHLIL'); img = bosh(img, 'O‘NG QO‘L', 'QOIDASI', 410, 118)
put(img, T('O‘ngdagiga yo‘l bering.', 'inter', 42, WH), 70, 650, 'l', alpha=0.9)
for k, c in ((1, AMB), (2, GRN), (3, RED)): x, y = P[f'm{k}']; img = nishon(img, x, y - 62, k, WH, c)
img = karta(img, 800, 630, '2 — o‘ngi bo‘sh', '1-bo‘lib o‘tadi', GRN, 440)
img = karta(img, 640, 1370, '1 — o‘ngida «2»', 'kutadi, keyin o‘tadi', AMB, 520)
img = karta(img, 330, 1250, '3 — o‘ngida «1»', 'eng oxirida o‘tadi', RED, 500)
Image.fromarray(img).save(D + 'B.png')

# ---------- C: javob ----------
img, P = yuk('C')
img = qorayt(img, 220, 720, 0.7, DK)
img = tag(img, 'JAVOB')
cx = [250, 540, 830]
for (k, c), x in zip(((2, GRN), (1, AMB), (3, RED)), cx):
    img = nishon(img, x, 470, k, WH, c, r=66)
p = pil(img)
for x0, x1 in ((cx[0] + 90, cx[1] - 90), (cx[1] + 90, cx[2] - 90)):
    chiziq(p, [(x0, 470), (x1 - 10, 470)], WH + (230,), 6); strelka_uch(p, (x0, 470), (x1, 470), WH + (230,), 6, 24)
img = arr(p)
put(img, T('Navbat o‘ng tomondan hisoblanadi.', 'inter_b', 42, WH), 540, 625)
x, y = P['m2']; img = nishon(img, x, y - 70, 2, WH, GRN)
put(img, rrect((330, 58), 29, GRN + (255,)), x, y - 170); put(img, T('1-BO‘LIB O‘TADI', 'inter_b', 28, DK), x, y - 170)
kw = 940; c = rrect((kw, 220), 22, (10, 12, 16, 225)); put(img, soya(c, 16, (0, 10), 0.5), 540, 1320)
put(img, T('YHQ · 105-BAND', 'mono_b', 30, YEL, track=2), 540 - kw / 2 + 40, 1250, 'l')
put(img, T('Teng ahamiyatli yo‘llar chorrahasida', 'inter_b', 40, WH), 540 - kw / 2 + 40, 1310, 'l')
put(img, T('o‘ngdan kelayotganga yo‘l beriladi.', 'inter_b', 40, WH), 540 - kw / 2 + 40, 1365, 'l')
Image.fromarray(img).save(D + 'C.png')
varaq3([D + 'A.png', D + 'B.png', D + 'C.png'], D + 'varaq.jpg', sarlavha='AVTOMOBIL — «Chorraha 3D»: 3D sahna + aniq qoida (YHQ)')
print('ok')
