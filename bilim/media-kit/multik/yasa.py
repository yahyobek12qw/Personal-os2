# Multik (Inkframe) — sinov (real tarixiy suratlar): Ulug'bek, 1437, +58 s.
# Suratlar: Prokudin-Gorskiy (~1911, jamoat mulki), rasadxona sekstanti (CC BY-SA 4.0, Igor Pinigin), muzeydagi Hevelius gravyurasi (CC BY-SA 4.0, LBM1948).
# Shrift: Fraunces — sana/raqam/sarlavha; IM Fell — surat yozuvi (arxiv); Caveat — qo'lda izoh; Montserrat — subtitr.
import sys, json
sys.path.insert(0, '..')
from vaqtkit import *
from svgkit import svg
V = Vaqt('ovoz.vaqt.json')
FR, FE, CV, MO = 'Fraunces', 'IM Fell', 'Caveat', 'Montserrat'
INK, QIZ, OLT, KREM = '#3b2a1a', '#a8281c', '#d4a537', '#f3e6c8'
svg('qora55.svg', 1080, 1920, '<rect width="1080" height="1920" fill="#000" opacity=".55"/>')
t1, t2, t3 = 2.9, V.bosh(1) - .1, V.oxir(1) + .25
D = round(t3 + 1.4, 2)
SH = '0 4px 24px rgba(0,0,0,.85)'
S = []
# 1 — Ulug'bek madrasasi (~1911), panorama minoradan peshtoqqa
S.append({'tur': 'kompozitsiya', 'bosh': 0, 'oxir': t1, 'fon': '#000', 'parallaks': 0, 'sub_y': 1400, 'kamera': {'z': [1.0, 1.04], 'titra': .1}, 'qatlamlar': [
    {'tur': 'rasm', 'fayl': 'f1.jpg', 'x': 0, 'y': 0, 'w': 1500, 'h': 1920, 'z': .1, 't': 0, 'anim': 'fade', 'd': .01, 'soya': False, 'yol': [[0, 0, 0, 1.0], [t1, -420, 0, 1.04]], 'yol_ease': 'chiziq'},
    FON('qora_ust.svg', .2),
    matn(70, 384, 940, [soz('1437', FR, 210, '#ffffff', V.T(0, '1437') - .05, 'zarb', 900, -.02, d=.3)], soya=SH),
    matn(70, 620, 940, [soz('Samarkand', FE, 70, KREM, 1.1, 'fade', 400)], soya=SH),
    matn(70, 1560, 940, [soz('Ulugh Beg Madrasa · photo c. 1911, Prokudin-Gorsky', FE, 28, '#e8dcc0', .3, 'fade', 400)], soya=SH),
]})
# 2 — Rasadxona: yer ostidagi meridian yoyi (sekin yaqinlashish)
S.append({'tur': 'kompozitsiya', 'bosh': t1, 'oxir': t2, 'otish': 'fade', 'fon': '#000', 'parallaks': 0, 'sub_y': 1400, 'kamera': {'z': [1.0, 1.0], 'titra': .1}, 'qatlamlar': [
    {**FON('f2.jpg'), 'yol': [[0, 0, 0, 1.0], [t2 - t1, 0, 60, 1.22]], 'yol_ease': 'chiziq'},
    FON('qora_ust.svg', .2),
    matn(70, 400, 940, [soz('Ulugh Beg Observatory', FE, 62, '#ffffff', .2, 'fade', 400)], soya=SH),
    matn(70, 490, 940, [soz('the meridian arc, cut into the hill', FE, 46, '#ffffff', .5, 'fade', 400, kursiv=True)], soya=SH),
]})
# 3 — Muzey: Hevelius gravyurasi + daftar kartasi (yil uzunligi)
a58 = nis(V.T(1, '58'), t2)
S.append({'tur': 'kompozitsiya', 'bosh': t2, 'oxir': t3, 'otish': 'parda', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'zarb': [a58], 'zarb_kuch': 12, 'kamera': {'z': [1.0, 1.04], 'titra': .2}, 'qatlamlar': [
    {**FON('f3.jpg'), 'yol': [[0, 0, 0, 1.0], [t3 - t2, 0, 40, 1.1]], 'yol_ease': 'chiziq'},
    FON('qora_ust.svg', .2),
    matn(70, 384, 940, [soz('Engraving, 1690:', FE, 44, '#ffffff', .1, 'fade', 400), {'br': True}, soz('Ulugh Beg among the great astronomers', FE, 44, KREM, .25, 'fade', 400, kursiv=True)], soya=SH),
    {'tur': 'rasm', 'fayl': 'karta.svg', 'x': 90, 'y': 1000, 'w': 900, 'h': 620, 'z': .5, 't': 0, 'anim': 'slide', 'd': .3, 'soya': False, 'qiya': -1.5},
    matn(140, 1050, 800, [soz('Length of the year (sidereal)', FE, 38, '#6b5232', .2, 'fade', 400)], tekis='l', qiya=-1.5, z=.6),
    matn(140, 1110, 800, [soz('1437: 365 d 6 h 10 m 8 s', FR, 54, INK, .3, 'type', 700, d=.45)], tekis='l', qiya=-1.5, z=.6),
    matn(140, 1190, 800, [soz('today: 365 d 6 h 9 m 10 s', FR, 54, INK, .6, 'type', 700, d=.45)], tekis='l', qiya=-1.5, z=.6),
    matn(140, 1270, 800, [soz('+58', FR, 210, QIZ, a58, 'zarb', 900, -.02, d=.3), soz(' seconds', FR, 60, QIZ, a58 + .2, 'fade', 700)], tekis='l', qiya=-1.5, z=.6),
    matn(560, 1300, 420, [soz('off by just…', CV, 66, QIZ, max(0, a58 - .5), 'fade', 700)], tekis='l', qiya=-8, z=.6),
]})
# 4 — Yakun: koshin naqshi, muhr, 2-qism
S.append({'tur': 'kompozitsiya', 'bosh': t3, 'oxir': D, 'otish': 'zoom', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.06, 1.0], 'titra': .2}, 'qatlamlar': [
    FON('f4.jpg'), FON('qora55.svg', .15),
    {'tur': 'rasm', 'fayl': 'm4_muhr.svg', 'x': 380, 'y': 470, 'w': 320, 'h': 320, 'z': .5, 't': .05, 'anim': 'zarb', 'd': .3, 'qiya': -8},
    matn(380, 596, 320, [soz('Inkframe', FR, 54, '#f6dcd0', .2, 'fade', 700)], qiya=-8, z=.6),
    matn(70, 900, 940, [soz('Part 2:', FR, 84, '#ffffff', .3, 'mask', 700)], soya=SH),
    matn(70, 1010, 940, [soz('the 40-metre stone arc', FR, 66, OLT, .45, 'mask', 600)], soya=SH),
    matn(70, 1140, 940, [soz('Follow so you don’t miss it', MO, 40, '#ffffff', .7, 'fade', 700, .02)], soya=SH),
]})
SFX = [{'fayl': 'sfx_2299.mp3', 't': round(V.T(0, '1437') - .05, 2), 'vol': .3}, {'fayl': 'sfx_3115.mp3', 't': round(t2 - .15, 2), 'vol': .22},
       {'fayl': 'sfx_2299.mp3', 't': round(t2 + a58, 2), 'vol': .4}, {'fayl': 'sfx_772.mp3', 't': round(t3 + .05, 2), 'vol': .45}]
C = {'nom': 'Multik — sinov: Ulugh Beg (real suratlar)', 'format': 'shorts', 'fps': 30, 'davomiylik': D, 'mavzu': 'arxiv', 'donador': .06,
     'subtitr_uslub': 'oddiy', 'sub_o': 72, 'sub_w': 800, 'sub_harf': 0,
     'brend': {'f': {'sar': FR, 'raq': FR, 'sub': MO, 'mat': 'Inter'}, 'r': {'ak': '#e0b040', 'ak2': OLT}, 'imzo': 'INKFRAME'},
     'ovoz': 'ovoz.wav', 'vaqt': 'ovoz.vaqt.json', 'musiqa': {'fayl': '../musiqa_ipak.wav', 'bosh': 0, 'vol': .18}, 'otish': 'kesish',
     'sfx': SFX, 'sahnalar': S, 'chiqish': 'multik-sinov.mp4'}
for s in S: s.setdefault('ust', ['donador', 'vinyetka'])
json.dump(C, open('video.json', 'w'), ensure_ascii=False, indent=1)
print('ok', D, [(round(s['bosh'], 2), round(s['oxir'], 2)) for s in S])
