# QURILISH GLOBAL (EN) — «X-Ray Section»: real uy surati → pastki qismi «rentgen» bo'lib, yer ostidagi texnik kesim
# (navy + cyan chiziq, mono yorliqlar, kod raqamlari) ochiladi. To'q sariq — faqat muammo/urg'u uchun.
import sys; sys.path.insert(0, '/home/claude/uslub')
from ui import *
D = '/home/claude/uslub/qg/'
NAVY = (9, 26, 44); CY = (127, 211, 255); OR = (255, 122, 26); WH = (240, 246, 252); DIM = (90, 140, 180)

def foto(src, zoom=1.0, fx=0.5, fy=0.5):
    im = Image.open(src).convert('RGB'); w, h = im.size
    cw = min(w, h * 9 / 16) / zoom; ch = cw * 16 / 9
    x = max(0, min(w - cw, fx * w - cw / 2)); y = max(0, min(h - ch, fy * h - ch / 2))
    a = np.array(im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.LANCZOS))
    return vignette(grade(a, kontrast=1.06, sat=0.9, teal=0.06), 0.4)

def tag(img, text, x=72, y=300):
    t = T(text, 'mono_b', 28, NAVY, track=3); h, w = t.shape[:2]
    put(img, rrect((w + 32, h + 14), 6, OR + (255,)), x, y, 'l'); put(img, t, x + 16, y, 'l'); return img

def bosh(img, a, b, y=420, s=104):
    put(img, T(a, 'archivo', s, WH), 70, y, 'l'); put(img, T(b, 'archivo', s, OR), 70, y + s * 1.05, 'l'); return img

def setka(p, box, step=40, col=(127, 211, 255, 22)):
    d = ImageDraw.Draw(p); x0, y0, x1, y1 = box
    for x in range(int(x0), int(x1), step): d.line((x, y0, x, y1), fill=col, width=1)
    for y in range(int(y0), int(y1), step): d.line((x0, y, x1, y), fill=col, width=1)

def lab(p, text, x, y, col=WH, size=26, f='mono_b', anchor='l'):
    t = Image.fromarray(T(text, f, size, col)); xx = x if anchor == 'l' else x - t.width // 2
    p.alpha_composite(t, (int(xx), int(y - t.height // 2)))

def shtrix(p, poly, col=(127, 211, 255, 40), step=22):
    m = Image.new('L', p.size, 0); ImageDraw.Draw(m).polygon(poly, fill=255)
    h = Image.new('RGBA', p.size, (0, 0, 0, 0)); d = ImageDraw.Draw(h)
    for k in range(-p.size[1], p.size[0], step): d.line((k, p.size[1], k + p.size[1], 0), fill=col, width=2)
    p.alpha_composite(Image.composite(h, Image.new('RGBA', p.size, (0, 0, 0, 0)), m))

def kesim(p, top, grade_y, mode, chuq=260, yorliq=True):
    """devor + poydevor + grunt kesimi. top — panel yuqorisi, grade_y — yer sathi (devor yonida)"""
    d = ImageDraw.Draw(p)
    WX0, WX1 = 150, 250                      # devor
    FY = grade_y + chuq                      # tovon (footing) tepasi
    # grunt (sathi): B — tekis, C — uydan uzoqlashib pasayadi
    g_end = grade_y + (70 if mode == 'C' else 0)
    soil = [(WX1, grade_y), (1080, g_end), (1080, 1920), (WX1, 1920)]
    shtrix(p, soil, (127, 211, 255, 34))
    d.line((WX1, grade_y, 1080, g_end), fill=CY + (255,), width=5)
    # devor va poydevor
    d.rectangle((WX0, top - 40, WX1, FY), outline=WH + (255,), width=5, fill=(14, 40, 66, 255))
    d.rectangle((WX0 - 50, FY, WX1 + 60, FY + 70), outline=WH + (255,), width=5, fill=(18, 52, 84, 255))
    lab(p, 'FOOTING', WX1 + 80, FY + 35, DIM, 24)
    if yorliq: lab(p, 'FOUNDATION WALL', WX1 + 22, FY - 40, DIM, 22)
    # tarnov (downspout)
    d.line((WX1 + 22, top - 40, WX1 + 22, grade_y - 70), fill=WH + (255,), width=14)
    return d, WX1, FY

def oqim(p, pts, col=CY, w=6):
    chiziq(p, pts, col + (255,), w, dash=(22, 14)); strelka_uch(p, pts[-2], pts[-1], col + (255,), w, 26)

# ---------- A: hook (real) ----------
img = foto('/home/claude/v13/v/f_5940870.jpg')
img = qorayt(img, 240, 650, 0.6, NAVY)
img = tag(img, 'HOME CHECK · 01'); img = bosh(img, 'WHERE DOES', 'THIS WATER GO?', 420, 96)
p = pil(img); d = ImageDraw.Draw(p)
d.ellipse((90, 1020, 710, 1150), outline=OR + (255,), width=7)
bx = Image.fromarray(rrect((560, 70), 10, (9, 26, 44, 220))); p.alpha_composite(bx, (100, 1175))
lab(p, 'BARREL FULL → OVERFLOW', 120, 1210, OR, 34)
img = arr(p); Image.fromarray(img).save(D + 'A.png')

# ---------- B: rentgen (yarim real / yarim kesim) ----------
img = foto('/home/claude/v13/v/f_5940870.jpg', 1.0)
SPL = 940
p = pil(img); d = ImageDraw.Draw(p)
d.rectangle((0, SPL, 1080, 1920), fill=NAVY + (246,)); setka(p, (0, SPL, 1080, 1920))
GYB = SPL + 200
dd, WX1, FY = kesim(p, SPL + 30, GYB, 'B', chuq=210, yorliq=False)
d = ImageDraw.Draw(p)
d.rectangle((WX1 + 90, GYB - 140, WX1 + 330, GYB), outline=WH + (255,), width=5)       # bochka
d.line((WX1 + 90, GYB - 112, WX1 + 330, GYB - 112), fill=CY + (180,), width=3)
lab(p, 'BARREL', WX1 + 210, GYB - 60, DIM, 24, anchor='c')
oqim(p, [(WX1 + 100, GYB - 142), (WX1 + 55, GYB - 80), (WX1 + 30, GYB + 60), (WX1 + 22, FY - 12)])
oqim(p, [(WX1 + 330, GYB - 136), (WX1 + 410, GYB - 40), (WX1 + 400, GYB + 110), (WX1 + 130, FY + 18)])
d = ImageDraw.Draw(p); d.ellipse((WX1 - 150, FY - 60, WX1 + 210, FY + 110), outline=OR + (255,), width=6)
lab(p, 'WET SOIL AT THE FOOTING', WX1 + 250, FY - 10, OR, 30)
lab(p, '→ pressure · leaks · settling', WX1 + 250, FY + 34, WH, 26, 'mono')
# skaner chizig'i
g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(g).rectangle((0, SPL - 3, 1080, SPL + 3), fill=CY + (255,))
img = glow(arr(p), np.array(g), 14, 1.4)
img = qorayt(img, 240, 600, 0.6, NAVY)
img = tag(img, 'X-RAY · BELOW GRADE'); img = bosh(img, 'WHAT YOU', 'DON’T SEE', 420, 104)
put(img, T('SECTION A–A', 'mono_b', 26, CY, track=3), 900, SPL + 40)
Image.fromarray(img).save(D + 'B.png')

# ---------- C: yechim (to'liq kesim + kichik foto) ----------
img = np.zeros((H, W, 3), np.uint8); img[:] = NAVY
p = pil(img); setka(p, (0, 0, W, H))
GY = 930
dd, WX1, FY = kesim(p, 660, GY, 'C', chuq=230, yorliq=False)
d = ImageDraw.Draw(p)
d.line((WX1 + 22, GY - 70, WX1 + 22, GY - 30, WX1 + 80, GY - 10, WX1 + 560, GY + 28), fill=WH + (255,), width=14, joint='curve')   # uzaytirgich
oqim(p, [(WX1 + 560, GY + 36), (WX1 + 680, GY + 52), (WX1 + 800, GY + 62)], CY, 6)
# o'lcham chiziqlari
y5 = GY - 120; d.line((WX1 + 22, y5, WX1 + 560, y5), fill=OR + (255,), width=4)
for x in (WX1 + 22, WX1 + 560): d.line((x, y5 - 18, x, y5 + 18), fill=OR + (255,), width=4)
lab(p, '≥ 5 ft  (1.5 m)', WX1 + 290, y5 - 42, OR, 40, anchor='c')
lab(p, 'IRC R801.3 · expansive / collapsible soils', WX1 + 290, y5 + 40, DIM, 20, 'mono', anchor='c')
ys = GY + 150; d.line((WX1 + 40, ys, WX1 + 760, ys + 60), fill=CY + (220,), width=3)
lab(p, 'GRADE DROPS ≥ 6 in IN FIRST 10 ft', WX1 + 150, GY + 330, WH, 30)
lab(p, '(15 cm / 3 m) · IRC R401.3', WX1 + 150, GY + 372, CY, 24, 'mono')
img = arr(p)
ins = Image.open('/home/claude/v13/ph/o29052545.jpg').convert('RGB'); ins = ins.crop((0, 1500, 2400, 3300)).resize((300, 225), Image.LANCZOS)
inset = np.dstack([np.array(ins), np.full((225, 300), 255, np.uint8)]); fr = rrect((312, 237), 8, WH + (255,)); fr[6:231, 6:306] = inset
put(img, soya(fr, 14, (0, 8), 0.6), 885, 640)
put(img, T('REAL: lawn slopes away', 'mono_b', 22, CY), 885, 778)
img = tag(img, 'THE FIX · 2 NUMBERS'); img = bosh(img, 'MOVE IT.', 'SLOPE IT.', 420, 110)
put(img, T('CODES VARY — CHECK YOUR LOCAL CODE', 'mono_b', 24, CY, track=2), 72, 1440, 'l')
Image.fromarray(img).save(D + 'C.png')
varaq3([D + 'A.png', D + 'B.png', D + 'C.png'], D + 'varaq.jpg', sarlavha='QURILISH GLOBAL — «X-Ray Section»: real uy + yer osti kesimi')
print('ok')
