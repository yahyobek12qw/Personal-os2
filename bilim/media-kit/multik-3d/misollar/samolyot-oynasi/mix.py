import subprocess
S='/home/claude/snd/'; D=38.6
ev=[('bsb_2414.mp3',0.45,0.5,0.05,-8),('mx_2356.mp3',0,0.34,0.35,-11),('mx_2356.mp3',0,0.34,2.6,-12),('mx_1490.mp3',0,1.8,3.0,-12),
('mx_2356.mp3',0,0.34,5.4,-12),('mx_2605.mp3',0,1.5,6.5,-13),('mx_1490.mp3',0,1.8,7.3,-10),('mx_2605.mp3',0,1.5,8.0,-14),
('mx_2356.mp3',0,0.34,10.4,-12),('mx_2356.mp3',0,0.34,10.9,-13),('bsb_2219.mp3',0.25,1.4,12.9,-15),('mx_2356.mp3',0,0.34,14.2,-12),('mx_2356.mp3',0,0.34,15.3,-13),
('mx_2364.mp3',0,0.6,16.7,-11),('mx_3115.mp3',0,0.6,18.15,-10),('mx_2356.mp3',0,0.34,19.2,-12),('mx_2364.mp3',0,0.6,19.95,-11),('bsb_2205.mp3',0.2,1.2,20.2,-9),
('mx_2364.mp3',0,0.6,22.6,-11),('bsb_2219.mp3',0.25,1.5,23.1,-11),('mx_2356.mp3',0,0.34,24.2,-12),('mx_2633.mp3',0,2.2,25.4,-14),('mx_2356.mp3',0,0.34,27.15,-12),
('mx_1490.mp3',0,1.8,29.0,-11),('bsb_2205.mp3',0.2,0.9,29.9,-11),('bsb_2219.mp3',0.25,1.4,30.6,-13),('mx_2633.mp3',0,2.2,32.0,-13),('mx_2356.mp3',0,0.34,34.3,-11),
('mx_2605.mp3',0,1.5,36.9,-15),('mx_2356.mp3',0,0.34,37.3,-12)]
cmd=['ffmpeg','-v','error','-y','-i','/home/claude/win/ovoz.wav','-ss','2.0','-t',str(D),'-i',S+'mus_121.mp3','-f','lavfi','-t',str(D),'-i','anoisesrc=color=brown:amplitude=0.6:seed=3']
for fn,ss,du,at,db in ev: cmd+=['-ss',str(ss),'-t',str(du),'-i',S+fn]
f=[f'[0:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={D}[v]','[v]asplit=2[vo][vk]',
 f'[1:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.4,afade=t=out:st={D-1.1}:d=1.0,volume=-21dB[m]',
 '[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[md]',
 f'[2:a]aresample=48000,aformat=channel_layouts=stereo,lowpass=f=180,lowpass=f=180,afade=t=in:d=0.6,afade=t=out:st={D-1.0}:d=0.9,volume=-14dB[hum]']
lab=[]
for i,(fn,ss,du,at,db) in enumerate(ev):
    d=int(at*1000)
    f.append(f'[{i+3}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st={max(du-0.08,0.01)}:d=0.08,adelay={d}|{d},volume={db}dB[e{i}]'); lab.append(f'[e{i}]')
f.append('[vo][md][hum]'+''.join(lab)+f'amix=inputs={3+len(ev)}:normalize=0:duration=longest,atrim=0:{D},loudnorm=I=-12.4:TP=-2.0:LRA=9,alimiter=limit=0.79:level=disabled[out]')
cmd+=['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-ac','2','/home/claude/win/mix.wav']
r=subprocess.run(cmd,capture_output=True,text=True); print(r.stderr[-1500:])
