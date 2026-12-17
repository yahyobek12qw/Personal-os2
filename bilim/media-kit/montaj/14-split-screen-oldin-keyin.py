# 14 · Split-screen va "oldin/keyin" slayderi — Qurilish (O'zbek).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

src = yol('f') + '/'
OLD_h = klip(src + '141636.mp4', 3.0, 4.0, sw=W, sh=H // 2, fx=0.5, fy=0.55, fps=30)
NEW_h = klip(src + '15356.mp4', 1.0, 4.0, sw=W, sh=H // 2, fx=0.5, fy=0.5, zoom=1.25, fps=30)
OLD_f = klip(src + '141636.mp4', 7.0, 5.5, fx=0.47, fy=0.5, zoom=1.0, fps=30)
NEW_f = klip(src + '15356.mp4', 5.0, 5.5, fx=0.55, fy=0.55, zoom=1.35, fps=30)
DUR = 9.4
TEG = teg_rgba('14 · SPLIT-SCREEN + OLDIN/KEYIN SLAYDER')

def yorliq(s, bg, fg=(255, 255, 255)):
    t = kes_bosh(matn_rgba(s, 'inter_x', 46, fill=(*fg, 255), tracking=8, pad=4)); h, w = t.shape[:2]
    im = Image.new('RGBA', (w + 56, h + 34), (0, 0, 0, 0)); ImageDraw.Draw(im).rounded_rectangle((0, 0, w + 55, h + 33), 14, fill=(*bg, 235))
    return ust_rgba(np.array(im), t, 28, 17)
YO, YK = yorliq('OLDIN', (20, 20, 20)), yorliq('KEYIN', (255, 196, 0), (20, 20, 20))
Q1 = kes_bosh(matn_rgba('Siz qaysi birini', 'inter_x', 84, fill=(255, 255, 255, 255), shadow=(0, 5, 12, (0, 0, 0, 200))))
Q2 = kes_bosh(matn_rgba('tanlardingiz?', 'playfair_i', 110, wght=700, fill=(255, 210, 60, 255), shadow=(0, 5, 12, (0, 0, 0, 200))))

def tutqich(img, x):
    x = int(x); cv2.line(img, (x, 0), (x, H), (255, 255, 255), 6, cv2.LINE_AA)
    cv2.circle(img, (x, H // 2), 54, (255, 255, 255), -1, cv2.LINE_AA)
    for d in (-1, 1):
        pts = np.array([[x + d * 16, H // 2 - 16], [x + d * 34, H // 2], [x + d * 16, H // 2 + 16]], np.int32)
        cv2.fillPoly(img, [pts], (30, 30, 30), cv2.LINE_AA)
    return img

yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
GB = 0.62 * np.exp(-((yy - 0.77) / 0.1) ** 2)
yoz = Yoz(yol('out/14_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    if t < 3.9:
        img = np.zeros((H, W, 3), np.uint8)
        a = e_expo(lin(t, 0, 0.5)); b = e_expo(lin(t, 0.15, 0.65))
        top = zoomla(olib(OLD_h, t), 1.02 + 0.04 * t / 3.9); bot = zoomla(olib(NEW_h, t), 1.02 + 0.04 * t / 3.9)
        top = grade(top, kontrast=1.05, sat=0.7, issiq=-0.02); bot = grade(bot, kontrast=1.08, sat=1.15, issiq=0.03)
        dx = int(-W * (1 - a)); dx2 = int(W * (1 - b))
        if dx > -W: img[:H // 2, max(0, dx):W + min(0, dx)] = top[:, max(0, -dx):W - max(0, dx)]
        if dx2 < W: img[H // 2:, max(0, dx2):] = bot[:, :W - max(0, dx2)]
        # o'rtadagi chiziq chiziladi
        p = e_io(lin(t, 0.55, 0.95)); cv2.line(img, (0, H // 2), (int(W * p), H // 2), (255, 255, 255), 8)
        ust(img, YO, 60 + YO.shape[1] / 2, H // 2 - 70, alpha=e_out(lin(t, 0.8, 1.1)))
        ust(img, YK, 60 + YK.shape[1] / 2, H // 2 + 70, alpha=e_out(lin(t, 1.0, 1.3)))
        # o'tish: yuqori panel butun ekranga kengayadi
        g = e_io(lin(t, 3.4, 3.9))
        if g > 0:
            full = grade(olib(OLD_f, 0), kontrast=1.05, sat=0.7, issiq=-0.02)
            hh = int(H // 2 + (H - H // 2) * g); y0 = int((H // 2 - hh // 2) * (1 - g)) if False else 0
            img[:hh] = full[(H - hh) // 2:(H - hh) // 2 + hh] if hh < H else full
    else:
        tb = t - 3.9
        o = grade(olib(OLD_f, tb), kontrast=1.05, sat=0.7, issiq=-0.02); n_ = grade(olib(NEW_f, tb), kontrast=1.08, sat=1.15, issiq=0.03)
        # slayder: o'ngdan chapga, biroz qaytadi, o'rtada to'xtaydi
        p = e_io(lin(tb, 0.3, 2.0)); q = e_io(lin(tb, 2.2, 2.9))
        x = W * (1.0 - 0.85 * p + 0.35 * q)
        img = o.copy(); xi = int(clamp(x, 0, W)); img[:, xi:] = n_[:, xi:]
        img = tutqich(img, x)
        if x > 200: ust(img, YO, 60 + YO.shape[1] / 2, 260)
        if x < W - 200: ust(img, YK, W - 60 - YK.shape[1] / 2, 260)
        a = e_out(lin(tb, 3.0, 3.5))
        img = (img.astype(np.float32) * (1 - a * GB)).astype(np.uint8)
        ust(img, Q1, W / 2, H * 0.74 + 20 * (1 - a), alpha=a); ust(img, Q2, W / 2, H * 0.74 + 120 + 20 * (1 - a), alpha=e_out(lin(tb, 3.2, 3.7)))
    img = vignette(img, 0.3)
    img = grain(img, 4, i)
    if t > DUR - 0.3: img = (img * (1 - lin(t, DUR - 0.3, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
ovoz(yol('out/14_a.wav'), DUR, musiqa=('mus_34.mp3', 20.0, -5, 0.2, 0.6),
     sfx=[('sfx_3115.mp3', 0.0, -10), ('sfx_1490.mp3', 3.45, -10), (yol('aud/whoosh_s.wav'), 4.2, -12), (yol('aud/tick.wav'), 6.9, -10)])
birlashtir(yol('out/14_v.mp4'), yol('out/14_a.wav'), yol('out/14-split-screen-oldin-keyin.mp4'))
print('OK', N)
