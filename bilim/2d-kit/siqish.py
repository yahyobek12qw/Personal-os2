# Ovozdagi uzun jimliklarni qisqartiradi (satr ichida 0.10 s, satrlar orasida 0.16 s), boshi/oxiri kesiladi,
# keyin atempo bilan biroz tezlashtiradi va ovoz.vaqt.json ni yangi vaqtlarga moslaydi.
import json, subprocess, sys
import numpy as np, soundfile as sf

kir, chiq, tempo = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
x, sr = sf.read(kir)
if x.ndim > 1: x = x.mean(1)
V = json.load(open(kir.replace('.wav', '.vaqt.json')))
st = V['satrlar']
fr = int(sr * .02)
rms = np.array([np.sqrt(np.mean(x[i:i + fr] ** 2)) for i in range(0, len(x), fr)])
gap = rms < 10 ** (-38 / 20)

def bosh_oxir(b, o):  # satr ichida nutq boshi/oxiri (kadr indeksida)
    i0, i1 = int(b * sr / fr), min(len(rms) - 1, int(o * sr / fr))
    idx = [i for i in range(i0, i1 + 1) if not gap[i]]
    return (idx[0], idx[-1] + 1) if idx else (i0, i1)

bolak, yangi, t = [], [], 0.0
for n, s in enumerate(st):
    a, b = bosh_oxir(s['bosh'], s['oxir'])
    if n: bolak.append(np.zeros(int(sr * .26))); t += .26
    nb = t; i = a
    while i < b:  # satr ichidagi jimliklarni qisqartirish
        if gap[i]:
            j = i
            while j < b and gap[j]: j += 1
            dl = (j - i) * fr / sr
            keep = min(dl, .10)
            bolak.append(x[i * fr:i * fr + int(keep * sr)]); t += keep; i = j
        else:
            j = i
            while j < b and not gap[j]: j += 1
            seg = x[i * fr:j * fr]; bolak.append(seg); t += len(seg) / sr; i = j
    yangi.append({**s, 'bosh': round(nb / tempo, 3), 'oxir': round(t / tempo, 3)})

y = np.concatenate(bolak)
sf.write('/tmp/_siq.wav', y, sr)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/_siq.wav', '-af', f'atempo={tempo}', chiq], check=True)
json.dump(yangi, open(chiq.replace('.wav', '.vaqt.json'), 'w'), ensure_ascii=False, indent=1)
print('oldin', round(len(x) / sr, 2), 's → keyin', round(len(y) / sr / tempo, 2), 's')
for s in yangi: print(s['bosh'], s['oxir'], s['matn'])
