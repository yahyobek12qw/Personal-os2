import subprocess
O='/home/claude/v13/ovoz/'; A='/home/claude/v13/aud/'; DUR=30.0
V=[('q1',0.35),('q2',2.30),('q3',4.60),('q4',8.55),('q5',12.40),('q6',14.30),('q7',18.30),('q8',22.70),('q9',25.30)]
# fayl, boshlanish, dB, [davomiylik, fayl ichidan boshlash]
SF=[('sfx_3126.mp3',4.45,-17,3.95,5),('sfx_3126.mp3',12.2,-15,1.95,12)]
for t in [2.17,4.42,8.37,10.22,14.12,18.12,22.42,25.02]: SF.append(('sfx_1490.mp3' if t not in (2.17,10.22,22.42) else 'sfx_1492.mp3',t,-15))
SF.append(('sfx_1489.mp3',12.15,-13))
for t in [0.3,0.9,2.85,4.75,5.6,6.9,9.15,10.45,12.4,12.85,15.75,18.9,22.7,23.05,23.65,25.35,25.5,25.75,26.0]: SF.append(('sfx_3005.mp3',t,-11))
SF.append(('sfx_1311.mp3',15.3,-17))
inp=[];f=[];vl=[];sl=[];n=0
for nm,t in V:
    inp+=['-i',O+nm+'.wav']; f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={int(t*1000)}|{int(t*1000)}[v{n}]'); vl.append(f'[v{n}]'); n+=1
for e in SF:
    fl,t,db=e[:3]; inp+=['-i',A+fl]; ch=f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,'
    if len(e)>3: d,ss=e[3],e[4]; ch+=f'atrim=start={ss}:duration={d},asetpts=PTS-STARTPTS,afade=t=in:d=0.25,afade=t=out:st={d-0.4}:d=0.4,'
    f.append(ch+f'volume={db}dB,adelay={int(t*1000)}|{int(t*1000)}[s{n}]'); sl.append(f'[s{n}]'); n+=1
inp+=['-stream_loop','2','-i',A+'sfx_2393.mp3']
f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=duration={DUR},asetpts=PTS-STARTPTS,afade=t=in:d=0.4,afade=t=out:st={DUR-2}:d=2,volume=-24dB[rain]'); sl.append('[rain]'); n+=1
inp+=['-i',A+'mus_281.mp3']
f.append(f'[{n}:a]atrim=start=0:duration={DUR},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.5,afade=t=out:st={DUR-2}:d=2,volume=-18dB[mus]')
f.append(''.join(vl)+f'amix=inputs={len(vl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[vox]')
f.append('[vox]asplit=2[vox1][vkey]')
f.append('[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350:makeup=1[musd]')
f.append(''.join(sl)+f'amix=inputs={len(sl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[fx]')
f.append('[vox1][fx][musd]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[out]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-c:a','pcm_s16le','audio.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','video_jim.mp4','-i','audio.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','qurilish-global-downspout-30s.mp4'],check=True)
print('ok')
