# Ingliz tili — sinov (real suhbat videolari, Mixkit): «I am agree» ✗ → «I agree» ✓.
# Shrift: Nunito — sarlavha/kartochka/subtitr; Inter — chat UI; Caveat — ustoz izohi.
import sys, json
sys.path.insert(0, '..')
from vaqtkit import *
V = Vaqt('ovoz.vaqt.json')
NU, IN, CV = 'Nunito', 'Inter', 'Caveat'
MINT, KORAL, KOK, INK = '#2ec4b6', '#ff6b6b', '#2f80ed', '#1f2937'
SH = '0 4px 22px rgba(0,0,0,.8)'
t1, t2, t3, t4, D = 1.6, V.oxir(2) + .18, V.oxir(3) + .14, V.oxir(4) + .17, 10.0
S = []
# 1 — Real: yigit telefonda yozmoqda + chat pufakchasi «I am agree» ✗
ax = nis(V.T(0, 'demang'), 0) - .12
S.append({'tur': 'kompozitsiya', 'bosh': 0, 'oxir': t1, 'klip': 'v1.mp4', 'fon': '#000', 'parallaks': 0, 'sub_y': 1420, 'zarb': [ax], 'zarb_kuch': 14, 'kamera': {'z': [1.0, 1.06], 'titra': .2}, 'qatlamlar': [
    {'tur': 'rasm', 'fayl': 'i_bub_men.svg', 'x': 300, 'y': 520, 'w': 460, 'h': 120, 'z': .5, 't': .1, 'anim': 'pop', 'd': .25},
    matn(332, 554, 400, [soz('I am agree', IN, 42, '#ffffff', .15, 'type', 600, d=.35)], tekis='l', z=.55),
    {'tur': 'shakl', 'x': 328, 'y': 576, 'w': 230, 'h': 7, 'z': .6, 'r': KORAL, 't': ax - .1, 'anim': 'slide', 'd': .2},
    {'tur': 'shakl', 'x': 760, 'y': 480, 'w': 30, 'h': 200, 'z': .65, 'r': KORAL, 'qiya': 45, 't': ax, 'anim': 'zarb', 'd': .25},
    {'tur': 'shakl', 'x': 760, 'y': 480, 'w': 30, 'h': 200, 'z': .65, 'r': KORAL, 'qiya': -45, 't': ax, 'anim': 'zarb', 'd': .25},
]})
# 2 — Real: kafedagi suhbat (ramka) + «I agree.» ×2, urg'u
e1, e2 = nis(V.bosh(1), t1), nis(V.bosh(2), t1)
S.append({'tur': 'kompozitsiya', 'bosh': t1, 'oxir': t2, 'otish': 'whip', 'klip': 'v2.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'zarb': [e2], 'zarb_kuch': 6, 'kamera': {'z': [1.0, 1.04], 'titra': .2}, 'qatlamlar': [
    {'tur': 'rasm', 'fayl': 'i_check.svg', 'x': 160, 'y': 400, 'w': 90, 'h': 90, 'z': .6, 't': e1, 'anim': 'zarb', 'd': .25, 'soya': False},
    matn(270, 418, 600, [soz('TO‘G‘RI', NU, 48, MINT, e1 + .05, 'fade', 900, .12)], tekis='l', soya=SH),
    matn(70, 1290, 940, [soz('I agree.', NU, 150, '#ffffff', e1, 'pop', 900, -.02, d=.3)], soya=SH),
    matn(70, 1480, 940, [soz('a-', IN, 52, '#d1d5db', e1 + .2, 'fade', 600), soz('GREE', IN, 52, MINT, e1 + .3, 'fade', 800, .04)], soya=SH),
]})
# 3 — Real fon (kafe stoli, qoraytirilgan) + so'z bloklari: «am» tushib ketadi
af = nis(V.T(3, 'fe’lning'), t2); aam = nis(V.T(3, 'am'), t2)
FALL = [[0, 0, 0, 1, 0], [aam, 0, 0, 1, 0], [aam + .15, -10, -40, 1, -8], [aam + .7, 60, 900, 1, 40]]
SLIDE = [[0, 0, 0], [aam + .45, 0, 0], [aam + .8, -250, 0]]
tile = lambda x, w, rang, s, yol=None, t=0: [{'tur': 'shakl', 'x': x, 'y': 780, 'w': w, 'h': 150, 'z': .4, 'r': rang, 't': t, 'anim': 'pop', 'd': .25, **({'yol': yol} if yol else {})},
                                            matn(x, 800, w, [soz(s, NU, 84, '#ffffff', t, 'fade', 900)], z=.45, **({'yol': yol} if yol else {}))]
S.append({'tur': 'kompozitsiya', 'bosh': t2, 'oxir': t3, 'otish': 'parda', 'klip': 'v3.mp4', 'fon': '#000', 'parallaks': 0, 'sub_y': 1300, 'kamera': {'z': [1.04, 1.0], 'titra': .2}, 'qatlamlar': [
    FON('qora55.svg', .15),
    matn(150, 430, 800, [soz('Grammatika · 10 soniyada', NU, 44, '#e5e7eb', 0, 'fade', 800, .02)], tekis='l', soya=SH),
    *tile(140, 170, KOK, 'I'), *tile(340, 220, '#94a3b8', 'am', FALL, .1), *tile(590, 380, MINT, 'agree', SLIDE, .2),
    {'tur': 'rasm', 'fayl': 'i_qavs.svg', 'x': 600, 'y': 945, 'w': 360, 'h': 60, 'z': .4, 't': af, 'anim': 'fade', 'd': .2, 'soya': False, 'yol': SLIDE},
    matn(560, 1010, 440, [soz('fe’l (verb)', CV, 66, '#ffffff', af + .1, 'pop', 700, d=.3)], yol=SLIDE, soya=SH),
    matn(250, 600, 500, [soz('kerak emas!', CV, 76, KORAL, aam + .1, 'pop', 700, d=.3)], qiya=-6, soya=SH),
]})
# 4 — Real: do'stlar kulib suhbatlashmoqda + «I agree with you.»
S.append({'tur': 'kompozitsiya', 'bosh': t3, 'oxir': t4, 'otish': 'zoom', 'klip': 'v4.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.08, 1.0], 'titra': .2}, 'qatlamlar': [
    FON('qora_ust.svg', .15),
    {'tur': 'rasm', 'fayl': 'i_bub_men2.svg', 'x': 240, 'y': 1250, 'w': 600, 'h': 120, 'z': .5, 't': .05, 'anim': 'pop', 'd': .25},
    matn(272, 1284, 520, [soz('I agree with you.', IN, 42, '#ffffff', .1, 'fade', 600)], tekis='l', z=.55),
    matn(70, 420, 940, [soz('✓ shunday deyiladi', NU, 56, MINT, .25, 'mask', 900)], soya=SH),
]})
# 5 — Yakun: Day 1 · saqlang (real fon ustida)
S.append({'tur': 'kompozitsiya', 'bosh': t4, 'oxir': D, 'otish': 'doira', 'klip': 'v5.mp4', 'fon': KORAL, 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.06, 1.0], 'titra': .2}, 'qatlamlar': [
    FON('qora55.svg', .15),
    {'tur': 'shakl', 'x': 90, 'y': 700, 'w': 900, 'h': 560, 'z': .4, 'r': KORAL, 't': .02, 'anim': 'pop', 'd': .25},
    {'tur': 'shakl', 'x': 360, 'y': 740, 'w': 360, 'h': 86, 'z': .45, 'r': '#ffffff', 't': .05, 'anim': 'pop', 'd': .25},
    matn(360, 752, 360, [soz('DAY 1', NU, 52, KORAL, .1, 'fade', 900, .1)], z=.5),
    matn(90, 860, 900, [soz('SAQLAB', NU, 140, '#ffffff', .2, 'pop', 900, d=.3)], z=.5),
    matn(90, 1010, 900, [soz('QO‘YING', NU, 140, '#ffffff', .32, 'pop', 900, d=.3)], z=.5),
    matn(90, 1180, 900, [soz('Har chorshanba — yangi ibora', NU, 44, '#ffffff', .6, 'fade', 800)], z=.5),
]})
SFX = [{'fayl': 'sfx_2354.mp3', 't': .15, 'vol': .25}, {'fayl': 'sfx_772.mp3', 't': round(ax, 2), 'vol': .45}, {'fayl': 'sfx_3115.mp3', 't': round(t1 - .15, 2), 'vol': .25},
       {'fayl': 'sfx_3115.mp3', 't': round(t2 + aam + .1, 2), 'vol': .3}, {'fayl': 'sfx_2354.mp3', 't': round(t3 + .05, 2), 'vol': .25}, {'fayl': 'sfx_2299.mp3', 't': round(t4 + .2, 2), 'vol': .3}]
C = {'nom': 'Ingliz tili — sinov (real suhbat): I agree', 'format': 'shorts', 'fps': 30, 'davomiylik': D, 'mavzu': 'editorial', 'donador': .03,
     'subtitr_uslub': 'oddiy', 'sub_o': 72, 'sub_w': 900, 'sub_harf': 0,
     'brend': {'f': {'sar': NU, 'raq': NU, 'sub': NU, 'mat': NU}, 'r': {'ak': MINT, 'ak2': KORAL}},
     'ovoz': 'ovoz.wav', 'vaqt': 'ovoz.vaqt.json', 'musiqa': {'fayl': '../musiqa_yengil.wav', 'bosh': 0, 'vol': .13}, 'otish': 'kesish',
     'sfx': SFX, 'sahnalar': S, 'chiqish': 'ingliz-tili-sinov.mp4'}
for s in S: s.setdefault('ust', ['donador', 'vinyetka'])
json.dump(C, open('video.json', 'w'), ensure_ascii=False, indent=1)
print('ok', [(round(s['bosh'], 2), round(s['oxir'], 2)) for s in S])
