# Real media → 1080×1920 (vertikal) tayyorlash.
# video: python3 tay.py v kir.mp4 chiq.mp4 ss t [crop|ramka] [cx] [manba_crop=w:h:x:y] [tezlik]
# foto:  python3 tay.py f kir.jpg chiq.jpg [cx] [cy] [zoom]
import sys, subprocess
from PIL import Image, ImageFilter
W, H = 1080, 1920
if sys.argv[1] == 'v':
    kir, chiq, ss, t = sys.argv[2], sys.argv[3], float(sys.argv[4]), float(sys.argv[5])
    rej = sys.argv[6] if len(sys.argv) > 6 else 'crop'; cx = float(sys.argv[7]) if len(sys.argv) > 7 else .5
    mc = sys.argv[8] if len(sys.argv) > 8 and sys.argv[8] != '-' else None; tz = float(sys.argv[9]) if len(sys.argv) > 9 else 1.0
    pre = (f'crop={mc},' if mc else '') + (f'setpts=PTS/{tz},' if tz != 1 else '')
    if rej == 'crop':
        vf = pre + f"scale=-2:1920:flags=lanczos,crop=1080:1920:'(iw-1080)*{cx}':0,fps=30,format=yuv420p"
        a = ['-vf', vf]
    else:  # ramka: markazda to'liq kadr, fonda xiralashgan o'sha video
        fc = f"[0:v]{pre}fps=30,split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=28:2,eq=brightness=-0.18[bg];[b]scale=1080:-2:flags=lanczos[fg];[bg][fg]overlay=0:(H-h)/2,format=yuv420p"
        a = ['-filter_complex', fc]
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(ss), '-t', str(t * tz), '-i', kir, *a, '-an', '-c:v', 'libx264', '-crf', '19', '-g', '1', '-preset', 'veryfast', '-t', str(t), chiq], check=True)
    print('ok', chiq)
else:
    kir, chiq = sys.argv[2], sys.argv[3]; cx = float(sys.argv[4]) if len(sys.argv) > 4 else .5; cy = float(sys.argv[5]) if len(sys.argv) > 5 else .5; z = float(sys.argv[6]) if len(sys.argv) > 6 else 1.0
    im = Image.open(kir).convert('RGB'); iw, ih = im.size
    s = max(W / iw, H / ih) * z; nw, nh = int(iw * s), int(ih * s); im = im.resize((nw, nh), Image.LANCZOS)
    x = int((nw - W) * cx); y = int((nh - H) * cy); im.crop((x, y, x + W, y + H)).save(chiq, quality=92); print('ok', chiq, iw, ih)
