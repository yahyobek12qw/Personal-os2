import subprocess
A='/home/claude/v10/aud/'; DUR=10.0
sfx=[('sfx_2998.mp3',0.10,0,None,-8),('sfx_2299.mp3',0.70,0,None,-6),('sfx_1382.mp3',0.62,0,None,-6),('sfx_3115.mp3',1.25,0,None,-12),
     ('sfx_2998.mp3',3.20,0,None,-8),('sfx_1530.mp3',3.79,0,None,-6),('sfx_1579.mp3',4.70,0.5,2.2,-16),('sfx_1382.mp3',4.80,0,None,-6),
     ('sfx_2998.mp3',6.40,0,None,-8),('sfx_1530.mp3',7.00,0,None,-6),('sfx_1365.mp3',7.33,0,None,-7),('sfx_1382.mp3',8.43,0,None,-6),
     ('sfx_1368.mp3',8.75,0,None,-7),('sfx_2299.mp3',9.21,0,None,-9)]
inp=['-i','/home/claude/v10/ovoz/ovoz.wav']; f=['[0:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=10,atrim=duration=10[vox]']; sl=[]; n=1
for fl,t,off,d,db in sfx:
    inp+=['-i',A+fl]; tr=f'atrim=start={off}'+(f':duration={d}' if d else '')+',asetpts=PTS-STARTPTS'
    fade=f',afade=t=in:st=0:d=0.3,afade=t=out:st={max(0,d-0.5)}:d=0.5' if d else ''
    f.append(f'[{n}:a]{tr}{fade},aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={int(t*1000)}|{int(t*1000)}[s{n}]'); sl.append(f'[s{n}]'); n+=1
inp+=['-i',A+'mus_526.mp3']; m=n
f.append(f'[{m}:a]atrim=start=10:duration={DUR},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.15,afade=t=out:st=9.2:d=0.8,volume=-17dB[mus]')
f.append('[vox]asplit=2[vox1][vkey]')
f.append('[mus][vkey]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=300:makeup=1[musd]')
f.append(''.join(sl)+f'amix=inputs={len(sl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[fx]')
f.append('[vox1][fx][musd]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[out]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-c:a','pcm_s16le','audio.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','video_jim.mp4','-i','audio.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','inkframe-corrigan-10s.mp4'],check=True)
print('ok')
