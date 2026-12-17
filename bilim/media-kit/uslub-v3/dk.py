# Demo yordamchilari (kit.py ustiga)
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, '/home/claude/pin')
from kit import *

def bolaklar(wav, n, esik=38, min_gap=0.12):
    """Ovozdagi nutq bo'laklari → n ta satrga birlashtiriladi (eng uzun n-1 pauza bo'yicha)."""
    x, sr = sf.read(wav, dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    h = int(sr * 0.01); m = len(x) // h
    db = 20 * np.log10(np.sqrt(np.mean(x[:m * h].reshape(m, h) ** 2, 1)) + 1e-9)
    tov = db > (np.percentile(db, 95) - esik)
    seg = []; i = 0
    while i < m:
        if tov[i]:
            j = i
            while j < m and tov[j]: j += 1
            seg.append([i / 100, j / 100]); i = j
        else: i += 1
    # kichik bo'shliqlarni yopish
    s2 = [seg[0]]
    for a, b in seg[1:]:
        if a - s2[-1][1] < min_gap: s2[-1][1] = b
        else: s2.append([a, b])
    gaps = sorted(range(len(s2) - 1), key=lambda k: s2[k + 1][0] - s2[k][1], reverse=True)[:n - 1]
    cut = sorted(gaps); out = []; st = 0
    for g in cut + [len(s2) - 1]:
        out.append((round(s2[st][0], 2), round(s2[g][1], 2))); st = g + 1
    return out, len(x) / sr

def sozlar_vaqt(matn, a, b):
    """Satr ichida so'zlarga vaqt (harf soniga mutanosib)."""
    w = matn.split(); L = [max(2, len(x.strip('.,!?—«»'))) + 1.5 for x in w]; T = sum(L); t = a; o = []
    for x, l in zip(w, L):
        d = (b - a) * l / T; o.append((x, t, t + d)); t += d
    return o

def grad_band(img, y0, y1, k=0.55):
    h = y1 - y0; g = np.linspace(0, 1, h)[:, None, None]; g = np.sin(g * np.pi) ** 0.8 * k
    img[y0:y1] = (img[y0:y1].astype(np.float32) * (1 - g)).astype(np.uint8); return img
