#!/usr/bin/env python3
"""Tabiiy ovoz miksi («B» uslubi, egasi tasdiqlagan 2026-11-22) — barcha loyihalar uchun standart.

Ishlatish:
  python3 ovoz-miks.py --ovoz ovoz.wav --chiqish audio.wav [--davomiylik 31.5] [--ovoz-bosh 0.3]
         [--musiqa trek.mp3 --musiqa-bosh 20] [--atmosfera kocha.mp3] [--sfx fayl.mp3:2.7:-17 ...]
  Keyin: ffmpeg -i video_jim.mp4 -i audio.wav -c:v copy -c:a aac -b:a 192k -shortest final.mp4

Nima qiladi (sun'iylikni kamaytiradi):
  ovoz   — HPF 85 Hz, 300 Hz −2.5 dB (loyqalik), 3.8 kHz +2 dB (aniqlik), de-esser, kompressor 2.5:1,
           kichik xona akustikasi (aecho 23/37 ms, 10/6 %);
  musiqa — −23 dB, yumshoq ducking (2.5:1, attack 40 ms, release 600 ms) — so'zlar orasida «nafas olmaydi»;
  atmosfera — −27 dB doimiy fon (ko'cha, xona, kinozal…), boshida/oxirida fade;
  sfx    — kam va haqiqiy (2–4 ta), standart −17 dB;
  yakun  — loudnorm I=−14, TP=−1.5, LRA=13; qattiq limiter YO'Q.
Ovozning o'zi uchun (Navoiy TTS): har gapga mos hissiyot, tezlik 0.97–1.03, pauzalar 0.2–0.65 s turlicha,
matn gapirish uchun yoziladi («Xo‘sh», «…», savollar) — bilim/17-kod-video-tizimi.md «Tabiiy ovoz».
"""
import argparse, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument('--ovoz', required=True); ap.add_argument('--chiqish', required=True)
ap.add_argument('--davomiylik', type=float); ap.add_argument('--ovoz-bosh', type=float, default=0.3)
ap.add_argument('--musiqa'); ap.add_argument('--musiqa-bosh', type=float, default=0.0); ap.add_argument('--musiqa-db', type=float, default=-23)
ap.add_argument('--atmosfera'); ap.add_argument('--atmosfera-db', type=float, default=-27)
ap.add_argument('--sfx', action='append', default=[], help='fayl:boshlanish_s[:dB]')
ap.add_argument('--xona', type=float, default=1.0, help='xona akustikasi kuchi (0 — yo‘q, 1 — standart)')
a = ap.parse_args()

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode().strip())

D = a.davomiylik or round(dur(a.ovoz) + a.ovoz_bosh + 1.2, 2)
ms = int(a.ovoz_bosh * 1000)
inp = ['-i', a.ovoz]; f = []; mix = []
echo = f",aecho=0.9:0.85:23|37:{0.10 * a.xona:.3f}|{0.06 * a.xona:.3f}" if a.xona > 0 else ''
f.append(f"[0:a]aformat=sample_rates=48000:channel_layouts=mono,highpass=f=85,equalizer=f=300:t=q:w=1:g=-2.5,equalizer=f=3800:t=q:w=0.9:g=2,deesser=i=0.35,"
         f"acompressor=threshold=-20dB:ratio=2.5:attack=8:release=180:makeup=1.5{echo},aformat=channel_layouts=stereo,adelay={ms}|{ms},apad=whole_dur={D}[v];[v]asplit[vk][vx]")
mix.append('[vx]'); n = 1
if a.musiqa:
    inp += ['-i', a.musiqa]
    f.append(f"[{n}:a]atrim=start={a.musiqa_bosh}:duration={D},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:d=1.0,"
             f"afade=t=out:st={max(0, D - 1.4)}:d=1.4,volume={a.musiqa_db}dB[mu];[mu][vk]sidechaincompress=threshold=0.05:ratio=2.5:attack=40:release=600[md]")
    mix.append('[md]'); n += 1
if a.atmosfera:
    inp += ['-stream_loop', '-1', '-i', a.atmosfera]
    f.append(f"[{n}:a]atrim=duration={D},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:d=0.6,afade=t=out:st={max(0, D - 1.0)}:d=1.0,volume={a.atmosfera_db}dB[amb]")
    mix.append('[amb]'); n += 1
for i, s in enumerate(a.sfx):
    p = s.split(':'); fl, t0 = p[0], float(p[1]); db = float(p[2]) if len(p) > 2 else -17
    inp += ['-i', fl]; d = int(t0 * 1000)
    f.append(f"[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:d=0.05,volume={db}dB,adelay={d}|{d}[s{i}]"); mix.append(f'[s{i}]'); n += 1
f.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first,atrim=duration={D},loudnorm=I=-14:TP=-1.5:LRA=13[out]")
cmd = ['ffmpeg', '-y', '-loglevel', 'error'] + inp + ['-filter_complex', ';'.join(f), '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s16le', a.chiqish]
r = subprocess.run(cmd)
if r.returncode: sys.exit(r.returncode)
print('OK', a.chiqish, f'{D:.1f}s')
