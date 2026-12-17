# Kino — sinov (real kadrlar): «Oyga sayohat» (Le Voyage dans la Lune, 1902, jamoat mulki — archive.org).
# Shrift: Bebas Neue — sarlavha/subtitr; Playfair kursiv — film nomi; Courier Prime — texnik yorliq; Inter — izoh.
import sys, json
sys.path.insert(0, '..')
from vaqtkit import *
V = Vaqt('ovoz.vaqt.json')
BB, PF, CP, IN = 'Bebas Neue', 'Playfair', 'Courier Prime', 'Inter'
SAR, QIZ, KREM = '#ffc83d', '#e63946', '#f4ecd8'
t1, t3 = V.bosh(1) - .1, V.bosh(2) - .1
akoz = V.T(1, 'ko‘ziga'); t2 = 4.6
t4 = V.oxir(2) + .22; D = round(t4 + 1.3, 2)
S = []
TOP = lambda y=0: {'tur': 'shakl', 'x': 0, 'y': y, 'w': 1080, 'h': 300, 'z': .2, 'r': '#000000', 't': 0, 'anim': 'fade', 'd': .01}

# 1 — IKONIK KADR (to'liq ekran, sekin): Oy ko'zida raketa
S.append({'tur': 'kompozitsiya', 'bosh': 0, 'oxir': t1, 'klip': 'k1.mp4', 'fon': '#000', 'parallaks': 0, 'sub_y': 1420, 'kamera': {'z': [1.0, 1.08], 'titra': .2}, 'qatlamlar': [
    FON('ust_qora.svg', .15),
    matn(70, 384, 940, [soz('1902', BB, 230, SAR, V.T(0, '1902') - .05, 'zarb', 400, .02, d=.3)], soya='0 6px 30px rgba(0,0,0,.8)'),
    matn(70, 630, 940, [soz('Le Voyage dans la Lune', PF, 56, '#ffffff', .5, 'fade', 400, kursiv=True)], soya='0 4px 20px rgba(0,0,0,.9)'),
]})
# 2a — RAMKA: raketa to'pga joylanmoqda (asl kadr markazda)
S.append({'tur': 'kompozitsiya', 'bosh': t1, 'oxir': t2, 'otish': 'flash', 'klip': 'k2a.mp4', 'fon': '#000', 'parallaks': 0, 'sub_y': 1380, 'kamera': {'z': [1.0, 1.03], 'titra': .2}, 'qatlamlar': [
    matn(70, 384, 940, [soz('JORJ MELYES', BB, 100, '#ffffff', 0, 'mask', 400, .04)], soya='0 4px 20px rgba(0,0,0,.9)'),
    matn(70, 492, 940, [soz('rejissyor · sehrgar · Parij', CP, 32, SAR, .3, 'type', 700, d=.5)], soya='0 4px 20px rgba(0,0,0,.9)'),
]})
# 2b — TO'LIQ EKRAN: Oyga yaqinlashish → zarba (so'z bilan bir vaqtda)
az = nis(akoz, t2)
S.append({'tur': 'kompozitsiya', 'bosh': t2, 'oxir': t3, 'otish': 'kesish', 'klip': 'k2b.mp4', 'fon': '#000', 'parallaks': 0, 'sub_y': 1500, 'zarb': [az], 'zarb_kuch': 26, 'kamera': {'z': [1.0, 1.12], 'titra': .3}, 'qatlamlar': [
    {'tur': 'shakl', 'x': 0, 'y': 0, 'w': 1080, 'h': 1920, 'z': .6, 'r': '#ffffff', 't': az, 'anim': 'fade', 'd': .02, 'ket': az + .08},
    matn(70, 390, 940, [soz('TO‘PPA-TO‘G‘RI', BB, 120, SAR, az, 'zarb', 400, .02, d=.3), {'br': True}, soz('KO‘ZIGA!', BB, 160, '#ffffff', az + .12, 'zarb', 400, .02, d=.3)], soya='0 6px 30px rgba(0,0,0,.9)'),
]})
# 3 — RAMKA + TITR: Oyga qo'nish, film nomi
S.append({'tur': 'kompozitsiya', 'bosh': t3, 'oxir': t4, 'otish': 'zoom', 'klip': 'k3.mp4', 'fon': '#000', 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.04, 1.0], 'titra': .2}, 'qatlamlar': [
    matn(70, 390, 940, [soz('«OYGA SAYOHAT»', BB, 120, SAR, .1, 'mask', 400, .03)], soya='0 4px 24px rgba(0,0,0,.9)'),
    matn(70, 530, 940, [soz('Le Voyage dans la Lune · 1902', PF, 46, KREM, .35, 'fade', 400, kursiv=True)], soya='0 4px 20px rgba(0,0,0,.9)'),
    {'tur': 'shakl', 'x': 90, 'y': 1395, 'w': 900, 'h': 170, 'z': .5, 'r': '#000000', 't': nis(V.T(2, 'ilk'), t3) - .1, 'anim': 'slide', 'd': .3},
    matn(110, 1410, 860, [soz('kino tarixidagi', IN, 46, '#d6d0c2', nis(V.T(2, 'kino'), t3), 'fade', 600), {'br': True}, soz('ilk fantastik filmlardan biri', IN, 58, '#ffffff', nis(V.T(2, 'ilk'), t3), 'fade', 800)], z=.55),
    matn(70, 1580, 940, [soz('jamoat mulki · archive.org', CP, 26, '#8a8478', .8, 'fade', 700)]),
]})
# 4 — YAKUN
S.append({'tur': 'kompozitsiya', 'bosh': t4, 'oxir': D, 'otish': 'parda', 'fon': SAR, 'parallaks': 0, 'subtitr': False, 'kamera': {'z': [1.05, 1.0], 'titra': .2}, 'qatlamlar': [
    FON('k4_fon.svg'),
    matn(70, 640, 940, [soz('HAR JUMA', BB, 170, '#111111', .05, 'zarb', 400, .02, d=.3)]),
    matn(70, 830, 940, [soz('bitta kadr siri', PF, 76, '#111111', .25, 'fade', 700, kursiv=True)]),
    matn(70, 1000, 940, [soz('Saqlang va kinoshunos do‘stingizga yuboring', IN, 40, '#111111', .45, 'fade', 600)]),
]})
SFX = [{'fayl': 'sfx_2299.mp3', 't': round(V.T(0, '1902') - .05, 2), 'vol': .3}, {'fayl': 'sfx_3115.mp3', 't': round(t1 - .1, 2), 'vol': .22},
       {'fayl': 'sfx_772.mp3', 't': round(akoz, 2), 'vol': .5}, {'fayl': 'sfx_2354.mp3', 't': round(t3 + .1, 2), 'vol': .25}, {'fayl': 'sfx_2299.mp3', 't': round(t4 + .05, 2), 'vol': .3}]
C = {'nom': 'Kino — sinov: Oyga sayohat (1902)', 'format': 'shorts', 'fps': 30, 'davomiylik': D, 'mavzu': 'kino', 'donador': .12,
     'subtitr_uslub': 'oddiy', 'sub_o': 96, 'sub_w': 400, 'sub_harf': .02,
     'brend': {'f': {'sar': BB, 'raq': BB, 'sub': BB, 'mat': IN}, 'r': {'ak': SAR, 'ak2': QIZ}},
     'ovoz': 'ovoz.wav', 'vaqt': 'ovoz.vaqt.json', 'musiqa': {'fayl': '../musiqa_kino.wav', 'bosh': 0, 'vol': .18}, 'otish': 'kesish',
     'sfx': SFX, 'sahnalar': S, 'chiqish': 'kino-sinov.mp4'}
for i, s in enumerate(S): s.setdefault('ust', ['donador', 'vinyetka'])
json.dump(C, open('video.json', 'w'), ensure_ascii=False, indent=1)
print('ok', D, [(round(s['bosh'], 2), round(s['oxir'], 2)) for s in S])
