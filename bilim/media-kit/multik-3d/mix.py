# Miks namunasi (qulf videosi). Ishlatish: SND=<sfx papkasi> OVOZ=ovoz.wav WARP=warp.json CHIQ=mix.wav DUR=17.7 python3 mix.py
# ev ro'yxati — shu videoning SFX rejasi (sahna vaqti bo'yicha); yangi videoda o'z hodisalaringga moslab yoz.
import subprocess, json, os
WP=json.load(open(os.environ['WARP'])) if os.environ.get('WARP') else None
DUR=float(os.environ.get('DUR','17.7'))
def o2n(x):
    if not WP: return x
    X,Y=WP['old'],WP['new']
    for i in range(len(X)-1):
        if X[i]<=x<=X[i+1] and X[i+1]>X[i]: return Y[i]+(Y[i+1]-Y[i])*(x-X[i])/(X[i+1]-X[i])
    return Y[-1]
S=os.environ.get('SND','snd')+'/'
# (fayl, kesim_boshi, davomiylik, video_vaqti, dB)
ev=[
 ('bsb_2414.mp3',0.45,0.5,0.05,-6),
 ('mx_2356.mp3',0,0.34,0.35,-10),
 ('mx_2605.mp3',0,1.5,1.0,-14),
 ('mx_2356.mp3',0,0.34,2.62,-12),('mx_2356.mp3',0,0.34,2.8,-12),
 ('mx_1490.mp3',0,1.8,3.8,-9),
 ('bsb_1384.mp3',0.1,0.5,4.3,-12),('bsb_1384.mp3',1.52,0.5,4.62,-13),('bsb_1384.mp3',2.96,0.5,4.95,-13),
 ('mx_2356.mp3',0,0.34,4.3,-14),
 ('mx_3115.mp3',0,0.6,5.28,-8),
 ('mx_2364.mp3',0,0.6,5.45,-12),
 ('bsb_1385.mp3',0.1,0.5,5.6,-12),('bsb_1385.mp3',1.52,0.5,5.82,-13),('bsb_1385.mp3',2.98,0.5,6.05,-13),('bsb_1385.mp3',4.44,0.5,6.3,-14),
 ('mx_2299.mp3',0,1.1,6.86,-12),('mx_2356.mp3',0,0.34,6.86,-12),
 ('bsb_2205.mp3',0.2,1.6,7.82,-2),
 ('mx_2356.mp3',0,0.34,8.05,-12),
 ('mx_2364.mp3',0,0.6,9.15,-11),('bsb_2219.mp3',0.25,1.2,9.2,-10),
 ('bsb_1384.mp3',0.1,0.5,9.6,-12),('bsb_1384.mp3',1.52,0.5,9.82,-13),('bsb_1384.mp3',2.96,0.5,10.05,-13),('bsb_1384.mp3',4.38,0.5,10.3,-14),('bsb_1384.mp3',5.82,0.5,10.55,-14),
 ('mx_2356.mp3',0,0.34,9.5,-13),
 ('mx_3115.mp3',0,0.6,10.85,-11),
 ('mx_2605.mp3',0,1.5,11.1,-15),
 ('bsb_1385.mp3',0.1,0.5,12.62,-11),('mx_2633.mp3',0,2.2,12.72,-14),('mx_2356.mp3',0,0.34,12.45,-12),
 ('mx_1490.mp3',0,1.8,13.55,-12),
]
cmd=['ffmpeg','-v','error','-y']
f=[]
cmd+=['-i',os.environ.get('OVOZ','ovoz.wav')]           # 0 ovoz
cmd+=['-ss','2.0','-t',str(DUR+0.5),'-i',S+'mus_121.mp3']     # 1 musiqa
cmd+=['-ss','5','-t',str(DUR+0.5),'-i',S+'bsb_1289.mp3']      # 2 yomg'ir
for i,(fn,ss,du,at,db) in enumerate(ev):
    cmd+=['-ss',str(ss),'-t',str(du),'-i',S+fn]
f.append(f'[0:a]aresample=48000,aformat=channel_layouts=stereo,adelay=100|100,volume=1.0,apad=whole_dur={DUR}[v]')
f.append('[v]asplit=2[vo][vk]')
f.append(f'[1:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.4,afade=t=out:st={DUR-0.9}:d=0.9,volume=-21dB[m]')
f.append('[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[md]')
f.append(f'[2:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.3,afade=t=out:st={DUR-0.7}:d=0.7,volume=-10dB[r]')
lab=[]
for i,(fn,ss,du,at,db) in enumerate(ev):
    d=int(o2n(at)*1000)
    f.append(f'[{i+3}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st={max(du-0.08,0.01)}:d=0.08,adelay={d}|{d},volume={db}dB[e{i}]')
    lab.append(f'[e{i}]')
f.append('[vo][md][r]'+''.join(lab)+f'amix=inputs={3+len(ev)}:normalize=0:duration=longest,atrim=0:{DUR},loudnorm=I=-12.2:TP=-2.0:LRA=9,alimiter=limit=0.79:level=disabled[out]')
cmd+=['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-ac','2',os.environ.get('CHIQ','mix.wav')]
r=subprocess.run(cmd,capture_output=True,text=True); print(r.stderr[-2000:])
