#!/usr/bin/env python3
"""Nazoratchining VIZUAL bo'limi uchun: videodan tartibli kadrlar varag'i + kesimlar va «qotib qolgan» joylar.

Ishlatish: python3 korish.py video.mp4 [kor]   →  kor/hook.jpg, kor/varaq_1.jpg…, kor/kesimlar.json
  hook.jpg    — birinchi 3 soniya, 4 kadr/s (12 ta), vaqti bilan: skrollni to'xtatadimi?
  varaq_N.jpg — butun video, 1 kadr/s, 4×4, vaqti bilan; qizil chiziqlar — Shorts xavfsiz zonasi (yuqori 15 %, pastki 25 %)
  kesimlar.json — kesimlar (sahna almashishi) soni va vaqtlari, eng uzun kesimsiz bo'lak, harakatsiz (qotgan) bo'laklar
Sub-agent faqat shu rasmlar va JSON'ga qarab vizualni baholaydi (ketma-ketlik, matn, rang, rasm-mavzu mosligi).
"""
import json, os, re, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageDraw, ImageStat


def ishla(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def davomiylik(v):
    r = ishla(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v])
    return float(r.stdout.strip() or 0)


def kadrlar(v, fps, w, papka, nom, bosh=0.0, uzun=None):
    os.makedirs(papka, exist_ok=True)
    c = ['ffmpeg', '-v', 'error', '-y', '-ss', str(bosh), '-i', v]
    if uzun: c += ['-t', str(uzun)]
    c += ['-vf', f'fps={fps},scale={w}:-2', os.path.join(papka, f'{nom}_%04d.jpg')]
    ishla(c)
    return sorted(os.path.join(papka, f) for f in os.listdir(papka) if f.startswith(nom + '_'))


def varaq(fayllar, vaqtlar, ust, chiqish, xavfsiz=True):
    if not fayllar: return
    im0 = Image.open(fayllar[0]); w, h = im0.size
    qator = (len(fayllar) + ust - 1) // ust
    c = Image.new('RGB', (ust * (w + 6) + 6, qator * (h + 30) + 6), (20, 20, 20)); d = ImageDraw.Draw(c)
    for i, f in enumerate(fayllar):
        x, y = 6 + (i % ust) * (w + 6), 6 + (i // ust) * (h + 30)
        im = Image.open(f).convert('RGB')
        if xavfsiz and h > w:
            di = ImageDraw.Draw(im); di.line([(0, int(h * .15)), (w, int(h * .15))], fill=(255, 40, 40), width=1); di.line([(0, int(h * .75)), (w, int(h * .75))], fill=(255, 40, 40), width=1)
        c.paste(im, (x, y + 24)); d.text((x + 4, y + 4), f'{vaqtlar[i]:.2f}s', fill=(255, 255, 0))
    c.save(chiqish, quality=82)


def main():
    v = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'kor'
    os.makedirs(out, exist_ok=True)
    dv = davomiylik(v)
    t = tempfile.mkdtemp()
    # 1) Hook: birinchi 3 s, 4 kadr/s
    h = kadrlar(v, 4, 240, t, 'h', 0, 3)[:12]
    varaq(h, [i / 4 for i in range(len(h))], 6, os.path.join(out, 'hook.jpg'))
    # 2) Butun video, 1 kadr/s, 16 tadan varaq
    k = kadrlar(v, 1, 220, t, 'k')
    for n in range(0, len(k), 16):
        varaq(k[n:n + 16], [float(i) for i in range(n, min(n + 16, len(k)))], 4, os.path.join(out, f'varaq_{n // 16 + 1}.jpg'))
    # 3) Kesimlar (sahna almashishi)
    r = ishla(['ffmpeg', '-v', 'info', '-i', v, '-vf', "select='gt(scene,0.28)',showinfo", '-an', '-f', 'null', '-'])
    kes = sorted({round(float(m), 2) for m in re.findall(r'pts_time:([\d.]+)', r.stderr)})
    chegaralar = [0.0] + kes + [dv]
    bolaklar = [round(b - a, 2) for a, b in zip(chegaralar, chegaralar[1:])]
    # 4) Harakat: 2 kadr/s, qo'shni kadrlar farqi; ≥ 2.5 s deyarli o'zgarmas — «qotgan»
    m = kadrlar(v, 2, 160, t, 'm')
    farq = []
    for a, b in zip(m, m[1:]):
        farq.append(sum(ImageStat.Stat(ImageChops.difference(Image.open(a).convert('L'), Image.open(b).convert('L'))).mean))
    qotgan, bosh = [], None
    for i, f in enumerate(farq + [99]):
        if f < 1.2 and bosh is None: bosh = i
        elif f >= 1.2 and bosh is not None:
            if (i - bosh) / 2 >= 2.5: qotgan.append([round(bosh / 2, 1), round(i / 2, 1)])
            bosh = None
    natija = {'davomiylik': round(dv, 2), 'kesimlar_soni': len(kes), 'kesimlar': kes[:80], 'eng_uzun_bolak_s': max(bolaklar) if bolaklar else dv,
              'ortacha_bolak_s': round(dv / max(1, len(kes) + 1), 2), 'qotgan_bolaklar': qotgan,
              'izoh': 'brendbuk: har 1.5–3 s da vizual o\'zgarish; eng_uzun_bolak > 4 s yoki qotgan bo\'lak — sababini tekshir (kamera harakati bo\'lsa normal)',
              'fayllar': sorted(f for f in os.listdir(out) if f.endswith('.jpg'))}
    json.dump(natija, open(os.path.join(out, 'kesimlar.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: natija[k] for k in ('davomiylik', 'kesimlar_soni', 'eng_uzun_bolak_s', 'ortacha_bolak_s', 'qotgan_bolaklar', 'fayllar')}, ensure_ascii=False))


if __name__ == '__main__':
    main()
