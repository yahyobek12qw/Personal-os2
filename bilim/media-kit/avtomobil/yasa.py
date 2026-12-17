# Avtomobil — sinov (real suratlar va videolar): Toshkent ko'chasi, tezlik kamerasi, rul, spidometr, telefon, yashil chiroq.
# Manbalar: Wikimedia Commons (CC BY / CC BY-SA), Mixkit (bepul litsenziya) — manbalar.json.
# Shrift: Barlow Condensed — subtitr/sarlavha/raqam; Permanent Marker — o'y; Courier Prime — modda/REC; Inter — telefon UI.
import sys, json
sys.path.insert(0, '..')
from vaqtkit import *
V = Vaqt('ovoz.vaqt.json')
BC, IN, PM, CP = 'Barlow Condensed', 'Inter', 'Permanent Marker', 'Courier Prime'
INK, QIZ, SAR, YAS = '#1c212b', '#e53935', '#ffcc00', '#22c55e'
SH = '0 4px 22px rgba(0,0,0,.85)'
t66 = V.T(0, '66'); t1 = t66 - .17
t2 = V.bosh(1) - .05; t3 = V.bosh(2) - .05; t4 = V.bosh(3) - .05; t5 = V.oxir(3) + .15
D = round(t5 + 1.5, 2)
S = []
# 1 — Toshkent, kechki ko'cha (real foto), sekin yaqinlashish
S.append({'tur': 'kompozitsiya', 'bosh': 0, 'oxir': t1, 'fon': '#000', 'parallaks': 0, 'sub_y': 1380, 'kamera': {'z': [1.0, 1.0], 'titra': .1}, 'qatlamlar': [
    {**FON('f1.jpg'), 'yol': [[0, 0, 0, 1.0], [t1, 0, -30, 1.12]], 'yol_ease': 'chiziq'},
    FON('qora_ust.svg', .2),
    {'tur': 'shakl', 'x': 70, 'y': 418, 'w': 22, 'h': 22, 'z': .8, 'r': QIZ, 'shakl': 'doira', 't': .1, 'anim': 'pop', 'd': .3},
    matn(106, 398, 900, [soz('TOSHKENT', BC, 56, '#ffffff', .1, 'mask', 700, .18), soz('· 60 km/soat', BC, 56, SAR, .3, 'mask', 700, .04)], tekis='l', soya=SH),
]})
# 2 — Tezlik kamerasi (real foto) + kamera ekrani «66» + chaqnash
a66 = nis(t66, t1)
S.append({'tur': 'kompozitsiya', 'bosh': t1, 'oxir': t2, 'otish': 'whip', 'fon': '#000', 'parallaks': 0, 'sub_y': 1420, 'zarb': [a66], 'zarb_kuch': 24, 'kamera': {'z': [1.0, 1.0], 'titra': .2}, 'qatlamlar': [
    {**FON('f2.jpg'), 'yol': [[0, 0, 0, 1.0], [t2 - t1, 60, -80, 1.25]], 'yol_ease': 'chiziq'},
    {'tur': 'shakl', 'x': 560, 'y': 760, 'w': 420, 'h': 330, 'z': .5, 'r': '#05070b', 't': a66 - .1, 'anim': 'pop', 'd': .2},
    {'tur': 'rasm', 'fayl': 'k2_led.svg', 'x': 620, 'y': 790, 'w': 300, 'h': 220, 'z': .6, 't': a66, 'anim': 'zarb', 'd': .18, 'soya': False},
    matn(560, 1010, 420, [soz('KM/H · CAM-03', CP, 30, '#ff6b6b', a66 + .05, 'fade', 700, .1)], z=.6),
    {'tur': 'rasm', 'fayl': 'k2_flash.svg', 'x': -100, 'y': 300, 'w': 1200, 'h': 1200, 'z': .7, 't': a66, 'anim': 'fade', 'd': .03, 'ket': a66 + .1, 'soya': False},
]})
# 3 — Rul (real video) — haydovchining o'yi
S.append({'tur': 'kompozitsiya', 'bosh': t2, 'oxir': t3, 'otish': 'flash', 'klip': 'v3.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.06, 1.0], 'r': [1.2, 0], 'titra': .8}, 'qatlamlar': [
    FON('qora_ust.svg', .2),
    matn(70, 420, 940, [soz('Jarima', PM, 150, '#ffffff', nis(V.T(1, 'Jarima'), t2), 'pop', 400, d=.3), {'br': True}, soz('bormi?', PM, 170, SAR, nis(V.T(1, 'bormi'), t2), 'pop', 400, d=.3)], qiya=-4, soya=SH),
]})
# 4 — Spidometr (real video): chegirma va hisob
a5 = nis(V.T(2, '5'), t3); a61 = nis(V.T(2, '61'), t3)
S.append({'tur': 'kompozitsiya', 'bosh': t3, 'oxir': t4, 'otish': 'zoom', 'klip': 'v4.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'zarb': [a61], 'zarb_kuch': 12, 'kamera': {'z': [1.0, 1.06], 'titra': .2}, 'qatlamlar': [
    {'tur': 'shakl', 'x': 190, 'y': 402, 'w': 700, 'h': 104, 'z': .8, 'r': SAR, 't': a5, 'anim': 'zarb', 'd': .3, 'qiya': -2},
    matn(190, 414, 700, [soz('−5 km/soat', BC, 72, INK, a5, 'pop', 800, d=.3), soz('chegirma', BC, 72, INK, a5 + .15, 'pop', 500, d=.3)], qiya=-2, z=.85),
    {'tur': 'shakl', 'x': 140, 'y': 1236, 'w': 800, 'h': 150, 'z': .7, 'r': '#0b0d12', 't': max(0, a61 - .5), 'anim': 'slide', 'd': .3},
    matn(140, 1250, 800, [soz('66 − 5 =', BC, 110, '#ffffff', max(0, a61 - .45), 'slide', 800), soz('61', BC, 110, '#ff5a52', a61, 'zarb', 900, d=.3)], z=.75),
    {'tur': 'shakl', 'x': 190, 'y': 1410, 'w': 700, 'h': 76, 'z': .8, 'r': '#ffffff', 't': a5 + .55, 'anim': 'slide', 'd': .35},
    {'tur': 'shakl', 'x': 190, 'y': 1410, 'w': 14, 'h': 76, 'z': .82, 'r': QIZ, 't': a5 + .55, 'anim': 'slide', 'd': .35},
    matn(222, 1424, 660, [soz('MJtK 128-3-modda, izoh', CP, 42, INK, a5 + .65, 'type', 700, d=.5)], tekis='l', z=.85),
]})
# 5 — Telefon (real video) + jarima xabarnomasi
a440 = nis(V.T(3, '440'), t4); abal = nis(V.T(3, 'yarim'), t4)
S.append({'tur': 'kompozitsiya', 'bosh': t4, 'oxir': t5, 'otish': 'parda', 'klip': 'v5.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'zarb': [abal], 'zarb_kuch': 10, 'kamera': {'z': [1.0, 1.05], 'titra': .3}, 'qatlamlar': [
    FON('qora55.svg', .15),
    {'tur': 'rasm', 'fayl': 'k5_karta.svg', 'x': 240, 'y': 640, 'w': 600, 'h': 520, 'z': .5, 't': .1, 'anim': 'tush', 'd': .3},
    matn(276, 670, 540, [soz('JARIMA XABARNOMASI', IN, 32, '#ffffff', .15, 'fade', 700, .04)], tekis='l', z=.6),
    matn(276, 760, 540, [soz('Tezlik: 61 km/soat (60)', IN, 30, '#6b7280', .2, 'fade', 500)], tekis='l', z=.6),
    matn(276, 820, 560, [soz('440 000', IN, 96, INK, max(.2, a440 - .05), 'roll', 800, -.03, d=.7), soz('so‘m', IN, 40, INK, max(.2, a440) + .5, 'fade', 600)], tekis='l', z=.6),
    {'tur': 'shakl', 'x': 276, 'y': 980, 'w': 230, 'h': 70, 'z': .6, 'r': SAR, 't': abal, 'anim': 'zarb', 'd': .3},
    matn(276, 990, 230, [soz('+0,5 ball', IN, 38, INK, abal, 'zarb', 800, d=.3)], z=.65),
    matn(276, 1075, 540, [soz('1 BHM · MJtK 128-3 (1)', IN, 26, '#9ca3af', abal + .3, 'fade', 500)], tekis='l', z=.6),
    matn(70, 1250, 940, [soz('atigi +1 km/soat!', BC, 84, '#ffffff', abal + .2, 'mask', 800)], soya=SH),
]})
# 6 — Toshkent, yashil chiroq (real foto) — saqlang
S.append({'tur': 'kompozitsiya', 'bosh': t5, 'oxir': D, 'otish': 'doira', 'doira_x': 50, 'doira_y': 30, 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.08, 1.0], 'titra': .2}, 'qatlamlar': [
    FON('f6.jpg'), FON('qora55.svg', .15),
    {'tur': 'shakl', 'x': 70, 'y': 900, 'w': 940, 'h': 330, 'z': .5, 'r': '#0b7a3e', 't': .05, 'anim': 'pop', 'd': .3},
    {'tur': 'rasm', 'fayl': 'i_xatcho.svg', 'x': 860, 'y': 930, 'w': 90, 'h': 120, 'z': .6, 't': .3, 'anim': 'tush', 'd': .3, 'soya': False},
    matn(120, 930, 760, [soz('SAQLAB', BC, 130, '#ffffff', .2, 'mask', 800, .01), {'br': True}, soz('QO‘YING', BC, 130, '#ffffff', .32, 'mask', 800, .01)], tekis='l', z=.6),
    matn(70, 1290, 940, [soz('va haydovchi do‘stingizga yuboring →', BC, 52, '#d9f5e3', .7, 'fade', 600, .02)], soya=SH),
    matn(70, 1420, 940, [soz('Yuridik maslahat emas · lex.uz · 2026-noyabr', IN, 28, '#cfd6dd', .9, 'fade', 500)], soya=SH),
]})
SFX = [{'fayl': 'sfx_3115.mp3', 't': round(t1 - .12, 2), 'vol': .3}, {'fayl': 'sfx_2299.mp3', 't': round(t66, 2), 'vol': .5},
       {'fayl': 'sfx_2354.mp3', 't': round(t3 + a5, 2), 'vol': .25}, {'fayl': 'sfx_2299.mp3', 't': round(t3 + a61, 2), 'vol': .3},
       {'fayl': 'sfx_3115.mp3', 't': round(t4 - .15, 2), 'vol': .28}, {'fayl': 'sfx_772.mp3', 't': round(t4 + abal, 2), 'vol': .45}, {'fayl': 'sfx_2354.mp3', 't': round(t5 + .3, 2), 'vol': .25}]
C = {'nom': 'Avtomobil — sinov (real): kamera 5 km chegiradi', 'format': 'shorts', 'fps': 30, 'davomiylik': D, 'mavzu': 'kino', 'donador': .04,
     'subtitr_uslub': 'oddiy', 'sub_o': 84, 'sub_w': 800, 'sub_harf': .01,
     'brend': {'f': {'sar': BC, 'raq': BC, 'sub': BC, 'mat': IN}, 'r': {'ak': SAR, 'ak2': QIZ}},
     'ovoz': 'ovoz.wav', 'vaqt': 'ovoz.vaqt.json', 'musiqa': {'fayl': '../musiqa_usta.wav', 'bosh': 0, 'vol': .12}, 'otish': 'kesish',
     'sfx': SFX, 'sahnalar': S, 'chiqish': 'avtomobil-sinov.mp4'}
for s in S: s.setdefault('ust', ['donador', 'vinyetka'])
json.dump(C, open('video.json', 'w'), ensure_ascii=False, indent=1)
print('ok', D, [(round(s['bosh'], 2), round(s['oxir'], 2)) for s in S])
