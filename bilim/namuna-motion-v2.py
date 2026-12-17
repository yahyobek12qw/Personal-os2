# Namuna: motion-kit v2 generator (Ulug'bek, 40 s, mavzu arxiv). Ishga tushirish: ovoz.vaqt.json yonida `python3 namuna-motion-v2.py && node motion-kit.mjs video2.json --varaq`.
# Qo'llanma: video-sifat.md. Fayllar (s3_tun.png, s6_kun.png — blender-sahna.py; sfx_*.mp3, musiqa.mp3 — Mixkit) loyiha papkasida bo'lishi kerak.
import json, re
V = json.load(open('ovoz.vaqt.json'))
def soz_vaqt(i):
    x = V[i]; ws = x['matn'].split(); wt = [ (len(re.sub(r'\D','',w))*5 if re.search(r'\d',w) else len(w)) + 1 for w in ws ]
    J = sum(wt); t = x['bosh']; d = x['oxir'] - x['bosh']; out = []
    for w, k in zip(ws, wt): out.append((w, round(t, 3))); t += d * k / J
    return out
def T(i, soz, n=0):
    """i-satrdagi soz (boshlanishi) aytiladigan vaqt"""
    c = 0
    for w, t in soz_vaqt(i):
        if w.lower().strip(',.?:;').startswith(soz.lower()):
            if c == n: return t
            c += 1
    raise SystemExit(f'topilmadi: {i} {soz}')
def nis(t, b): return round(t - b, 3)   # sahna ichidagi vaqt
S = []
def sahna(**k): S.append(k); return k

# 1 — 1437
b, o = 0, 2.25
sahna(tur='kompozitsiya', bosh=b, oxir=o, subtitr=False, kamera={'z': [1.0, 1.14]}, qatlamlar=[
  {'tur': 'matn', 'x': 70, 'y': 640, 'z': .4, 'sozlar': [{'s': 'IN THE YEAR', 'f': 'sar', 'o': 64, 'w': 700, 'r': 'ak', 'harf': .35, 't': .05, 'anim': 'mask'}]},
  {'tur': 'raqam', 'x': 0, 'y': 740, 'w': 1080, 'z': .7, 'matn': '1437', 'sanash': False, 'o': 420, 'f': 'raq', 't': nis(T(0, '1437'), b), 'anim': 'zarb', 'd': .45},
  {'tur': 'tagchiziq', 'x': 300, 'y': 1190, 'w': 480, 'h': 60, 'z': .6, 'r': 'ak', 'qalin': 9, 't': nis(T(0, '1437'), b) + .45},
  {'tur': 'nuqtalar', 'x': 0, 'y': 0, 'w': 1080, 'h': 1920, 'z': .2, 'n': 40, 'r': 'ak2', 'kat': 4, 't': 0},
])
S[-1]['qatlamlar'][1]['x'] = 0
# 2 — a king calculated how long a year lasts
b, o = 2.25, 5.2
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='zoom', subtitr=False, kamera={'z': [1.04, 1.0], 'x': [-30, 30]}, qatlamlar=[
  {'tur': 'matn', 'x': 50, 'y': 640, 'w': 980, 'z': .6, 'tekis': 'c', 'sozlar': [
    {'s': 'a king', 'f': 'mat', 'o': 140, 'w': 400, 't': nis(T(0, 'a', 0), b), 'anim': 'blur'}, {'br': True},
    {'s': 'CALCULATED', 'f': 'sar', 'o': 126, 'harf': 0, 'w': 900, 'r': 'ak', 't': nis(T(0, 'calculated'), b), 'anim': 'scatter'}, {'br': True},
    {'s': 'how long', 'f': 'mat', 'o': 140, 'w': 400, 't': nis(T(0, 'how'), b), 'anim': 'mask'}, {'br': True},
    {'s': 'A YEAR', 'f': 'sar', 'o': 200, 'w': 900, 't': nis(T(0, 'year'), b) - .1, 'anim': 'pop', 'marker': 'ak2'}, {'br': True},
    {'s': 'lasts.', 'f': 'mat', 'o': 140, 'w': 400, 't': nis(T(0, 'lasts'), b), 'anim': 'drop'}]},
])
# 3 — off by 58 seconds
b, o = 5.2, 7.62
t58 = nis(T(1, 'fifty'), b)
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='flash', subtitr=False, kamera={'z': [1.0, 1.1], 'r': [0, -1.5]}, zarb=[t58], qatlamlar=[
  {'tur': 'matn', 'x': 70, 'y': 440, 'w': 940, 'z': .4, 'tekis': 'c', 'sozlar': [
    {'s': 'he was off by', 'f': 'teg', 'o': 82, 'w': 400, 't': nis(T(1, 'he'), b), 'anim': 'type', 'd': .7}, {'br': True},
    {'s': 'JUST', 'f': 'sar', 'o': 96, 'w': 700, 'r': 'ak', 'harf': .3, 't': nis(T(1, 'just'), b), 'anim': 'mask'}]},
  {'tur': 'raqam', 'x': 0, 'y': 660, 'w': 1080, 'z': .7, 'matn': '58', 'dan': 0, 'o': 620, 'f': 'raq', 'r': 'ak', 't': t58, 'd': .5, 'anim': 'zarb'},
  {'tur': 'doira', 'x': 200, 'y': 640, 'w': 680, 'h': 580, 'z': .8, 'r': 'ink', 'qalin': 8, 't': t58 + .55, 'd': .45},
  {'tur': 'teg', 'x': 300, 'y': 1330, 'z': .6, 'matn': 'SECONDS', 'uslub': 'qizil', 'o': 84, 'f': 'sar', 't': nis(T(1, 'seconds'), b), 'qiya': -3},
])
# 4 — His name was Ulugh Beg
b, o = 7.62, 10.05
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='kesish', subtitr=False, kamera={'z': [1.08, 1.0]}, qatlamlar=[
  {'tur': 'rasm', 'fayl': 's3_tun.png', 'x': 240, 'y': 330, 'w': 600, 'h': 760, 'z': .3, 'ramka': 'oval', 't': 0, 'anim': 'fade', 'd': .5},
  {'tur': 'teg', 'x': 150, 'y': 1150, 'z': .8, 'matn': 'ULUGH BEG', 'uslub': 'taxta', 'o': 124, 'f': 'sar', 't': nis(T(2, 'Ulugh'), b) - .05, 'qiya': -2},
  {'tur': 'matn', 'x': 70, 'y': 1380, 'w': 940, 'z': .6, 'tekis': 'c', 'sozlar': [
    {'s': 'SULTAN · ASTRONOMER · 1394–1449', 'f': 'sar', 'o': 42, 'w': 700, 'r': 'ak', 'harf': .18, 't': nis(T(2, 'Beg'), b) + .25, 'anim': 'mask'}]},
  {'tur': 'matn', 'x': 70, 'y': 220, 'w': 940, 'z': .5, 'tekis': 'c', 'sozlar': [{'s': 'his name was', 'f': 'mat', 'o': 96, 'w': 400, 't': nis(T(2, 'His'), b), 'anim': 'blur'}]},
])
# 5 — map
b, o = 10.05, 12.48
sahna(tur='xarita', bosh=b, oxir=o, otish='zoom', palitra='arxiv', projeksiya='mercator', markaz=[70, 38], radius=2300, cx=.5, cy=.5, aylanish=-28,
      zoom=[1.0, 1.5], yol_vaqt=[0.0, 2.1], ajrat=['860'], subtitr_rang='qora', ust=['donador', 'vinyetka', 'chiroq'],
      yol=[[108.94, 34.34, ''], [94.66, 40.14, ''], [75.99, 39.47, 'Kashgar'], [66.96, 39.65, 'Samarkand', True], [64.42, 39.77, 'Bukhara', False, 'chap'], [61.83, 37.66, ''], [44.36, 33.31, ''], [28.97, 41.01, '']])
# 6 — With no telescope
b, o = 12.48, 14.72
tt = nis(T(3, 'telescope'), b)
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='kesish', subtitr=False, fon='qora', ust=['donador', 'vinyetka'], kamera={'z': [1.0, 1.12]}, qatlamlar=[
  {'tur': 'nuqtalar', 'x': 0, 'y': 0, 'w': 1080, 'h': 1920, 'z': .1, 'n': 90, 'r': 'oq', 'kat': 4, 't': 0},
  {'tur': 'matn', 'x': 40, 'y': 760, 'w': 1000, 'z': .7, 'tekis': 'c', 'sozlar': [
    {'s': 'with', 'f': 'mat', 'o': 110, 'w': 400, 'r': 'oq', 't': nis(T(3, 'With'), b), 'anim': 'blur'}, {'s': 'NO', 'f': 'sar', 'o': 120, 'w': 900, 'r': 'oq', 't': nis(T(3, 'no'), b), 'anim': 'pop'}, {'br': True},
    {'s': 'TELESCOPE', 'f': 'sar', 'o': 128, 'w': 900, 'r': 'oq', 't': tt, 'anim': 'zoom', 'chiz': 'ak', 'chiz_t': tt + .55}]},
])
# 7 — stone arc 40 m
b, o = 14.72, 16.48
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='whip', subtitr_rang='oq', kamera={'z': [1.0, 1.1], 'y': [0, -40]}, fon='qora', qatlamlar=[
  {'tur': 'rasm', 'fayl': 's3_tun.png', 'x': -40, 'y': -60, 'w': 1160, 'h': 2060, 'z': .3, 't': 0, 'anim': 'fade', 'd': .2, 'soya': False},
  {'tur': 'chiziq', 'x': 120, 'y': 1040, 'w': 520, 'h': 4, 'z': .7, 'r': 'ak2', 'qalin': 6, 'nuqtali': True, 't': .35, 'd': .6, 'qiya': -38},
  {'tur': 'teg', 'x': 110, 'y': 760, 'z': .8, 'matn': 'R = 40 m', 'uslub': 'qogoz', 'o': 66, 'f': 'teg', 't': nis(T(3, 'forty'), b), 'qiya': -4},
])
# 8 — thousand stars
b, o = 16.48, 18.7
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='kesish', subtitr=False, fon='qora', ust=['donador', 'vinyetka', 'nur'], kamera={'z': [1.0, 1.15], 'r': [0, 2]}, qatlamlar=[
  {'tur': 'nuqtalar', 'x': 0, 'y': 0, 'w': 1080, 'h': 1920, 'z': .15, 'n': 160, 'r': 'oq', 'kat': 5, 't': 0},
  {'tur': 'nuqtalar', 'x': 0, 'y': 0, 'w': 1080, 'h': 1920, 'z': .9, 'n': 40, 'r': 'ak2', 'kat': 7, 't': 0},
  {'tur': 'raqam', 'x': 0, 'y': 700, 'w': 1080, 'z': .6, 'matn': '1018', 'dan': 0, 'o': 330, 'f': 'sar', 'r': 'ak2', 'yor': 'ak2', 't': nis(T(4, 'thousand'), b) - .25, 'd': 1.1, 'anim': 'pop'},
  {'tur': 'matn', 'x': 70, 'y': 1050, 'w': 940, 'z': .7, 'tekis': 'c', 'sozlar': [{'s': 'STARS CHARTED', 'f': 'sar', 'o': 60, 'w': 700, 'r': 'oq', 'harf': .3, 't': nis(T(4, 'stars'), b), 'anim': 'mask'}]},
])
S[-1]['qatlamlar'][2]['x'] = 0
# 9 — His year: 365 d 6 h 10 m 8 s (tags pinned, camera pans)
b, o = 18.7, 23.42
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='zoom', subtitr=False, kamera={'z': [1.12, 1.0], 'y': [120, -60], 'ease': 'chiziq'}, qatlamlar=[
  {'tur': 'matn', 'x': 70, 'y': 300, 'w': 940, 'z': .4, 'tekis': 'c', 'sozlar': [{'s': 'HIS YEAR', 'f': 'sar', 'o': 120, 'w': 900, 'r': 'ak', 't': nis(T(5, 'His'), b), 'anim': 'mask'}, {'br': True}, {'s': 'Samarkand, 1437', 'f': 'qol', 'o': 64, 'w': 700, 't': nis(T(5, 'year'), b) + .2, 'anim': 'fade'}]},
  {'tur': 'teg', 'x': 150, 'y': 640, 'z': .7, 'matn': '365 DAYS', 'uslub': 'qogoz', 'o': 120, 'f': 'teg', 't': nis(T(5, 'three'), b), 'qiya': -3},
  {'tur': 'teg', 'x': 520, 'y': 900, 'z': .8, 'matn': '6 HOURS', 'uslub': 'qogoz', 'o': 96, 'f': 'teg', 't': nis(T(5, 'six', 1), b), 'qiya': 4},
  {'tur': 'teg', 'x': 120, 'y': 1120, 'z': .7, 'matn': '10 MINUTES', 'uslub': 'qogoz', 'o': 96, 'f': 'teg', 't': nis(T(5, 'ten'), b), 'qiya': -2},
  {'tur': 'teg', 'x': 430, 'y': 1360, 'z': .9, 'matn': '8 SECONDS', 'uslub': 'qizil', 'o': 104, 'f': 'teg', 't': nis(T(5, 'eight'), b), 'qiya': 3},
  {'tur': 'strelka', 'x': 260, 'y': 1530, 'w': 200, 'h': 120, 'z': .8, 'r': 'ak', 'qalin': 7, 't': nis(T(5, 'eight'), b) + .5, 'qiya': -160},
])
# 10 — Today's value? Less than a minute shorter
b, o = 23.42, 26.15
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='kesish', subtitr=False, kamera={'z': [1.0, 1.08], 'x': [20, -20]}, qatlamlar=[
  {'tur': 'matn', 'x': 70, 'y': 380, 'w': 940, 'z': .5, 'tekis': 'c', 'sozlar': [{'s': "TODAY'S VALUE", 'f': 'sar', 'o': 100, 'w': 900, 't': nis(T(6, 'Today'), b), 'anim': 'mask'}]},
  {'tur': 'teg', 'x': 90, 'y': 600, 'z': .7, 'matn': '365 d · 6 h · 9 m · 10 s', 'uslub': 'qora', 'o': 70, 'f': 'teg', 't': nis(T(6, 'Today'), b) + .45, 'qiya': -2},
  {'tur': 'matn', 'x': 70, 'y': 880, 'w': 940, 'z': .6, 'tekis': 'c', 'sozlar': [{'s': 'less than', 'f': 'mat', 'o': 90, 'w': 400, 't': nis(T(6, 'Less'), b), 'anim': 'blur'}, {'br': True}, {'s': 'A MINUTE', 'f': 'sar', 'o': 130, 'w': 900, 'r': 'ak', 't': nis(T(6, 'minute'), b) - .15, 'anim': 'pop', 'marker': 'ak2'}]},
  {'tur': 'muhr', 'x': 280, 'y': 1300, 'z': .9, 'matn': '−58 s', 'r': 'ak', 'o': 150, 't': nis(T(6, 'shorter'), b), 'qiya': -10},
])
# 11 — 1449 murdered
b, o = 26.15, 29.65
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='flash', subtitr=False, fon='qora', ust=['donador', 'vinyetka'], kamera={'z': [1.0, 1.18]}, qatlamlar=[
  {'tur': 'matn', 'x': 70, 'y': 520, 'w': 940, 'z': .4, 'tekis': 'c', 'sozlar': [{'s': 'then, in', 'f': 'mat', 'o': 110, 'w': 400, 'r': 'oq', 't': nis(T(7, 'Then'), b), 'anim': 'blur'}]},
  {'tur': 'raqam', 'x': 0, 'y': 650, 'w': 1080, 'z': .6, 'matn': '1449', 'sanash': False, 'o': 380, 'f': 'raq', 'r': 'ak', 'yor': 'ak', 't': nis(T(7, '1449'), b), 'anim': 'zarb', 'd': .4},
  {'tur': 'matn', 'x': 70, 'y': 1120, 'w': 940, 'z': .7, 'tekis': 'c', 'sozlar': [{'s': 'HE WAS MURDERED', 'f': 'sar', 'o': 72, 'w': 900, 'r': 'oq', 'harf': .04, 't': nis(T(7, 'he'), b), 'anim': 'type', 'd': .9}]},
])
S[-1]['qatlamlar'][1]['x'] = 0
# 12 — observatory crumbled (investigation board)
b, o = 29.65, 33.0
sahna(tur='taxta', bosh=b, oxir=o, otish='kesish', ust=['donador', 'jalyuzi', 'vinyetka'], subtitr_rang='oq', olcham=[1500, 2600], kamera={'z': [1.0, 1.06]},
  elementlar=[
    {'tur': 'foto', 'rasm': 's3_tun.png', 'izoh': 'Samarkand, 1430s', 'x': 120, 'y': 260, 'w': 520, 'h': 760, 't': 0.0, 'qiya': -5},
    {'tur': 'eslatma', 'matn': 'Observatory<br>in ruins…', 'x': 760, 'y': 360, 'w': 520, 't': 0.3, 'qiya': 4, 'sariq': True},
    {'tur': 'eslatma', 'matn': 'Location:<br><b>UNKNOWN</b>', 'x': 700, 'y': 980, 'w': 560, 't': round(T(8, 'vanished') - b, 2), 'qiya': -3},
    {'tur': 'muhr', 'matn': 'LOST', 'x': 260, 'y': 1300, 't': round(T(8, 'underground') - b, 2), 'qiya': -14},
  ], iplar=[[0, 1, 0.6], [1, 2, round(T(8, 'vanished') - b + .3, 2)]],
  kamera_taxta=None)
S[-1]['kamera'] = {'z': [1.0, 1.04]}
S[-1]['elementlar'] = S[-1]['elementlar']
S[-1].pop('kamera_taxta')
S[-1]['kamera'] = {'z': [1.0, 1.04]}
S[-1]['kamera_kalit'] = None
S[-1].pop('kamera_kalit')
# taxta template uses 'kamera' keyframes list — keep list form for board camera
S[-1]['kamera'] = [{'t': 0, 'x': 640, 'y': 930, 'z': 1.05}, {'t': 1.6, 'x': 880, 'y': 1000, 'z': 1.0}, {'t': 3.35, 'x': 760, 'y': 1150, 'z': .78}]
# 13 — 1449 → 1908
b, o = 33.0, 36.5
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='zoom', subtitr=False, kamera={'z': [1.0, 1.1]}, qatlamlar=[
  {'tur': 'matn', 'x': 70, 'y': 470, 'w': 940, 'z': .4, 'tekis': 'c', 'sozlar': [{'s': 'four and a half', 'f': 'mat', 'o': 100, 'w': 400, 't': nis(T(9, 'Four'), b), 'anim': 'blur'}, {'br': True}, {'s': 'CENTURIES LATER', 'f': 'sar', 'o': 82, 'w': 900, 'r': 'ak', 'harf': .08, 't': nis(T(9, 'centuries'), b), 'anim': 'mask'}]},
  {'tur': 'raqam', 'x': 0, 'y': 760, 'w': 1080, 'z': .6, 'matn': '1908', 'dan': 1449, 'o': 360, 'f': 'raq', 't': nis(T(9, 'centuries'), b), 'd': 1.3, 'anim': 'pop'},
  {'tur': 'teg', 'x': 150, 'y': 1180, 'z': .8, 'matn': 'V. L. VYATKIN · ARCHAEOLOGIST', 'uslub': 'qogoz', 'o': 48, 'f': 'teg', 't': nis(T(9, 'archaeologist'), b), 'qiya': -2},
  {'tur': 'muhr', 'x': 300, 'y': 1360, 'z': .9, 'matn': 'FOUND', 'r': 'ak', 'o': 120, 't': nis(T(9, 'dug'), b) + .1, 'qiya': -8},
])
S[-1]['qatlamlar'][1]['x'] = 0
# 14 — still there
b, o = 36.5, 38.72
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='doira', doira_x=50, doira_y=45, subtitr_rang='oq', fon='qora', ust=['donador', 'vinyetka', 'nur'], kamera={'z': [1.0, 1.12]}, qatlamlar=[
  {'tur': 'rasm', 'fayl': 's6_kun.png', 'x': -40, 'y': -60, 'w': 1160, 'h': 2060, 'z': .3, 't': 0, 'anim': 'fade', 'd': .2, 'soya': False},
  {'tur': 'teg', 'x': 120, 'y': 300, 'z': .8, 'matn': 'SAMARKAND · TODAY', 'uslub': 'qora', 'o': 50, 'f': 'sar', 't': .5, 'qiya': -2},
])
# 15 — end
b, o = 38.72, 40.6
sahna(tur='kompozitsiya', bosh=b, oxir=o, otish='kesish', subtitr=False, kamera={'z': [1.05, 1.0]}, qatlamlar=[
  {'tur': 'matn', 'x': 40, 'y': 680, 'w': 1000, 'z': .6, 'tekis': 'c', 'sozlar': [
    {'s': 'FOLLOW', 'f': 'sar', 'o': 190, 'w': 900, 't': .05, 'anim': 'mask'}, {'br': True}, {'s': 'for more', 'f': 'mat', 'o': 120, 'w': 400, 't': .35, 'anim': 'blur'}, {'br': True},
    {'s': 'LOST HISTORY', 'f': 'sar', 'o': 108, 'harf': 0, 'w': 900, 'r': 'ak', 't': .6, 'anim': 'pop', 'marker': 'ak2'}]},
  {'tur': 'tagchiziq', 'x': 290, 'y': 1260, 'w': 500, 'h': 50, 'z': .7, 'r': 'ak', 'qalin': 7, 't': 1.0},
])
SFX = []
for s in S[1:]:
    SFX.append({'fayl': 'sfx_3115.mp3', 't': round(s['bosh'] - .12, 2), 'vol': .3})
for s in S:
    for q in s.get('qatlamlar', []):
        if q['tur'] == 'muhr': SFX.append({'fayl': 'sfx_772.mp3', 't': round(s['bosh'] + q['t'], 2), 'vol': .5})
        if q['tur'] == 'teg': SFX.append({'fayl': 'sfx_2354.mp3', 't': round(s['bosh'] + q['t'], 2), 'vol': .22})
        if q['tur'] == 'raqam' and q.get('anim') == 'zarb': SFX.append({'fayl': 'sfx_2299.mp3', 't': round(s['bosh'] + q['t'], 2), 'vol': .45})
cfg = {'nom': 'The king who measured a year — v2', 'format': 'shorts', 'fps': 30, 'davomiylik': 40.6, 'mavzu': 'arxiv', 'subtitr_uslub': 'kinetik', 'donador': .22,
       'ovoz': 'ovoz.wav', 'vaqt': 'ovoz.vaqt.json', 'musiqa': {'fayl': 'musiqa.mp3', 'bosh': 36, 'vol': .2}, 'otish': 'kesish', 'sfx': SFX, 'sahnalar': S, 'chiqish': 'video2.mp4'}
json.dump(cfg, open('video2.json', 'w'), ensure_ascii=False, indent=1)
print(len(S), 'sahna', len(SFX), 'sfx', [round(s['oxir'] - s['bosh'], 2) for s in S])
