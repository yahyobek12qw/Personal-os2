# Ikki tilli ovozni yig'ish: o'zbekcha (Navoiy) + inglizcha (Kokoro af_heart) → ovoz.wav + ovoz.vaqt.json
import json, numpy as np, soundfile as sf, subprocess
SR = 24000
uz, _ = sf.read('ovoz_uz.wav'); en, _ = sf.read('ovoz_en.wav')
U = json.load(open('ovoz_uz.vaqt.json'))['satrlar']; E = json.load(open('ovoz_en.vaqt.json'))
def kes(a, b, o):
    x = a[int(b * SR):int(o * SR)]; i = np.where(np.abs(x) > .01)[0]
    return x[max(0, i[0] - 300): i[-1] + 900] if len(i) else x
def tez(x, k):  # atempo (ohang o'zgarmaydi)
    sf.write('/tmp/_t.wav', x, SR); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_t.wav', '-af', f'atempo={k}', '/tmp/_t2.wav']); return sf.read('/tmp/_t2.wav')[0]
tartib = [('uz', 0, .28), ('en', 0, .4), ('en', 1, .3), ('uz', 1, .28), ('en', 2, .3), ('uz', 2, .1)]
out = [np.zeros(int(SR * .4))]; t = .4; vaqt = []
for til, i, p in tartib:
    if til == 'uz': x = tez(kes(uz, U[i]['bosh'], U[i]['oxir']), 1.07); m = U[i]['matn']
    else: x = kes(en, E[i]['bosh'], E[i]['oxir']); m = E[i]['matn']
    d = len(x) / SR; vaqt.append({'til': til, 'matn': m, 'bosh': round(t, 3), 'oxir': round(t + d, 3)})
    out += [x, np.zeros(int(SR * p))]; t += d + p
sf.write('ovoz.wav', np.concatenate(out), SR); json.dump(vaqt, open('ovoz.vaqt.json', 'w'), ensure_ascii=False, indent=1)
print(round(t, 2)); [print(v) for v in vaqt]
