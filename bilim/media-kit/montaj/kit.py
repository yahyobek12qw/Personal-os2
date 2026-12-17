# Namuna videolar uchun umumiy asboblar: footage, effektlar, matn, yozish, ovoz.
import numpy as np, cv2, subprocess, os, math, json

# Papkalar: BASE — shu fayl turgan joy (yoki MONTAJ_ISH muhit o'zgaruvchisi — footage/aud/out shu yerda)
KIT = os.path.dirname(os.path.abspath(__file__))
BASE = os.environ.get('MONTAJ_ISH', KIT)
def yol(*q): return os.path.join(BASE, *q)
for _d in ('f', 'aud', 'out', 'rasm'): os.makedirs(yol(_d), exist_ok=True)
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
F = os.path.join(KIT, 'shriftlar') + '/'
FONTS = {
    'anton': F + 'Anton-Regular.ttf',
    'bebas': F + 'BebasNeue-Regular.ttf', 'oswald': F + 'Oswald[wght].ttf',
    'playfair': F + 'PlayfairDisplay[wght].ttf', 'playfair_i': F + 'PlayfairDisplay-Italic[wght].ttf',
    'syne': F + 'Syne[wght].ttf', 'iserif': F + 'InstrumentSerif-Regular.ttf', 'iserif_i': F + 'InstrumentSerif-Italic.ttf',
    'dmserif': F + 'DMSerifDisplay-Regular.ttf', 'caveat': F + 'Caveat[wght].ttf', 'bowlby': F + 'BowlbyOne-Regular.ttf',
    'cormorant': F + 'CormorantGaramond[wght].ttf', 'grotesk': F + 'SpaceGrotesk[wght].ttf', 'unbounded': F + 'Unbounded[wght].ttf',
    'rubikmono': F + 'RubikMonoOne-Regular.ttf', 'mono': F + 'IBMPlexMono-Regular.ttf', 'mono_b': F + 'IBMPlexMono-Bold.ttf',
    'archivo': F + 'ArchivoBlack-Regular.ttf',
    'inter_b': F + 'Inter-Bold.otf', 'inter_x': F + 'Inter-ExtraBold.otf',
    'inter': F + 'Inter-Medium.otf', 'interd_b': F + 'InterDisplay-Bold.otf',
    }
_fk = {}
def font(nom, size, wght=None):
    k = (nom, size, wght)
    if k not in _fk:
        f = ImageFont.truetype(FONTS[nom], size)
        if wght is not None:
            try: f.set_variation_by_axes([wght])
            except Exception: pass
        _fk[k] = f
    return _fk[k]

# ---------------- easing ----------------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def lin(t, t0, t1): return clamp((t - t0) / max(1e-6, t1 - t0))
def e_out(x, p=3): return 1 - (1 - clamp(x)) ** p
def e_in(x, p=3): return clamp(x) ** p
def e_io(x):
    x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def e_back(x, s=1.7):
    x = clamp(x) - 1; return x * x * ((s + 1) * x + s) + 1
def e_expo(x): x = clamp(x); return 1 if x >= 1 else 1 - 2 ** (-10 * x)
def mix(a, b, x): return a + (b - a) * x

# ---------------- footage ----------------
def klip(path, t0, dur, fx=0.5, fy=0.5, sw=W, sh=H, zoom=1.0, fps=FPS, hflip=False):
    """Segmentni o'qiydi: cover-scale (sw*zoom x sh*zoom), (fx,fy) markaz bo'yicha kesadi → (N,sh,sw,3) uint8."""
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', path], capture_output=True, text=True)
    s = json.loads(p.stdout)['streams'][0]; iw, ih = s['width'], s['height']
    k = max(sw * zoom / iw, sh * zoom / ih)
    nw, nh = int(round(iw * k / 2) * 2), int(round(ih * k / 2) * 2)
    x = int(clamp(fx * nw - sw / 2, 0, nw - sw)); y = int(clamp(fy * nh - sh / 2, 0, nh - sh))
    vf = f'fps={fps},scale={nw}:{nh}:flags=lanczos,crop={sw}:{sh}:{x}:{y}' + (',hflip' if hflip else '')
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(dur), '-i', path, '-vf', vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    b = subprocess.run(cmd, capture_output=True).stdout
    n = len(b) // (sw * sh * 3)
    return np.frombuffer(b[:n * sw * sh * 3], np.uint8).reshape(n, sh, sw, 3)

def kadr(path, t, sw=None, sh=None):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(t), '-i', path, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-']
    im = Image.open(__import__('io').BytesIO(subprocess.run(cmd, capture_output=True).stdout)).convert('RGB')
    if sw: im = cover(im, sw, sh)
    return np.array(im)

def cover(im, sw, sh, fx=0.5, fy=0.5):
    k = max(sw / im.width, sh / im.height); im = im.resize((int(im.width * k + .5), int(im.height * k + .5)), Image.LANCZOS)
    x = int(clamp(fx * im.width - sw / 2, 0, im.width - sw)); y = int(clamp(fy * im.height - sh / 2, 0, im.height - sh))
    return im.crop((x, y, x + sw, y + sh))

def olib(fr, t, fps=FPS):
    """t soniyadagi kadr (chegarada qisiladi)."""
    i = int(clamp(round(t * fps), 0, len(fr) - 1)); return fr[i]

def olib_blend(fr, t, fps=FPS):
    """Kasr vaqt uchun ikki kadr aralashmasi (sekinlashtirishda yumshoqlik)."""
    x = clamp(t * fps, 0, len(fr) - 1); i = int(x); j = min(i + 1, len(fr) - 1); a = x - i
    if a < 1e-3 or i == j: return fr[i]
    return cv2.addWeighted(fr[i], 1 - a, fr[j], a, 0)

class Oqim:
    """Optik oqim bilan oraliq kadr (speed ramp sekin qismi uchun)."""
    def __init__(self, fr, s=0.5):
        self.fr, self.s, self.cache = fr, s, {}
        self.dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    def _flow(self, i):
        if i not in self.cache:
            a = cv2.cvtColor(cv2.resize(self.fr[i], None, fx=self.s, fy=self.s), cv2.COLOR_RGB2GRAY)
            b = cv2.cvtColor(cv2.resize(self.fr[i + 1], None, fx=self.s, fy=self.s), cv2.COLOR_RGB2GRAY)
            f = self.dis.calc(a, b, None)
            self.cache[i] = cv2.resize(f, (self.fr.shape[2], self.fr.shape[1])) / self.s
        return self.cache[i]
    def __call__(self, t, fps=FPS):
        x = clamp(t * fps, 0, len(self.fr) - 1.001); i = int(x); a = x - i
        if a < 0.02: return self.fr[i]
        f = self._flow(i); h, w = f.shape[:2]
        gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
        A = cv2.remap(self.fr[i], gx - f[..., 0] * a, gy - f[..., 1] * a, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        B = cv2.remap(self.fr[i + 1], gx + f[..., 0] * (1 - a), gy + f[..., 1] * (1 - a), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return cv2.addWeighted(A, 1 - a, B, a, 0)

# ---------------- geometriya va effektlar ----------------
def zoomla(img, s, cx=None, cy=None, dx=0, dy=0, rot=0, border=cv2.BORDER_REFLECT):
    h, w = img.shape[:2]; cx = w / 2 if cx is None else cx; cy = h / 2 if cy is None else cy
    M = cv2.getRotationMatrix2D((cx, cy), rot, s); M[0, 2] += dx + (w / 2 - cx); M[1, 2] += dy + (h / 2 - cy)
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=border)

def harakat_blur(img, dx, dy, n=None):
    """Yo'nalishli harakat xiraligi (silliq, qadamsiz)."""
    if abs(dx) + abs(dy) < 1.5: return img
    L = int(math.hypot(dx, dy)) | 1
    if abs(dy) < 0.5: return cv2.blur(img, (L, 1), borderType=cv2.BORDER_REFLECT)
    if abs(dx) < 0.5: return cv2.blur(img, (1, L), borderType=cv2.BORDER_REFLECT)
    k = np.zeros((L, L), np.float32); c = L // 2
    cv2.line(k, (int(c - dx / 2 * (L - 1) / L * 1), int(c - dy / 2 * (L - 1) / L)), (int(c + dx / 2 * (L - 1) / L), int(c + dy / 2 * (L - 1) / L)), 1.0, 1)
    k /= k.sum(); return cv2.filter2D(img, -1, k, borderType=cv2.BORDER_REFLECT)

def zoom_blur(img, amt, cx=None, cy=None, n=None):
    """Radial (zoom) xiralik: takroriy ikkilantirish bilan silliq."""
    if amt < 0.002: return img
    x = img.astype(np.float32); h, w = img.shape[:2]
    cx = w / 2 if cx is None else cx; cy = h / 2 if cy is None else cy
    for j in range(6):
        f = 1 + amt / 2 ** (5 - j)
        M = cv2.getRotationMatrix2D((cx, cy), 0, f)
        x = (x + cv2.warpAffine(x, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)) * 0.5
    return np.clip(x, 0, 255).astype(np.uint8)

def rgb_split(img, dx, dy=0):
    if abs(dx) + abs(dy) < 0.5: return img
    o = img.copy(); h, w = img.shape[:2]
    for c, k in ((0, 1), (2, -1)):
        M = np.float32([[1, 0, dx * k], [0, 1, dy * k]]); o[..., c] = cv2.warpAffine(img[..., c], M, (w, h), borderMode=cv2.BORDER_REFLECT)
    return o

_rng = np.random.default_rng(7)
_grain = [(_rng.standard_normal((H // 2, W // 2)) * 1.0).astype(np.float32) for _ in range(8)]
def grain(img, k=10, i=0, rang=False):
    g = cv2.resize(_grain[i % 8], (img.shape[1], img.shape[0]), interpolation=cv2.INTER_LINEAR)
    o = img.astype(np.float32) + g[..., None] * k
    return np.clip(o, 0, 255).astype(np.uint8)

_vig = {}
def vignette(img, k=0.45, p=2.2):
    h, w = img.shape[:2]; key = (h, w, k, p)
    if key not in _vig:
        y, x = np.mgrid[0:h, 0:w].astype(np.float32); r = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2) / 1.414
        _vig[key] = (1 - k * r ** p)[..., None]
    return np.clip(img.astype(np.float32) * _vig[key], 0, 255).astype(np.uint8)

def grade(img, kontrast=1.0, sat=1.0, yorq=0.0, issiq=0.0, teal=0.0, gamma=1.0, lift=0.0):
    x = img.astype(np.float32) / 255.0
    if gamma != 1.0: x = np.power(np.clip(x, 0, 1), gamma)
    x = (x - 0.5) * kontrast + 0.5 + yorq
    if lift: x = x * (1 - lift) + lift
    g = x.mean(axis=2, keepdims=True)
    x = g + (x - g) * sat
    if issiq: x[..., 0] += issiq * 0.6; x[..., 2] -= issiq * 0.6
    if teal:  # soyalar → feruza, yorug'lar → apelsin
        l = g
        x[..., 0] += teal * (l[..., 0] - 0.5) * 0.5; x[..., 2] -= teal * (l[..., 0] - 0.5) * 0.5; x[..., 1] += teal * 0.02
    return np.clip(x * 255, 0, 255).astype(np.uint8)

def silkinish(t, amp=10, f=13, seed=1):
    return (amp * (math.sin(t * f * 2.1 + seed) * 0.6 + math.sin(t * f * 3.7 + seed * 2) * 0.4),
            amp * (math.cos(t * f * 1.7 + seed * 3) * 0.6 + math.sin(t * f * 2.9 + seed) * 0.4))

def ekran(a, b):  # screen blend, b float 0..1 yoki uint8
    A = a.astype(np.float32) / 255; B = b.astype(np.float32) / 255 if b.dtype == np.uint8 else b
    return np.clip((1 - (1 - A) * (1 - B)) * 255, 0, 255).astype(np.uint8)

def qosh(a, b, k=1.0):  # additive
    return np.clip(a.astype(np.float32) + b.astype(np.float32) * k, 0, 255).astype(np.uint8)

def aralash(a, b, x):
    if x <= 0: return a
    if x >= 1: return b
    return cv2.addWeighted(a, 1 - x, b, x, 0)

def light_leak(t, h=H, w=W, ranglar=((255, 140, 40), (255, 60, 30), (255, 210, 120)), kuch=1.0, seed=0):
    """Protsedural light leak: katta yumshoq rangli dog'lar, sekin suzadi. float32 0..1 qaytaradi."""
    s = 8; hh, ww = h // s, w // s
    y, x = np.mgrid[0:hh, 0:ww].astype(np.float32)
    o = np.zeros((hh, ww, 3), np.float32)
    for i, c in enumerate(ranglar):
        ph = seed * 3.1 + i * 2.3
        cx = ww * (0.5 + 0.55 * math.sin(t * 0.9 + ph)); cy = hh * (0.5 + 0.45 * math.cos(t * 0.7 + ph * 1.3))
        r = ww * (0.45 + 0.15 * math.sin(t * 1.3 + ph))
        d = np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r)))
        o += d[..., None] * (np.array(c, np.float32) / 255)
    o = cv2.resize(o, (w, h), interpolation=cv2.INTER_CUBIC)
    return np.clip(o * kuch, 0, 1)

# ---------------- matn ----------------
def matn_rgba(text, nom, size, fill=(255, 255, 255, 255), stroke=0, stroke_fill=(0, 0, 0, 255), tracking=0, wght=None, pad=None, shadow=None):
    """Matnni RGBA numpy qatlamiga chizadi (harf oralig'i bilan)."""
    f = font(nom, size, wght)
    pad = pad if pad is not None else int(size * 0.35) + stroke * 2 + (int(shadow[2] * 3) if shadow else 0)
    widths = [f.getlength(c) for c in text]
    tw = int(sum(widths) + tracking * max(0, len(text) - 1)); asc, desc = f.getmetrics()
    im = Image.new('RGBA', (tw + pad * 2, asc + desc + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im); x = pad
    if shadow:
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh); xx = pad
        for c, cw in zip(text, widths):
            sd.text((xx + shadow[0], pad + shadow[1]), c, font=f, fill=shadow[3] if len(shadow) > 3 else (0, 0, 0, 160)); xx += cw + tracking
        sh = sh.filter(ImageFilter.GaussianBlur(shadow[2])); im = Image.alpha_composite(im, sh); d = ImageDraw.Draw(im)
    for c, cw in zip(text, widths):
        d.text((x, pad), c, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill); x += cw + tracking
    return np.array(im)

def kes_bosh(rgba):
    a = rgba[..., 3]; ys, xs = np.where(a > 0)
    if not len(xs): return rgba
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def ust(dst, rgba, x, y, alpha=1.0, markaz=True):
    """RGBA qatlamni kadrga qo'yadi (x,y — markaz yoki chap-yuqori)."""
    if rgba is None or alpha <= 0: return dst
    h, w = rgba.shape[:2]
    if markaz: x, y = int(round(x - w / 2)), int(round(y - h / 2))
    x, y = int(x), int(y)
    H0, W0 = dst.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W0, x + w), min(H0, y + h)
    if x0 >= x1 or y0 >= y1: return dst
    s = rgba[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)
    a = s[..., 3:4] / 255.0 * alpha
    reg = dst[y0:y1, x0:x1].astype(np.float32)
    dst[y0:y1, x0:x1] = (reg * (1 - a) + s[..., :3] * a).astype(np.uint8)
    return dst

def transform(rgba, s=1.0, rot=0.0):
    if s == 1.0 and rot == 0.0: return rgba
    h, w = rgba.shape[:2]
    if s <= 0.01: return None
    c = (w / 2, h / 2); M = cv2.getRotationMatrix2D(c, rot, s)
    cos, sin = abs(M[0, 0]), abs(M[0, 1]); nw, nh = int(h * sin + w * cos) + 2, int(h * cos + w * sin) + 2
    M[0, 2] += nw / 2 - c[0]; M[1, 2] += nh / 2 - c[1]
    # premultiplied
    pm = rgba.astype(np.float32); pm[..., :3] *= pm[..., 3:4] / 255
    o = cv2.warpAffine(pm, M, (nw, nh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    a = np.maximum(o[..., 3:4], 1e-3); o[..., :3] = o[..., :3] * 255 / a
    o[..., :3] = np.where(o[..., 3:4] > 0.5, o[..., :3], 0)
    return np.clip(o, 0, 255).astype(np.uint8)

def niqob_matn(text, nom, size, tracking=0, wght=None):
    """Matn shaklidagi niqob (float 0..1, kesilgan)."""
    r = kes_bosh(matn_rgba(text, nom, size, tracking=tracking, wght=wght, pad=4))
    return r[..., 3].astype(np.float32) / 255

def rounded_mask(w, h, r):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255); return np.array(m)

# ---------------- yozish ----------------
class Yoz:
    def __init__(self, path, w=W, h=H, fps=FPS, crf=18):
        self.path = path
        self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-',
                                   '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
        self.n = 0
    def __call__(self, img):
        self.p.stdin.write(np.ascontiguousarray(img, dtype=np.uint8).tobytes()); self.n += 1
    def yop(self):
        self.p.stdin.close(); self.p.wait(); return self.n

AUD = yol('aud') + '/'
def ovoz(out_wav, dur, musiqa=None, sfx=(), ovozlar=(), lufs=-14):
    """musiqa=(fayl, boshlanish_s, dB, fade_in, fade_out); sfx=[(fayl, t, dB)]; ovozlar=[(fayl, t, dB)]"""
    inp, flt, lab = [], [], []
    k = 0
    if musiqa:
        f, ss, db = musiqa[:3]; fi = musiqa[3] if len(musiqa) > 3 else 0.3; fo = musiqa[4] if len(musiqa) > 4 else 1.0
        inp += ['-ss', str(ss), '-t', str(dur + 0.5), '-i', f if f.startswith('/') else AUD + f]
        flt.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,afade=t=in:d={fi},afade=t=out:st={max(0, dur - fo)}:d={fo}[m{k}]'); lab.append(f'[m{k}]'); k += 1
    for f, t, db in list(sfx) + list(ovozlar):
        inp += ['-i', f if f.startswith('/') else AUD + f]
        flt.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={int(t * 1000)}|{int(t * 1000)}[m{k}]'); lab.append(f'[m{k}]'); k += 1
    flt.append(f'{"".join(lab)}amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{dur},loudnorm=I={lufs}:TP=-1.5:LRA=11[out]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inp, '-filter_complex', ';'.join(flt), '-map', '[out]', '-ar', '48000', out_wav], check=True)

def birlashtir(video, wav, out):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)

def varaq(video, out, n=12, cols=6):
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', f'fps={n}/{d},scale=270:-2,tile={cols}x{(n + cols - 1) // cols}', '-frames:v', '1', out], check=True)

# ---------------- sintez SFX ----------------
SR = 48000
def _yoz_wav(path, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1) if x.ndim == 1 else x
    import wave
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
    return path

def sfx_riser(path, d=1.5):
    t = np.arange(int(SR * d)) / SR; n = np.random.default_rng(3).standard_normal(len(t))
    # filtrlangan shovqin + ko'tariluvchi ton
    f = 200 + 2800 * (t / d) ** 2; ph = 2 * np.pi * np.cumsum(f) / SR
    tone = 0.25 * np.sin(ph) + 0.12 * np.sin(ph * 1.5)
    from numpy.fft import rfft, irfft
    env = (t / d) ** 2.2
    nn = n.copy(); k = 6; nn = np.convolve(nn, np.ones(k) / k, 'same')
    return _yoz_wav(path, (tone + 0.5 * nn) * env * 0.8)

def sfx_boom(path, d=1.6):
    t = np.arange(int(SR * d)) / SR
    f = 55 * np.exp(-t * 2.5) + 32; ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 2.2) * 0.95
    n = np.random.default_rng(5).standard_normal(len(t)) * np.exp(-t * 30) * 0.4
    return _yoz_wav(path, np.tanh((x + n) * 1.6) * 0.9)

def sfx_glitch(path, d=0.35, seed=1):
    r = np.random.default_rng(seed); t = np.arange(int(SR * d)) / SR; x = np.zeros_like(t)
    i = 0
    while i < len(t):
        L = int(r.integers(300, 2500)); kind = r.integers(0, 3)
        seg = r.standard_normal(L) if kind == 0 else np.sign(np.sin(2 * np.pi * r.uniform(200, 2400) * np.arange(L) / SR)) * 0.6 if kind == 1 else np.zeros(L)
        x[i:i + L] = seg[:len(x[i:i + L])] * r.uniform(0.3, 0.9); i += L
    return _yoz_wav(path, x * 0.7)

def sfx_proyektor(path, d=10.0):
    t = np.arange(int(SR * d)) / SR; r = np.random.default_rng(9)
    clicks = np.zeros_like(t); step = SR // 24
    for i in range(0, len(t), step):
        L = 220; clicks[i:i + L] += r.standard_normal(min(L, len(t) - i)) * np.exp(-np.arange(min(L, len(t) - i)) / 40)
    hum = 0.05 * np.sin(2 * np.pi * 50 * t) + 0.03 * np.sin(2 * np.pi * 100 * t)
    hiss = np.convolve(r.standard_normal(len(t)), np.ones(3) / 3, 'same') * 0.03
    return _yoz_wav(path, clicks * 0.25 + hum + hiss)

def sfx_tear(path, d=0.6, seed=2):
    r = np.random.default_rng(seed); t = np.arange(int(SR * d)) / SR
    n = r.standard_normal(len(t)); crack = (r.random(len(t)) < 0.02) * r.standard_normal(len(t)) * 4
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6
    x = np.convolve(n + crack, [1, -0.9], 'same') * env * 0.35
    return _yoz_wav(path, x)

def sfx_whoosh(path, d=0.6, seed=4):
    r = np.random.default_rng(seed); t = np.arange(int(SR * d)) / SR
    n = r.standard_normal(len(t)); env = np.exp(-((t - d * 0.45) / (d * 0.22)) ** 2)
    k = 12; n = np.convolve(n, np.ones(k) / k, 'same')
    return _yoz_wav(path, n * env * 2.2)

def beat_fazasi(fayl, bpm, t_dan, uzun=12.0):
    """[t_dan, t_dan+uzun] oralig'ida eng kuchli zarba fazasini topib, zarbaga to'g'ri keladigan boshlanish vaqtini qaytaradi."""
    sr = 22050; hop = 220
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t_dan), '-t', str(uzun + 1), '-i', fayl if fayl.startswith('/') else AUD + fayl, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(b, np.float32); n = len(x) // hop
    fr = x[:n * hop].reshape(n, hop); e = np.log1p(100 * (fr ** 2).sum(1)); on = np.maximum(0, np.diff(e, prepend=e[0]))
    fps = sr / hop; per = 60 / bpm * fps; best, bp = -1, 0
    for ph in np.arange(0, per, 0.5):
        idx = (ph + per * np.arange(int(uzun * fps / per))).astype(int); idx = idx[idx < len(on)]
        s = on[idx].sum()
        if s > best: best, bp = s, ph
    return t_dan + bp / fps

def teg_rgba(matn):
    t = kes_bosh(matn_rgba(matn, 'inter_b', 30, fill=(255, 255, 255, 255), tracking=2, pad=4))
    h, w = t.shape[:2]; px, py = 22, 14
    im = Image.new('RGBA', (w + px * 2, h + py * 2), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, im.width - 1, im.height - 1), (h + py * 2) // 2, fill=(10, 10, 10, 150))
    a = np.array(im); return ust(a, t, px, py, markaz=False) if False else _ust_rgba(a, t, px, py)

def _ust_rgba(dst, src, x, y):
    h, w = src.shape[:2]; d = dst[y:y + h, x:x + w].astype(np.float32); s = src.astype(np.float32)
    a = s[..., 3:4] / 255; d[..., :3] = d[..., :3] * (1 - a) + s[..., :3] * a; d[..., 3:4] = np.maximum(d[..., 3:4], s[..., 3:4])
    dst[y:y + h, x:x + w] = d.astype(np.uint8); return dst

def teg(img, rgba, alpha=1.0):
    return ust(img, rgba, 56, 96, alpha=alpha, markaz=False)

def ulash(src, out, crf=25):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out], check=True)

def kadr_zoom(path, t, px, py, s, sw=W, sh=H):
    """Manba nuqtasi (px,py — 0..1) markazida, cover-scale*s bo'yicha o'tkir freeze-kadr (avval kesib, keyin kattalashtiradi)."""
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', path], capture_output=True, text=True)
    st = json.loads(p.stdout)['streams'][0]; iw, ih = st['width'], st['height']
    k = max(sw / iw, sh / ih) * s
    cw, ch = sw / k, sh / k
    x = clamp(px * iw - cw / 2, 0, iw - cw); y = clamp(py * ih - ch / 2, 0, ih - ch)
    vf = f'crop={int(cw)}:{int(ch)}:{int(x)}:{int(y)},scale={sw}:{sh}:flags=lanczos'
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', path, '-frames:v', '1', '-vf', vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(b[:sw * sh * 3], np.uint8).reshape(sh, sw, 3).copy()

def kadr_zoom2(path, t0, idx, px, py, s, sw=W, sh=H, fps=FPS):
    """klip() bilan bir xil vaqt hisobida (t0 dan idx-kadr) o'tkir zoom kadr."""
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', path], capture_output=True, text=True)
    st = json.loads(p.stdout)['streams'][0]; iw, ih = st['width'], st['height']
    k = max(sw / iw, sh / ih) * s; cw, ch = sw / k, sh / k
    x = clamp(px * iw - cw / 2, 0, iw - cw); y = clamp(py * ih - ch / 2, 0, ih - ch)
    vf = f'fps={fps},crop={int(cw)}:{int(ch)}:{int(x)}:{int(y)},scale={sw}:{sh}:flags=lanczos'
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-i', path, '-vf', vf, '-frames:v', str(idx + 1), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    n = len(b) // (sw * sh * 3)
    return np.frombuffer(b[(n - 1) * sw * sh * 3:n * sw * sh * 3], np.uint8).reshape(sh, sw, 3).copy()

def zoom_nokta(img, s, cx, cy, x):
    """(cx,cy) nuqta atrofida s marta kattalashtiradi va nuqtani x ulushda ekran markaziga suradi (crash zoom uchun)."""
    h, w = img.shape[:2]
    M = cv2.getRotationMatrix2D((cx, cy), 0, s); M[0, 2] += x * (w / 2 - cx); M[1, 2] += x * (h / 2 - cy)
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

_rs = {}
def segment(img, model='u2net_human_seg', w=540):
    """rembg niqobi (float 0..1, kadr o'lchamida)."""
    from rembg import new_session, remove
    if model not in _rs: _rs[model] = new_session(model)
    h0, w0 = img.shape[:2]; k = w / w0
    sm = cv2.resize(img, (w, int(h0 * k)), interpolation=cv2.INTER_AREA)
    m = remove(Image.fromarray(sm), session=_rs[model], only_mask=True, post_process_mask=False)
    m = np.array(m).astype(np.float32) / 255
    return cv2.resize(m, (w0, h0), interpolation=cv2.INTER_LINEAR)

def tuldir(img, mask, iters=7):
    """Niqob ostini push-pull bilan to'ldiradi (silliq 'inpaint')."""
    x = img.astype(np.float32); m = (1 - np.clip(mask, 0, 1))[..., None]
    pyr = []; a, wgt = x * m, m.copy()
    for _ in range(iters):
        pyr.append((a, wgt)); a = cv2.pyrDown(a); wgt = cv2.pyrDown(wgt)
        if wgt.ndim == 2: wgt = wgt[..., None]
    fill = a / np.maximum(wgt, 1e-4)
    for a0, w0 in reversed(pyr):
        up = cv2.resize(fill, (a0.shape[1], a0.shape[0]), interpolation=cv2.INTER_LINEAR)
        own = a0 / np.maximum(w0, 1e-4); ww = np.clip(w0 * 4, 0, 1)
        fill = own * ww + up * (1 - ww)
    return np.clip(fill, 0, 255).astype(np.uint8)

def sfx_drone(path, d=8.0, f0=55):
    t = np.arange(int(SR * d)) / SR; x = np.zeros_like(t)
    for k, det in enumerate([0, 0.3, -0.25, 0.5]):
        f = f0 * (1 + det / 100)
        x += 0.18 * np.sin(2 * np.pi * f * t) + 0.08 * np.sin(2 * np.pi * f * 2 * t + k) + 0.04 * np.sin(2 * np.pi * f * 3.01 * t + k)
    x *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t)); env = np.clip(t / 1.5, 0, 1) * np.clip((d - t) / 1.0, 0, 1)
    return _yoz_wav(path, x * env * 0.8)

def klip_native(path, t0, dur, x0, y0, cw, ch, fps=FPS):
    cw, ch, x0, y0 = int(cw) // 2 * 2, int(ch) // 2 * 2, int(x0) // 2 * 2, int(y0) // 2 * 2
    vf = f'fps={fps},crop={int(cw)}:{int(ch)}:{int(x0)}:{int(y0)}'
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(dur), '-i', path, '-vf', vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    n = len(b) // (int(cw) * int(ch) * 3)
    return np.frombuffer(b[:n * int(cw) * int(ch) * 3], np.uint8).reshape(n, int(ch), int(cw), 3)

def ekranga(src, k, sx, sy, dx, dy, w=W, h=H):
    """src nuqta (sx,sy) → ekran (dx,dy), k masshtab."""
    M = np.float32([[k, 0, dx - k * sx], [0, k, dy - k * sy]])
    return cv2.warpAffine(src, M, (w, h), flags=cv2.INTER_CUBIC if k > 1 else cv2.INTER_AREA if k < 0.8 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

def sfx_bell(path, f0=164.0, d=5.0):
    t = np.arange(int(SR * d)) / SR; x = np.zeros_like(t)
    for r, a, dec in [(0.5, 0.5, 0.5), (1.0, 1.0, 0.9), (1.19, 0.6, 1.1), (1.5, 0.45, 1.4), (2.0, 0.5, 1.6), (2.51, 0.3, 2.2), (3.0, 0.25, 2.8), (4.07, 0.15, 3.5)]:
        x += a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * dec)
    x *= np.minimum(1, t / 0.004)
    return _yoz_wav(path, x * 0.25)

def sfx_tick(path, d=0.12, f=3200, seed=0):
    t = np.arange(int(SR * d)) / SR; r = np.random.default_rng(seed)
    x = (np.sin(2 * np.pi * f * t) * 0.6 + r.standard_normal(len(t)) * 0.4) * np.exp(-t * 90)
    return _yoz_wav(path, x * 0.6)
ust_rgba = _ust_rgba

def sfx_thunder(path, d=4.0, seed=7):
    r = np.random.default_rng(seed); t = np.arange(int(SR * d)) / SR
    n = r.standard_normal(len(t)); brown = np.cumsum(n); brown -= np.convolve(brown, np.ones(2001) / 2001, 'same'); brown /= np.abs(brown).max() + 1e-9
    env = (1 - np.exp(-t * 30)) * np.exp(-t * 0.9) * (1 + 0.5 * np.sin(2 * np.pi * 1.3 * t) * np.exp(-t))
    crack = r.standard_normal(len(t)) * np.exp(-t * 18) * 0.6
    x = brown * env * 1.4 + np.convolve(crack, [1, -0.7], 'same')
    return _yoz_wav(path, np.tanh(x * 1.2) * 0.9)
