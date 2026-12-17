# 11 · So'zma-so'z animatsion subtitr (karaoke) + «Tabiiy B» ovoz + har gapga b-roll — Avtomobil (YHQ).
import sys, os, json, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

V = yol('v11') + '/'
sat = json.load(open(V + 'satrlar.json')); vaqt = json.load(open(V + 'ovoz.vaqt.json'))
seg = [(float(v.get('boshlanish', v.get('bosh', v.get('start', 0)))), float(v.get('tugash', v.get('oxir', v.get('end', 0))))) for v in (vaqt if isinstance(vaqt, list) else vaqt['satrlar'])]
OB = 0.35                                 # ovoz boshlanishi (video ichida)
DUR = OB + seg[-1][1] + 0.9
src = yol('f') + '/'
BR = [('232169.mp4', 4.0, 0.5, 0.5), ('133698.mp4', 3.0, 0.62, 0.5), ('336253.mp4', 4.0, 0.5, 0.5), ('232169.mp4', 4.4, 0.5, 0.5), ('12769.mp4', 5.0, 0.55, 0.5)]
klips = []
for k, (f, a, fx, fy) in enumerate(BR):
    d = (seg[k + 1][0] if k + 1 < len(seg) else seg[k][1] + 1.0) - seg[k][0] + 0.6
    klips.append(klip(src + f, a, d, fx=fx, fy=fy, fps=30))
TEG = teg_rgba('11 · SO‘ZMA-SO‘Z SUBTITR + OVOZ')

# so'z vaqtlari: satr ichida harf soniga mutanosib
SOZ = []
for (s0, s1), x in zip(seg, sat):
    ws = x['matn'].replace('—', ' ').split()
    wt = [len(w.strip('.,…!?')) + 2 for w in ws]; tot = sum(wt); t = s0
    for w, k in zip(ws, wt):
        d = (s1 - s0) * k / tot; SOZ.append((w.upper(), OB + t, OB + t + d)); t += d
SZ = 90
def soz_rgba(w, rang):
    return kes_bosh(matn_rgba(w, 'inter_x', SZ, fill=(*rang, 255), stroke=9, stroke_fill=(0, 0, 0, 255), shadow=(0, 6, 10, (0, 0, 0, 150))))
KESH = {}
def ken(w): return soz_rgba(w, (255, 255, 255)).shape[1]
# bo'laklar: eni 930 px dan oshmaydi, ko'pi bilan 3 so'z, gap oxirida uziladi
CH = []; cur = []; cw = 0
for w in SOZ:
    wl = ken(w[0])
    if cur and (len(cur) == 3 or cw + 26 + wl > 930): CH.append(cur); cur = []; cw = 0
    cur.append(w); cw += (26 if cw else 0) + wl
    if w[0][-1] in '.…!?,': CH.append(cur); cur = []; cw = 0
if cur: CH.append(cur)
def sr(w, faol):
    k = (w, faol)
    if k not in KESH: KESH[k] = soz_rgba(w, (255, 212, 0) if faol else (255, 255, 255))
    return KESH[k]

yoz = Yoz(yol('out/11_v.mp4'))
N = int(DUR * FPS)
for i in range(N):
    t = i / FPS
    k = max(0, sum(1 for s0, _ in seg if t >= OB + s0 - 0.05) - 1)
    tl = t - (OB + seg[k][0] - 0.05) if t >= OB else t
    img = olib(klips[k], max(0, tl))
    img = zoomla(img, 1.02 + 0.06 * min(1, max(0, tl) / 2.5))
    img = grade(img, kontrast=1.1, sat=1.05, gamma=0.85 if k == 4 else 1.0, yorq=0.04 if k == 4 else 0.0)
    img = vignette(img, 0.4)
    # kesim chaqnashi
    if k > 0 and 0 <= tl < 0.08: img = aralash(img, np.full_like(img, 255), 0.25 * (1 - tl / 0.08))
    # subtitr
    ch = None
    for c in CH:
        if c[0][1] - 0.04 <= t < c[-1][2] + 0.12: ch = c
    if ch:
        lay = [sr(w, a <= t < b) for w, a, b in ch]
        sp = 26; tot = sum(l.shape[1] for l in lay) + sp * (len(lay) - 1); x = W / 2 - tot / 2
        ent = e_out(lin(t, ch[0][1] - 0.04, ch[0][1] + 0.06))
        for (w, a, b), l in zip(ch, lay):
            s = 1.0 + 0.12 * (1 - e_out(lin(t, a, a + 0.12))) if a <= t < b else 1.0
            ust(img, transform(l, s * (0.92 + 0.08 * ent)), x + l.shape[1] / 2, H * 0.64 + 18 * (1 - ent), alpha=ent)
            x += l.shape[1] + sp
    img = grain(img, 4, i)
    if t > DUR - 0.3: img = (img * (1 - lin(t, DUR - 0.3, DUR))).astype(np.uint8)
    teg(img, TEG, 0.85)
    yoz(img)
yoz.yop()
# ovoz: «Tabiiy B» miks (bilim/media-kit/ovoz-miks.py)
subprocess.run(['python3', os.path.join(KIT, '..', 'ovoz-miks.py'), '--ovoz', V + 'ovoz.wav', '--chiqish', V + 'miks.wav', '--davomiylik', str(DUR),
                '--ovoz-bosh', str(OB), '--musiqa', yol('aud/mus_32.mp3'), '--musiqa-bosh', '20', '--atmosfera', yol('aud/amb.mp3'),
                '--sfx', fyol('aud/driveby.mp3:{OB + seg[1][0] + 0.2}'), '--sfx', fyol('aud/horn.mp3:{OB + seg[2][0] + 0.1}:-22')], check=True)
birlashtir(yol('out/11_v.mp4'), V + 'miks.wav', yol('out/11-sozma-soz-subtitr-ovoz.mp4'))
print('OK', N, round(DUR, 2))
