# Studiya: mualliflik huquqisiz fon musiqasi (sintez). python3 musiqa.py <uslub> <chiqish.wav> [soniya]
# uslublar: ipak (Multik — Ipak yo'li, hijoz lad, dutor-pluk + doira), kino (past pad + yurak urishi), yengil (marimba, major penta), usta (minimal bit, qurilish)
import sys, numpy as np, soundfile as sf
SR = 44100
uslub, chiq = sys.argv[1], sys.argv[2]; D = float(sys.argv[3]) if len(sys.argv) > 3 else 13.0
N = int(SR * D); L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(7)
t_all = np.arange(N) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def lp(x, a):  # bir qutbli past chastota filtri
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y


def qosh(x, t0, vol=1.0, pan=0.0):
    i = int(t0 * SR); j = min(N, i + len(x))
    if i >= N: return
    L[i:j] += x[:j - i] * vol * (1 - pan) ; R[i:j] += x[:j - i] * vol * (1 + pan)


def pluk(m, d=1.2, yorq=1.0):  # Karplus-Strong tor
    f = hz(m); n = int(SR / f); buf = rng.uniform(-1, 1, n) * yorq; out = np.empty(int(SR * d))
    for i in range(len(out)):
        v = buf[i % n]; nx = buf[(i + 1) % n]; buf[i % n] = 0.996 * 0.5 * (v + nx); out[i] = v
    return out * np.exp(-np.arange(len(out)) / SR * 1.5)


def ton(m, d, shakl='sin', atk=.01, rel=.5):
    t = np.arange(int(SR * d)) / SR; f = hz(m)
    w = np.sin(2 * np.pi * f * t) if shakl == 'sin' else (2 / np.pi) * np.arcsin(np.sin(2 * np.pi * f * t)) if shakl == 'tri' else 2 * ((f * t) % 1) - 1
    env = np.minimum(1, t / atk) * np.exp(-t / rel); return w * env


def zarb(tur='kick'):
    t = np.arange(int(SR * .35)) / SR
    if tur == 'kick': return np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 9)
    if tur == 'doira': return (np.sin(2 * np.pi * 110 * t) * .6 + rng.uniform(-1, 1, len(t)) * .4) * np.exp(-t * 18)
    if tur == 'hat': return rng.uniform(-1, 1, len(t)) * np.exp(-t * 70) * .5
    if tur == 'shaker': return rng.uniform(-1, 1, len(t)) * np.exp(-t * 35) * .35


def pad(ms, d, shakl='saw', a=.004):
    x = sum(ton(m, d, shakl, atk=1.5, rel=d) for m in ms); return lp(x, a)


if uslub == 'ipak':
    lad = [62, 63, 66, 67, 69, 70, 72, 74]  # D hijoz
    qosh(pad([38, 45], D, 'saw', .003), 0, .25)
    bpm = 92; b = 60 / bpm; ritm = [0, 1.5, 2, 3]
    for k in range(int(D / b / 4) + 1):
        for r in ritm: qosh(zarb('doira'), (k * 4 + r) * b, .35 if r == 0 else .2)
    melo = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 4, 3, 2, 1, 2, 0]
    for i, s in enumerate(melo * 3):
        tt = i * b / 2
        if tt < D - 1: qosh(pluk(lad[s] - 12 * (i % 7 == 0), 1.0), tt, .35, pan=(.3 if i % 2 else -.3))
elif uslub == 'kino':
    qosh(pad([33, 40, 45], D, 'saw', .002), 0, .35)
    qosh(pad([57, 64], D, 'tri', .003) * np.linspace(0, 1, int(SR * D)), 0, .18)
    for k in np.arange(0, D, .9): qosh(zarb('kick') * .8, k, .5); qosh(zarb('kick') * .5, k + .22, .3)
elif uslub == 'yengil':
    lad = [72, 74, 76, 79, 81, 84]; bpm = 112; b = 60 / bpm
    qosh(pad([48, 55, 64], D, 'tri', .006), 0, .12)
    seq = [0, 2, 4, 2, 3, 1, 4, 5, 3, 2, 0, 1]
    for i in range(int(D / (b / 2))):
        if i % 3 != 2: qosh(ton(lad[seq[i % len(seq)]], .5, 'sin', .003, .18), i * b / 2, .28, pan=(.25 if i % 2 else -.25))
        qosh(zarb('shaker'), i * b / 2, .25 if i % 2 else .12)
    for k in range(int(D / b)): qosh(ton(48 if (k // 4) % 2 == 0 else 45, .4, 'tri', .005, .2), k * b, .3)
elif uslub == 'usta':
    bpm = 96; b = 60 / bpm
    qosh(pad([40, 47, 52], D, 'saw', .0025), 0, .18)
    bass = [40, 40, 43, 38]
    for k in range(int(D / b)):
        qosh(zarb('kick'), k * b, .6 if k % 2 == 0 else .35)
        qosh(zarb('hat'), k * b + b / 2, .3)
        qosh(lp(ton(bass[(k // 4) % 4] - 12, .45, 'saw', .005, .25), .02), k * b, .45)
# reverb (oddiy kechikishlar) va normallash
for dl, g in [(.031, .35), (.047, .3), (.071, .25), (.113, .2)]:
    n = int(SR * dl); L[n:] += L[:-n] * g * .5; R[n:] += R[:-n] * g * .5
st = np.stack([L, R], 1); st /= (np.abs(st).max() + 1e-9); st *= .8
f = np.minimum(1, t_all / .8)[:, None] * np.minimum(1, (D - t_all) / 1.5)[:, None]
sf.write(chiq, st * f, SR); print(uslub, D, 's ->', chiq)
