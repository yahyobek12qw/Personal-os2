import subprocess
O='/home/claude/v11/ovoz/'; A='/home/claude/v11/aud/'; DUR=28.6
V=[('u0',0.15),('e1',4.05),('e2',5.70),('u1',7.0),('e3',9.30),('e3b',11.15),('u2',13.35),('u3',15.15),('e4',16.20),('e5',17.85),('u4',19.20),('e6',21.85),('e7',23.25),('u5',24.45)]
SF=[('sfx_2356.mp3',4.02,-10),('sfx_950.mp3',5.62,-13),('sfx_2870.mp3',9.27,-10),('sfx_3115.mp3',14.9,-13),('sfx_2356.mp3',16.17,-10),('sfx_2356.mp3',17.82,-10),('sfx_2356.mp3',21.82,-10),('sfx_2356.mp3',23.22,-10),('sfx_3115.mp3',24.3,-13),('sfx_2354.mp3',24.5,-9)]
inp=[];f=[];vl=[];sl=[];n=0
for nm,t in V:
    inp+=['-i',O+nm+'.wav']; f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={int(t*1000)}|{int(t*1000)}[v{n}]'); vl.append(f'[v{n}]'); n+=1
for fl,t,db in SF:
    inp+=['-i',A+fl]; f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={int(t*1000)}|{int(t*1000)}[s{n}]'); sl.append(f'[s{n}]'); n+=1
inp+=['-i',A+'mus_24.mp3']
f.append(f'[{n}:a]atrim=start=2:duration={DUR},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.3,afade=t=out:st={DUR-1.5}:d=1.5,volume=-17dB[mus]')
f.append(''.join(vl)+f'amix=inputs={len(vl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[vox]')
f.append('[vox]asplit=2[vox1][vkey]')
f.append('[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350:makeup=1[musd]')
f.append(''.join(sl)+f'amix=inputs={len(sl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[fx]')
f.append('[vox1][fx][musd]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[out]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-c:a','pcm_s16le','audio.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','video_jim.mp4','-i','audio.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','ingliz-8dars-kafe-30s.mp4'],check=True)
print('ok')
