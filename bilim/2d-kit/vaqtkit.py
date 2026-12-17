# So'z vaqtlari (motion-kit subtitrlar() bilan bir xil vazn: raqam = har raqam 5, so'z = harflar soni, +1)
import json, re


class Vaqt:
    def __init__(self, fayl):
        self.V = json.load(open(fayl))

    def sozlar(self, i):
        x = self.V[i]; ws = x['matn'].split()
        wt = [(len(re.sub(r'\D', '', w)) * 5 if re.search(r'\d', w) else len(w)) + 1 for w in ws]
        J = sum(wt); t = x['bosh']; d = x['oxir'] - x['bosh']; out = []
        for w, k in zip(ws, wt): out.append((w, round(t, 3))); t += d * k / J
        return out

    def T(self, i, soz, n=0):
        c = 0
        for w, t in self.sozlar(i):
            if w.lower().strip(',.?!:;—«»').startswith(soz.lower()):
                if c == n: return t
                c += 1
        raise SystemExit(f'topilmadi: {i} {soz}')

    def bosh(self, i): return self.V[i]['bosh']
    def oxir(self, i): return self.V[i]['oxir']


nis = lambda t, b: round(max(0.0, t - b), 3)
FON = lambda f, z=.1: {'tur': 'rasm', 'fayl': f, 'x': 0, 'y': 0, 'w': 1080, 'h': 1920, 'z': z, 't': 0, 'anim': 'fade', 'd': .01, 'soya': False}


def matn(x, y, w, sozlar, z=.7, tekis='c', **k):
    return {'tur': 'matn', 'x': x, 'y': y, 'w': w, 'z': z, 'tekis': tekis, 'soya': k.pop('soya', False), 'sozlar': sozlar, **k}


def soz(s, f, o, r, t, anim='mask', w=700, harf=0, **k):
    return {'s': s, 'f': f, 'o': o, 'w': w, 'r': r, 'harf': harf, 't': t, 'anim': anim, **k}
