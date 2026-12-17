# Satrlarni alohida wav ga ajratadi: satr ichidagi qisqa jimlik ≤0.10 s, uzun (gap orasi) ≤0.24 s; bosh/oxir kesiladi.
import json, sys, numpy as np, soundfile as sf
x, sr = sf.read('ovoz.wav'); x = x.mean(1) if x.ndim > 1 else x
V = json.load(open('ovoz.vaqt.json'))['satrlar']; fr = int(sr * .02)
rms = np.array([np.sqrt(np.mean(x[i:i + fr] ** 2)) for i in range(0, len(x), fr)]); gap = rms < 10 ** (-38 / 20)
out = []
for s in V:
    i0, i1 = int(s['bosh'] * sr / fr), min(len(rms) - 1, int(s['oxir'] * sr / fr))
    idx = [i for i in range(i0, i1 + 1) if not gap[i]]; a, b = idx[0], idx[-1] + 1
    parts, i = [], a
    while i < b:
        j = i
        if gap[i]:
            while j < b and gap[j]: j += 1
            d = (j - i) * fr / sr; keep = min(d, .10) if d < .28 else .24
            parts.append(x[i * fr:i * fr + int(keep * sr)])
        else:
            while j < b and not gap[j]: j += 1
            parts.append(x[i * fr:j * fr])
        i = j
    y = np.concatenate(parts); f = f"l{s['i']}.wav"
    fade = int(sr * .012); y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
    sf.write(f, y, sr); out.append({'i': s['i'], 'fayl': f, 'dav': round(len(y) / sr, 3), 'matn': s['matn']})
json.dump(out, open('bolaklar.json', 'w'), ensure_ascii=False, indent=1)
for o in out: print(o['dav'], o['matn'])
print('jami', round(sum(o['dav'] for o in out), 2))
