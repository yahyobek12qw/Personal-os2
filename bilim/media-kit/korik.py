# Media ko'rik varag'i: python3 korik.py chiqish.jpg fayl1 fayl2 ...  (video — 2-soniya kadri)
import sys, subprocess, os
from PIL import Image, ImageDraw
out, fs = sys.argv[1], sys.argv[2:]; T = []
for f in fs:
    if f.endswith(('.mp4', '.webm')):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', '2', '-i', f, '-frames:v', '1', '/tmp/_k.jpg']); im = Image.open('/tmp/_k.jpg')
    else: im = Image.open(f)
    im = im.convert('RGB'); im.thumbnail((420, 420)); c = Image.new('RGB', (420, 440), 'white'); c.paste(im, (0, 20)); ImageDraw.Draw(c).text((4, 4), os.path.basename(f)[:60], fill='black'); T.append(c)
n = 4; W = Image.new('RGB', (420 * n, 440 * ((len(T) + n - 1) // n)), 'white')
for i, c in enumerate(T): W.paste(c, ((i % n) * 420, (i // n) * 440))
W.save(out)
