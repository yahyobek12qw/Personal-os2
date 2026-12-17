# 02 · Crash zoom + freeze-frame qahramon tanishtiruvi (Guy Ritchie / Edgar Wright uslubi) — Kino.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

B = 60 / 96
src = yol('f') + '/'
# (fayl, live_boshi, crash_vaqti(manba), px, py, zoom, fx_crop, ism, tavsif, rang, fps)
SEG = [
    ('199623.mp4', 2.75, 4.0, 0.575, 0.37, 2.4, 0.565, 'AZIZ', '34 yosh · me’mor · hech qachon kechikmaydi', (255, 212, 0), 25),
    ('130410.mp4', 1.75, 3.0, 0.758, 0.79, 2.6, 0.66, 'SKUTERCHI', 'chorraha qiroli · tormozni tanimaydi', (255, 70, 60), 60),
    ('136740.mp4', 2.75, 4.0, 0.508, 0.625, 2.6, 0.5, 'VAQT', 'bugun u Azizga qarshi o‘ynaydi', (120, 220, 255), 30),
]
LIVE, FRZ = 2 * B, 3 * B
SEGD = LIVE + FRZ
END = 3 * B
DUR = SEGD * len(SEG) + END
TEG = teg_rgba('02 · CRASH ZOOM + FREEZE FRAME')

data = []
for f, l0, tc, px, py, zm, fxc, ism, tav, rang, sfps in SEG:
    live = klip(src + f, tc - LIVE, LIVE + 0.05, fx=fxc, fy=0.5, fps=30)
    frz = kadr_zoom2(src + f, tc - LIVE, round(LIVE * 30), px, py, zm)
    # nishon nuqtasi live kadrda
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', src + f], capture_output=True, text=True).stdout)['streams'][0]
    k = H / info['height']; nw = info['width'] * k
    x0 = clamp(fxc * nw - W / 2, 0, nw - W)
    tx, ty = px * nw - x0, py * H
    g = grade(frz, kontrast=1.35, sat=0.0, yorq=-0.03)     # oq-qora freeze
    nm = kes_bosh(matn_rgba(ism, 'anton', 260, fill=(*rang, 255), tracking=4, shadow=(8, 10, 6, (0, 0, 0, 200))))
    data.append(dict(vx=1500 if f.startswith('130410') else 0, live=live, frz=frz, g=g, tx=tx, ty=ty, zm=zm, nm=nm, tav=tav, rang=rang))

end_t = kes_bosh(matn_rgba('08:59', 'anton', 360, fill=(255, 60, 50, 255), tracking=8))
end_s = kes_bosh(matn_rgba('KECHIKISH — BU TANLOV.', 'inter_x', 50, fill=(240, 240, 240, 255), tracking=8))
CRASH = 0.17
yoz = Yoz(yol('out/02_v.mp4'))
N = int(DUR * FPS)
sfx = []
for si, d in enumerate(data):
    t0 = si * SEGD
    sfx += [('sfx_3220.mp3', t0 + LIVE - CRASH - 0.25, -9), ('sfx_2299.mp3', t0 + LIVE - 0.02, -5), (yol('aud/boom.wav'), t0 + LIVE - 0.02, -9),
            ('sfx_1386.mp3', t0 + LIVE + 0.45, -16)]
for i in range(N):
    t = i / FPS
    si = int(t // SEGD)
    if si < len(data):
        d = data[si]; tl = t - si * SEGD
        if tl < LIVE - CRASH:
            img = olib(d['live'], tl)
            img = zoomla(img, 1.0 + 0.04 * tl / LIVE)
        elif tl < LIVE:
            x = e_in(lin(tl, LIVE - CRASH, LIVE), 2.2)
            img = olib(d['live'], tl)
            s = mix(1.04, d['zm'], x)
            img = zoomla(img, 1.04)
            img = zoom_nokta(img, s, d['tx'] - d['vx'] * (LIVE - tl), d['ty'], x)
            cxx = d['tx'] - d['vx'] * (LIVE - tl); img = zoom_blur(img, 0.25 * math.sin(math.pi * x), mix(cxx, W / 2, x), mix(d['ty'], H / 2, x))
            sx, sy = silkinish(tl, 18 * x, 23); img = zoomla(img, 1.0, dx=sx, dy=sy)
        else:
            tf = tl - LIVE
            # 2 kadr rangli, keyin oq-qora freeze; sekin push-in davom etadi
            base = d['frz'] if tf < 0.07 else d['g']
            img = zoomla(base, 1.0 + 0.05 * e_out(lin(tf, 0, FRZ)))
            sx, sy = silkinish(tf, 22 * math.exp(-tf * 9), 19); img = zoomla(img, 1.0, dx=sx, dy=sy)
            img = vignette(img, 0.6)
            if tf < 0.1: img = aralash(img, np.full_like(img, 255), (1 - tf / 0.1) * 0.85)
            # ism — zarb bilan, ozgina qiyshiq
            s = 1 + 0.6 * (1 - e_out(lin(tf, 0.03, 0.2), 3))
            ust(img, transform(d['nm'], s, rot=4), W * 0.46, H * 0.70, alpha=clamp(lin(tf, 0.03, 0.08)))
            # tavsif — yozuv mashinkasi
            n = int(len(d['tav']) * lin(tf, 0.35, 1.25))
            if n > 0:
                tv = matn_rgba(d['tav'][:n] + ('_' if n < len(d['tav']) and (i // 4) % 2 == 0 else ''), 'mono_b', 44, fill=(255, 255, 255, 255), pad=6)
                bar = np.zeros((tv.shape[0] + 16, W - 120, 4), np.uint8); bar[..., 3] = 170
                ust(img, bar, W / 2, H * 0.70 + d['nm'].shape[0] / 2 + 70, markaz=True)
                ust(img, tv, 76, H * 0.70 + d['nm'].shape[0] / 2 + 70 - tv.shape[0] / 2, markaz=False)
    else:
        te = t - len(data) * SEGD
        img = np.zeros((H, W, 3), np.uint8)
        s = 1 + 0.5 * (1 - e_out(lin(te, 0, 0.16), 3))
        ust(img, transform(end_t, s), W / 2, H * 0.45, alpha=clamp(lin(te, 0, 0.05)))
        ust(img, end_s, W / 2, H * 0.45 + end_t.shape[0] / 2 + 70, alpha=e_out(lin(te, 0.3, 0.6)))
        if te < 0.08: img = aralash(img, np.full_like(img, 255), 0.6 * (1 - te / 0.08))
    img = grain(img, 6, i)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
TE = len(data) * SEGD
sfx += [('sfx_772.mp3', TE, -4), (yol('aud/boom.wav'), TE, -6)]
m0 = beat_fazasi('mus_738.mp3', 96, 20)
ovoz(yol('out/02_a.wav'), DUR, musiqa=('mus_738.mp3', m0, -3, 0.05, 0.6), sfx=sfx)
birlashtir(yol('out/02_v.mp4'), yol('out/02_a.wav'), yol('out/02-crash-zoom-freeze-frame.mp4'))
print('OK', N)
