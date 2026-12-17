# Qurilish Global (EN) / Qurilish O'zbek (UZ) — sinov (real suratlar va video): beton qotishi. python3 yasa.py global|uz
# Manbalar: Commons (Jamain CC BY-SA 3.0 — tekislash mashinasi; Xb-70 PD — siqish sinovi), Mixkit (beton karkas, uylar) — manbalar.json.
import sys, json
sys.path.insert(0, '..')
from vaqtkit import *
L = sys.argv[1] if len(sys.argv) > 1 else 'global'
V = Vaqt(f'ovoz_{"en" if L == "global" else "uz"}.vaqt.json')
CP = 'Courier Prime'
if L == 'global':
    SAR, MAT, AK, AK2 = 'Oswald', 'Inter', '#ff7a1a', '#7fd3ff'
    X = dict(quruq='LOOKS DRY', tayyor='≠ DONE', qk=110, yorliq='fresh slab · power trowel', bosh='CURING', kun='DAY', foiz='≈70%', foiz_m='of its strength', test='compression test', kun28='28 DAYS', n7='7 d · 70%', n28='28 d · 100%', grafik='grafik_en.svg',
             saqla='SAVE THIS', sq=150, shior='Concrete cures —', shior2='it doesn’t just dry.', manba='ACI 209 curve · moist-cured concrete', mahal=None, k7='7', k70='70%', k28='28', kt='done', chiqish='qurilish-global-sinov.mp4', ovoz='ovoz_en')
else:
    SAR, MAT, AK, AK2 = 'Roboto Slab', 'Manrope', '#c8553d', '#e9c46a'
    X = dict(quruq='QURUQ KO‘RINADI', tayyor='≠ TAYYOR', qk=84, yorliq='yangi plita · tekislash mashinasi', bosh='QOTISH', kun='KUN', foiz='≈70%', foiz_m='mustahkamlik', test='siqish sinovi', kun28='28 KUN', n7='7 kun · 70%', n28='28 kun · 100%', grafik='grafik_uz.svg',
             saqla='SAQLAB QO‘YING', sq=100, shior='Beton qurimaydi —', shior2='u qotadi.', manba='ShNQ 2.03.01-24 · beton va temir-beton', mahal='Saraton issig‘ida: 7 kun nam saqlang', k7='7', k70='70', k28='28', kt='tayyor', chiqish='qurilish-uz-sinov.mp4', ovoz='ovoz_uz')
INK = '#1d232b'; SH = '0 4px 22px rgba(0,0,0,.85)'
s1, s2, s3 = V.bosh(1) - .1, V.bosh(2) - .1, V.oxir(2) + .25
D = round(s3 + 1.4, 2)
S = []
# 1 — Real: yangi plita, tekislash mashinasi (panorama)
S.append({'tur': 'kompozitsiya', 'bosh': 0, 'oxir': s1, 'fon': '#000', 'parallaks': 0, 'sub_y': 1400, 'kamera': {'z': [1.0, 1.0], 'titra': .1}, 'qatlamlar': [
    {'tur': 'rasm', 'fayl': 'f1.jpg', 'x': 0, 'y': 0, 'w': 1500, 'h': 1920, 'z': .1, 't': 0, 'anim': 'fade', 'd': .01, 'soya': False, 'yol': [[0, 0, 0, 1.0], [s1, -420, 0, 1.05]], 'yol_ease': 'chiziq'},
    FON('qora_ust.svg', .2),
    matn(70, 400, 940, [soz(X['quruq'], SAR, X['qk'], '#ffffff', .1, 'mask', 700, .01)], soya=SH),
    matn(70, 540, 940, [soz(X['tayyor'], SAR, 140, AK, V.T(0, X['kt']) - .15, 'zarb', 700, d=.3)], soya=SH),
    matn(70, 1580, 940, [soz(X['yorliq'], CP, 30, '#e8f3ff', .6, 'type', 700, d=.5)], soya=SH),
]})
# 2 — Real video: beton karkas + kalendar 7 kun + 70 %
a7 = nis(V.T(1, X['k7']), s1); a70 = nis(V.T(1, X['k70']), s1)
seg = [{'tur': 'shakl', 'x': 150 + i * 80, 'y': 1330, 'w': 64, 'h': 96, 'z': .6, 'r': AK if i < 7 else '#8f8a82', 't': a70 - .35 + i * .05, 'anim': 'pop', 'd': .25} for i in range(10)]
S.append({'tur': 'kompozitsiya', 'bosh': s1, 'oxir': s2, 'otish': 'whip', 'klip': 'v2.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.04, 1.0], 'titra': .2}, 'qatlamlar': [
    {'tur': 'rasm', 'fayl': 'g2_kalendar.svg', 'x': 360, 'y': 250, 'w': 360, 'h': 412, 'z': .5, 't': 0, 'anim': 'tush', 'd': .35, 'qiya': -3},
    matn(360, 272, 347, [soz(X['bosh'], SAR, 40, '#ffffff', .15, 'fade', 700, .12)], qiya=-3, z=.55),
    matn(360, 380, 347, [soz(X['kun'], SAR, 44, INK, .2, 'fade', 700, .1)], qiya=-3, z=.55),
    {'tur': 'raqam', 'x': 360, 'y': 430, 'w': 347, 'z': .55, 'matn': '7', 'dan': 1, 'd': max(.4, a7 - .2), 'o': 190, 'f': SAR, 'r': AK, 't': .2, 'anim': 'fade', 'qiya': -3},
    *seg,
    matn(150, 1445, 400, [soz(X['foiz'], SAR, 110, '#ffffff', a70, 'zarb', 700, d=.3)], tekis='l', soya=SH),
    matn(470, 1490, 480, [soz(X['foiz_m'], MAT, 44, '#ffffff', a70 + .25, 'fade', 700)], tekis='l', soya=SH),
]})
# 3 — Real: siqish sinovi + egri chiziq kartasi + 28 kun
a28 = nis(V.T(2, X['k28']), s2)
S.append({'tur': 'kompozitsiya', 'bosh': s2, 'oxir': s3, 'otish': 'zoom', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'zarb': [a28], 'zarb_kuch': 10, 'kamera': {'z': [1.0, 1.04], 'titra': .2}, 'qatlamlar': [
    {**FON('f3.jpg'), 'yol': [[0, 0, 0, 1.0], [s3 - s2, 0, -40, 1.1]], 'yol_ease': 'chiziq'},
    FON('qora_ust.svg', .2),
    matn(70, 400, 940, [soz(X['test'], CP, 36, '#ffffff', .1, 'type', 700, d=.4)], soya=SH),
    {'tur': 'rasm', 'fayl': X['grafik'], 'x': 90, 'y': 900, 'w': 900, 'h': 540, 'z': .5, 't': .15, 'anim': 'slide', 'd': .3},
    matn(330, 1040, 400, [soz(X['n7'], CP, 30, '#ffffff', .5, 'fade', 700)], tekis='l', z=.6),
    matn(560, 925, 380, [soz(X['n28'], CP, 30, '#ffffff', a28 + .1, 'fade', 700)], tekis='r', z=.6),
    matn(70, 480, 940, [soz(X['kun28'], SAR, 150, AK, a28, 'zarb', 700, d=.3)], soya=SH),
]})
# 4 — Real: uylar (havodan) + saqlang
yak = [FON('qora55.svg', .15),
       matn(70, 560, 940, [soz(X['saqla'], SAR, X['sq'], '#ffffff', .05, 'zarb', 700, d=.3)], soya=SH),
       matn(70, 780, 940, [soz(X['shior'], MAT, 54, '#ffffff', .3, 'fade', 700)], soya=SH),
       matn(70, 850, 940, [soz(X['shior2'], MAT, 54, AK2, .45, 'fade', 700)], soya=SH),
       matn(70, 1400, 940, [soz(X['manba'], CP, 28, '#e8e8e8', .6, 'type', 700, d=.5)], soya=SH)]
if X['mahal']:
    yak += [{'tur': 'shakl', 'x': 130, 'y': 1010, 'w': 820, 'h': 96, 'z': .6, 'r': '#241915', 't': .55, 'anim': 'slide', 'd': .3},
            matn(130, 1034, 820, [soz(X['mahal'], MAT, 40, '#e9c46a', .65, 'fade', 700)], z=.65)]
S.append({'tur': 'kompozitsiya', 'bosh': s3, 'oxir': D, 'otish': 'parda', 'klip': 'v4.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.05, 1.0], 'titra': .2}, 'qatlamlar': yak})
SFX = [{'fayl': 'sfx_2299.mp3', 't': round(V.T(0, X['kt']) - .15, 2), 'vol': .35}, {'fayl': 'sfx_3115.mp3', 't': round(s1 - .15, 2), 'vol': .25},
       {'fayl': 'sfx_2354.mp3', 't': round(s1 + a70, 2), 'vol': .3}, {'fayl': 'sfx_2299.mp3', 't': round(s2 + a28, 2), 'vol': .35}, {'fayl': 'sfx_772.mp3', 't': round(s3 + .05, 2), 'vol': .4}]
C = {'nom': f'Qurilish {L} — sinov (real): beton qotishi', 'format': 'shorts', 'fps': 30, 'davomiylik': D, 'mavzu': 'chizma', 'donador': .04,
     'subtitr_uslub': 'oddiy', 'sub_o': 80, 'sub_w': 700, 'sub_harf': .01,
     'brend': {'f': {'sar': SAR, 'raq': SAR, 'sub': SAR, 'mat': MAT}, 'r': {'ak': AK, 'ak2': AK2}},
     'ovoz': X['ovoz'] + '.wav', 'vaqt': X['ovoz'] + '.vaqt.json', 'musiqa': {'fayl': '../musiqa_usta.wav', 'bosh': 0, 'vol': .14}, 'otish': 'kesish',
     'sfx': SFX, 'sahnalar': S, 'chiqish': X['chiqish']}
for s in S: s.setdefault('ust', ['donador', 'vinyetka'])
json.dump(C, open('video.json', 'w'), ensure_ascii=False, indent=1)
print('ok', D, [(round(s['bosh'], 2), round(s['oxir'], 2)) for s in S])
