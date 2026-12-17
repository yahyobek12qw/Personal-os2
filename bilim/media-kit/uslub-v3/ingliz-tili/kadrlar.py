# INGLIZ TILI — «Kino-subtitr»: real kinematik kadr (kafe, odamlar) + film subtitri uslubidagi tuzatish,
# katta tipografiya (Inter Display), IPA, o'zbekcha tarjima, yalpiz ✓ / qizil ✗ — vektor belgilar. Multfilm yo'q.
import sys; sys.path.insert(0, '/home/claude/uslub')
from ui import *
import kit
kit.FONTS['dejavu'] = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
D = '/home/claude/uslub/i/'
MINT = (61, 220, 151); RED = (255, 77, 77); WHT = (255, 255, 255); GRY = (190, 196, 204); YEL = (255, 200, 61)

def kadr(src, zoom=1.0, fx=0.5, fy=0.45, blur=0):
    im = Image.open(src).convert('RGB'); w, h = im.size
    cw = min(w, h * 9 / 16) / zoom; ch = cw * 16 / 9
    x = max(0, min(w - cw, fx * w - cw / 2)); y = max(0, min(h - ch, fy * h - ch / 2))
    im = im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.LANCZOS)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    a = grade(np.array(im), kontrast=1.08, sat=0.95, teal=0.10, issiq=0.04)
    return don(vignette(a, 0.5), 5)

def tag(img, text, x=72, y=300, col=MINT):
    t = T(text, 'mono_b', 26, col, track=2); h, w = t.shape[:2]
    put(img, rrect((w + 36, h + 18), (h + 18) // 2, (12, 14, 18, 200), outline=col + (160,), width=2), x, y, 'l')
    put(img, t, x + 18, y, 'l'); return img

def belgi(img, x, y, ok=True, r=30):
    p = pil(img); d = ImageDraw.Draw(p); col = MINT if ok else RED
    d.ellipse((x - r, y - r, x + r, y + r), fill=col + (255,))
    if ok: d.line((x - r * 0.45, y + 2, x - r * 0.1, y + r * 0.38, x + r * 0.5, y - r * 0.35), fill=(10, 30, 20, 255), width=max(4, r // 5), joint='curve')
    else:
        k = r * 0.4; d.line((x - k, y - k, x + k, y + k), fill=(60, 0, 0, 255), width=max(4, r // 5)); d.line((x - k, y + k, x + k, y - k), fill=(60, 0, 0, 255), width=max(4, r // 5))
    return arr(p)

def subtitr(img, so_zlar, y, size=78, chiz=None):
    """film subtitri: qora shaffof quti, so'zlar; chiz — chizib tashlanadigan so'z indeksi"""
    ts = [T(s, 'inter_b', size, WHT) for s in so_zlar]; gap = 18
    w = sum(t.shape[1] for t in ts) + gap * (len(ts) - 1); h = max(t.shape[0] for t in ts)
    put(img, rrect((w + 56, h + 26), 12, (0, 0, 0, 165)), 540, y)
    x = 540 - w / 2; xs = []
    for t in ts: put(img, t, x, y, 'l'); xs.append((x, x + t.shape[1])); x += t.shape[1] + gap
    if chiz is not None:
        a, b = xs[chiz]; p = pil(img); ImageDraw.Draw(p).line((a + 6, y + 4, b - 6, y - 4), fill=RED + (255,), width=9); img = arr(p)
        return img, (a + b) / 2
    return img, None

# ---------- A: xato ----------
img = kadr(D + 'u10.jpg', 1.0, 0.52, 0.47)
img = qorayt(img, 250, 560, 0.55); img = qorayt(img, 1180, 1480, 0.35)
img = tag(img, 'XATO IBORA  №12')
put(img, T('Ko‘pchilik shunday deydi:', 'inter_b', 66, WHT), 72, 420, 'l')
put(img, T('Siz ham shundaymi?', 'inter', 50, GRY), 72, 500, 'l')
img, xm = subtitr(img, ['—', 'I', 'am', 'agree.'], 1300, 84, chiz=2)
put(img, rrect((150, 52), 26, RED + (255,)), xm, 1205); put(img, T('XATO', 'inter_b', 32, (255, 255, 255)), xm, 1205)
Image.fromarray(img).save(D + 'A.png')

# ---------- B: to'g'risi ----------
img = kadr(D + 'u10.jpg', 1.45, 0.55, 0.44)
img = qorayt(img, 250, 520, 0.55); img = qorayt(img, 820, 1440, 0.62)
img = tag(img, 'TO‘G‘RISI')
put(img, T('agree — fe‘l.', 'inter_b', 62, WHT), 72, 420, 'l')
put(img, T('Oldidan am / is / are kerak emas.', 'inter', 46, GRY), 72, 495, 'l')
big = T('I agree.', 'interd_b', 170, WHT); put(img, big, 540, 1010)
p = pil(img); ImageDraw.Draw(p).rounded_rectangle((540 - big.shape[1] / 2 + 10, 1100, 540 + big.shape[1] / 2 - 10, 1114), 7, fill=MINT + (255,)); img = arr(p)
put(img, T('/aɪ əˈɡriː/', 'dejavu', 50, GRY), 540, 1185)
put(img, T('Qo‘shilaman.', 'inter_b', 60, MINT), 540, 1275)
img = belgi(img, 540, 880, True, 40)
Image.fromarray(img).save(D + 'B.png')

# ---------- C: yodlang ----------
img = kadr(D + 'u4.jpg', 1.0, 0.5, 0.55, blur=16)
img = np.clip(img.astype(np.float32) * 0.55, 0, 255).astype(np.uint8)
img = tag(img, 'SAQLAB QO‘YING', col=YEL)
put(img, T('Bir fikr —', 'inter_b', 70, WHT), 72, 430, 'l'); put(img, T('uch daraja.', 'inter_b', 70, YEL), 72, 515, 'l')
rows = [('I agree.', 'Qo‘shilaman.', 'A2'), ('I completely agree.', 'To‘liq qo‘shilaman.', 'B1'), ('I couldn’t agree more.', 'Juda ham to‘g‘ri aytdingiz.', 'B2')]
for i, (en, uz, lv) in enumerate(rows):
    y = 700 + i * 190
    put(img, rrect((936, 160), 26, (255, 255, 255, 26), outline=(255, 255, 255, 60), width=2), 540, y)
    img = belgi(img, 140, y, True, 26)
    put(img, T(en, 'inter_b', 54, WHT), 190, y - 26, 'l'); put(img, T(uz, 'inter', 40, GRY), 190, y + 34, 'l')
    put(img, rrect((84, 44), 22, (255, 200, 61, 255)), 930, y - 30); put(img, T(lv, 'mono_b', 26, (20, 20, 20)), 930, y - 30)
y = 700 + 3 * 190
put(img, rrect((936, 120), 26, (255, 77, 77, 30), outline=RED + (120,), width=2), 540, y)
img = belgi(img, 140, y, False, 26)
t = T('I am agree.', 'inter_b', 54, (255, 160, 160)); put(img, t, 190, y, 'l')
p = pil(img); ImageDraw.Draw(p).line((190 + 8, y + 4, 190 + t.shape[1] - 8, y - 2), fill=RED + (255,), width=7); img = arr(p)
Image.fromarray(img).save(D + 'C.png')
varaq3([D + 'A.png', D + 'B.png', D + 'C.png'], D + 'varaq.jpg', sarlavha='INGLIZ TILI — «Kino-subtitr»: real kadr + toza tipografiya')
print('ok')
