#!/usr/bin/env python3
"""Ingliz tili (v4) — real suratni tayyorlash: 1280×1920 «cover» kesim + yuzni topish + pastki oldingi planni xiralashtirish.
MATN ZONASI qoidasi (2026-11-26): sarlavha yuzni yopmaydi — foto.html suratni yuz 680 px dan pastda bo'ladigan qilib suradi,
pufakchalar yuz yonida (o'ng/chap) yoki ostida joylashadi. Buning uchun yuz qutisi kerak — shu skript topadi.
Ishlatish:  python3 tayyorla-foto.py manba.jpg en2/   [--xira 1180]   →  en2/kafe.jpg + en2/yuz.js
Model: OpenCV YuNet (Apache-2.0), birinchi chaqiruvda yuklanadi. Yuz topilmasa — yuz.js yozilmaydi (foto.html standart qiymatni oladi),
bunday suratni ishlatmang: suhbat sahnasida so'zlovchining yuzi ko'rinishi kerak.
"""
import sys, os, json, subprocess, urllib.request
src, out = sys.argv[1], sys.argv[2].rstrip('/')
xira = int(sys.argv[sys.argv.index('--xira') + 1]) if '--xira' in sys.argv else 1180
try:
    import cv2
except ImportError:
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'opencv-python-headless'], check=True); import cv2
from PIL import Image, ImageFilter
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGB'); s = max(1920 / im.height, 1280 / im.width)
im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
x0 = (im.width - 1280) // 2; y0 = (im.height - 1920) // 2; im = im.crop((x0, y0, x0 + 1280, y0 + 1920))
# pastki old plan (peshtaxta, qadoqlar, logotiplar) — tabiiy fokus chuqurligi kabi xiralashadi
bl = im.filter(ImageFilter.GaussianBlur(26)); m = Image.new('L', im.size, 0); px = m.load()
for y in range(xira, 1920):
    a = min(255, int((y - xira) / 220 * 255))
    for x in range(1280): px[x, y] = a
im = Image.composite(bl, im, m); im.save(f'{out}/kafe.jpg', quality=92)
mf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yunet.onnx')
if not os.path.exists(mf) or os.path.getsize(mf) < 100000:
    urllib.request.urlretrieve('https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx', mf)
a = cv2.imread(f'{out}/kafe.jpg'); d = cv2.FaceDetectorYN.create(mf, '', (1280, 1920), 0.6); _, f = d.detect(a)
if f is None or not len(f):
    print(json.dumps({'yuz': None, 'izoh': "yuz topilmadi — boshqa surat tanlang"})); sys.exit(2)
r = max(f, key=lambda r: r[2] * r[3]); yuz = [int(r[0]), int(r[1]), int(r[2]), int(r[3])]
open(f'{out}/yuz.js', 'w').write(f'window.YUZ={json.dumps(yuz)};')
print(json.dumps({'yuz': yuz, 'ishonch': round(float(r[-1]), 2), 'yuzlar': len(f)}))
