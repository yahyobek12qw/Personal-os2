import subprocess
O='/home/claude/v15/ovoz/'; A='/home/claude/v15/aud/'; DUR=30.0
V=[('l0',0.30),('l1',2.80),('l2',6.40),('l3',8.85),('l4',11.80),('l5',14.55),('l6',18.35),('l7',21.40),('l8',25.35)]
SF=[('sfx_2958.mp3',9.75,-9),('sfx_788.mp3',9.86,-11),('sfx_498.mp3',14.4,-12),('sfx_1088.mp3',17.9,-13),('sfx_1143.mp3',20.7,-12),('sfx_1143.mp3',25.05,-16)]
for t in [2.62,4.57,11.57,14.37,21.17]: SF.append(('sfx_1492.mp3',t,-15))
for t in [0.25,0.8,1.2,2.8,3.6,5.0,6.55,7.45,8.75,11.7,11.85,13.0,14.5,15.0,18.25,18.3,19.4,21.4,22.6,22.8,26.6]: SF.append(('sfx_3005.mp3',t,-12))
inp=[];f=[];vl=[];sl=[];n=0
for nm,t in V:
    inp+=['-i',O+nm+'.wav']; f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={int(t*1000)}|{int(t*1000)}[v{n}]'); vl.append(f'[v{n}]'); n+=1
for fl,t,db in SF:
    inp+=['-i',A+fl]; f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={int(t*1000)}|{int(t*1000)}[s{n}]'); sl.append(f'[s{n}]'); n+=1
inp+=['-i',A+'sfx_2658.mp3']
f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start=3:duration={DUR},asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st={DUR-2}:d=2,volume=-27dB[wind]'); sl.append('[wind]'); n+=1
inp+=['-i',A+'sfx_492.mp3']
f.append(f'[{n}:a]atrim=start=0:duration={DUR},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.4,afade=t=out:st={DUR-2.5}:d=2.5,volume=-17dB[mus]')
f.append(''.join(vl)+f'amix=inputs={len(vl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[vox]')
f.append('[vox]asplit=2[vox1][vkey]')
f.append('[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350:makeup=1[musd]')
f.append(''.join(sl)+f'amix=inputs={len(sl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[fx]')
f.append('[vox1][fx][musd]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[out]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-c:a','pcm_s16le','audio.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','video_jim.mp4','-i','audio.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','kino-kadr-siri-01-30s.mp4'],check=True)
print('ok')
