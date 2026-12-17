# KINO — «Kadr siri»: jamoat mulki film kadri (Steamboat Bill, Jr., 1928) + muzlatish + ingichka amber texnik chiziqlar,
# Instrument Serif kursiv + IBM Plex Mono; 3-kadr — toza texnik yon-kesim sxemasi (chizma emas, muhandislik diagrammasi).
import sys, math; sys.path.insert(0, '/home/claude/uslub')
from ui import *
D = '/home/claude/uslub/k/'; SRC = '/home/claude/demo/k/seg.webm'
AMB = (242, 165, 65); CR = (240, 238, 232); DK = (10, 10, 12); FX = 0.49

def kadr(t):
    f = klip(SRC, t, 0.1, fx=FX, fy=0.5, fps=24)[0]
    return f
def map_xy(x, y):
    k = 1920 / 1080; return x * k - (1426 * k * FX - W / 2), y * k
WIN = (map_xy(640, 636), map_xy(760, 711)); HEAD = map_xy(683, 724); SHL = (map_xy(645, 770), map_xy(727, 770))

def film(img, fz=False):
    img = grade(img, kontrast=1.15 if fz else 1.08, gamma=0.95)
    img = grain(img, 12, 7); return vignette(img, 0.5)

def tag(img, text, x=72, y=300):
    put(img, T(text, 'mono_b', 28, AMB, track=4), x, y, 'l')
    p = pil(img); ImageDraw.Draw(p).line((x, y + 26, x + 230, y + 26), fill=AMB + (255,), width=3); return arr(p)

def bosh(img, a, b, y=420, s=104):
    put(img, T(a, 'iserif', s, CR), 66, y, 'l'); put(img, T(b, 'iserif_i', s, AMB), 66, y + s * 0.98, 'l'); return img

def ld(p, pts, w=3, col=AMB, a=255, dash=None): chiziq(p, pts, col + (a,), w, dash)

# ---------- A ----------
img = film(kadr(27.4))
img = qorayt(img, 230, 640, 0.66, DK)
img = tag(img, 'KADR SIRI · 01')
img = bosh(img, 'Bu sahnada', 'hiyla yo‘q.')
p = pil(img)
ld(p, [(130, 700), (130, 1060)], 3); ld(p, [(112, 700), (148, 700)], 3); ld(p, [(112, 1060), (148, 1060)], 3)
img = arr(p)
put(img, rrect((330, 150), 10, (10, 10, 12, 170)), 160, 885, 'l')
put(img, T('OLD DEVOR', 'mono_b', 26, AMB, track=2), 180, 850, 'l'); put(img, T('2 tonnaga yaqin', 'iserif_i', 58, CR), 180, 905, 'l')
hx, hy = HEAD; p = pil(img); d = ImageDraw.Draw(p)
d.ellipse((hx - 60, hy - 90, hx + 60, hy + 70), outline=AMB + (255,), width=3)
ld(p, [(hx + 62, hy - 30), (hx + 230, hy - 120)], 3); img = arr(p)
put(img, T('BUSTER KEATON', 'mono_b', 26, AMB, track=2), hx + 240, hy - 150, 'l'); put(img, T('dublyorsiz', 'iserif_i', 50, CR), hx + 240, hy - 100, 'l')
put(img, T('STEAMBOAT BILL, JR. · 1928', 'mono', 24, CR, track=2), 1008, 300, 'r', alpha=0.8)
Image.fromarray(img).save(D + 'A.png')

# ---------- B: muzlatish + push-in ----------
f = kadr(30.333); s = 1.7; P = (540, 900)
A = np.array([[s, 0, P[0] - s * HEAD[0]], [0, s, P[1] - s * HEAD[1]]], np.float32)
img = cv2.warpAffine(f, A, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
img = film(img, True)
img = np.clip(img.astype(np.float32) * 1.28 + 6, 0, 255).astype(np.uint8)
def M(q): return (s * (q[0] - HEAD[0]) + P[0], s * (q[1] - HEAD[1]) + P[1])
p = pil(img); d = ImageDraw.Draw(p)
for x in (W / 3, 2 * W / 3): d.line((x, 0, x, H), fill=CR + (45,), width=2)
for y in (H / 3, 2 * H / 3): d.line((0, y, W, y), fill=CR + (45,), width=2)
(a0, b0), (a1, b1) = M(WIN[0]), M(WIN[1]); hx, hy = M(HEAD)
d.rectangle((a0, b0, a1, b1), outline=AMB + (255,), width=4)
r = 24 * 1.78 * s; d.ellipse((hx - r, hy - r * 1.2, hx + r, hy + r * 1.2), outline=AMB + (255,), width=3)
(sx0, sy0), (sx1, _) = M(SHL[0]), M(SHL[1])
for xe, xs in ((a0, sx0), (a1, sx1)):
    d.line((xe, b1 + 8, xe, sy0 + 30), fill=AMB + (170,), width=2); d.line((xe, sy0, xs, sy0), fill=AMB + (255,), width=4)
    for xx in (xe, xs): d.line((xx, sy0 - 16, xx, sy0 + 16), fill=AMB + (255,), width=4)
img = arr(p)
img = qorayt(img, 230, 600, 0.6, DK)
img = tag(img, 'MUZLATILGAN KADR')
put(img, T('Bosh va deraza orasida', 'iserif', 76, CR), 66, 410, 'l')
put(img, T('atigi 5 sm.', 'iserif_i', 120, AMB), 66, 510, 'l')
put(img, T('DERAZA ROMI', 'mono_b', 24, AMB, track=2), a1 + 16, b0 + 20, 'l')
put(img, T('YELKA', 'mono_b', 24, AMB, track=2), sx1 + 30, sy0 + 40, 'l')
Image.fromarray(img).save(D + 'B.png')

# ---------- C: texnik sxema ----------
img = np.zeros((H, W, 3), np.uint8); img[:] = (14, 13, 16); img = don(img, 4, 9)
p = pil(img); d = ImageDraw.Draw(p)
GY, X0, L, TH, HX = 1150, 160, 560, 50, 560
d.line((60, GY, 1020, GY), fill=CR + (200,), width=3)
for k in range(60, 1020, 30): d.line((k, GY, k - 18, GY + 18), fill=CR + (60,), width=2)
u0, u1 = (HX - 58 - X0) / L, (HX + 58 - X0) / L
def plita(ang, al, w):
    a = math.radians(ang); ux, uy = math.cos(a), -math.sin(a); nx, ny = -uy, ux   # devor bo'ylab va qalinlik yo'nalishi
    def pt(u, t): return (X0 + L * u * ux + TH * t * nx * -1, GY + L * u * uy + TH * t * ny * -1)
    for (ua, ub) in ((0, u0), (u1, 1)):
        d.polygon([pt(ua, 0), pt(ub, 0), pt(ub, 1), pt(ua, 1)], outline=AMB + (al,), width=w)
plita(90, 70, 2); plita(45, 120, 2); plita(0, 255, 4)
d.ellipse((X0 - 10, GY - 10, X0 + 10, GY + 10), fill=AMB + (255,))
arc = [(X0 + (L + 40) * math.cos(math.radians(t)), GY - (L + 40) * math.sin(math.radians(t))) for t in range(86, 6, -4)]
chiziq(p, arc, CR + (150,), 3, dash=(16, 12)); strelka_uch(p, arc[-2], arc[-1], CR + (200,), 3, 20)
d.ellipse((HX - 26, GY - 250, HX + 26, GY - 198), fill=CR + (255,))
d.rounded_rectangle((HX - 40, GY - 190, HX + 40, GY - 70), 22, fill=CR + (255,)); d.rectangle((HX - 30, GY - 80, HX - 6, GY), fill=CR + (255,)); d.rectangle((HX + 6, GY - 80, HX + 30, GY), fill=CR + (255,))
for xe, xs in ((HX - 58, HX - 40), (HX + 40, HX + 58)):
    d.line((xe, GY - 120, xs, GY - 120), fill=AMB + (255,), width=4)
    for xx in (xe, xs): d.line((xx, GY - 134, xx, GY - 106), fill=AMB + (255,), width=3)
d.line((HX - 66, GY - 120, 470, GY + 110), fill=AMB + (255,), width=2)
d.line((X0 + 26, GY - L + 60, 196, 700), fill=AMB + (255,), width=2)
img = arr(p)
put(img, T('2 TONNALIK FASAD', 'mono_b', 26, AMB, track=2), 204, 700, 'l')
put(img, T('SHARNIR', 'mono_b', 24, AMB, track=2), X0 - 40, GY + 48, 'l')
put(img, T('DERAZA TIRQISHI', 'mono_b', 26, AMB, track=2), 120, GY + 140, 'l'); put(img, T('har tomonda ~5 sm', 'iserif_i', 52, CR), 120, GY + 192, 'l')
fr = np.array(Image.fromarray(film(kadr(30.333))).crop((150, 560, 930, 1160)).resize((330, 254), Image.LANCZOS))
fr = np.dstack([fr, np.full(fr.shape[:2], 255, np.uint8)]); bx = rrect((342, 266), 4, AMB + (255,)); bx[6:260, 6:336] = fr
put(img, bx, 820, 1300); put(img, T('ASL KADR', 'mono_b', 22, AMB, track=2), 655, 1452, 'l')
img = tag(img, 'QANDAY OLINGAN')
put(img, T('Keaton aniq nuqtada', 'iserif', 80, CR), 66, 410, 'l'); put(img, T('turdi. Xolos.', 'iserif_i', 104, AMB), 66, 506, 'l')
Image.fromarray(img).save(D + 'C.png')
varaq3([D + 'A.png', D + 'B.png', D + 'C.png'], D + 'varaq.jpg', sarlavha='KINO — «Kadr siri»: asl kadr + muzlatish + texnik sxema')
print('ok')
