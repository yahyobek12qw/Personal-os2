import subprocess
O='/home/claude/v9/avto/ovoz/'; A='/home/claude/v9/avto/m/aud/'
DUR=28.7
ovoz=[(0,0.15),(1,2.95),(2,7.45),(3,9.35),(4,14.1),(5,16.5),(6,21.25),(7,24.7)]
# (fayl, boshlanish, fayl ichidagi offset, davomiylik yoki None, dB)
sfx=[('sfx_2300.mp3',0.0,1.95,None,-10),('sfx_1045.mp3',2.95,3.0,4.2,-9),('sfx_2870.mp3',7.14,0,None,-7),('sfx_772.mp3',6.76,0,None,-7),
     ('sfx_1490.mp3',8.54,0,None,-9),('sfx_1492.mp3',9.37,0,None,-9),('sfx_1490.mp3',15.64,0,None,-9),('sfx_1430.mp3',17.28,0,None,-3),
     ('sfx_950.mp3',17.98,0,None,-12),('sfx_1492.mp3',19.97,0,None,-9),('sfx_952.mp3',20.95,0,None,-8),('sfx_2300.mp3',22.96,0,None,-11)]
inp=[]; f=[]; n=0; vl=[]; sl=[]
for i,t in ovoz:
    inp+=['-i',O+f'l{i}.wav']; f.append(f'[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1.0,adelay={int(t*1000)}|{int(t*1000)}[v{n}]'); vl.append(f'[v{n}]'); n+=1
for fl,t,off,d,db in sfx:
    inp+=['-i',A+fl]; tr=f'atrim=start={off}'+(f':duration={d}' if d else '')+',asetpts=PTS-STARTPTS'
    fade=f',afade=t=out:st={max(0,d-0.3)}:d=0.3' if d else ''
    f.append(f'[{n}:a]{tr}{fade},aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={int(t*1000)}|{int(t*1000)}[s{n}]'); sl.append(f'[s{n}]'); n+=1
inp+=['-i',A+'mus_403.mp3']; m=n
f.append(f'[{m}:a]atrim=start=20:duration={DUR},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.25,afade=t=out:st={DUR-1.6}:d=1.6,volume=-15dB[mus]')
f.append(''.join(vl)+f'amix=inputs={len(vl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[vox]')
f.append('[vox]asplit=2[vox1][vkey]')
f.append('[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350:makeup=1[musd]')
f.append(''.join(sl)+f'amix=inputs={len(sl)}:normalize=0:duration=longest,apad=whole_dur={DUR},atrim=duration={DUR}[fx]')
f.append('[vox1][fx][musd]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false[out]')
cmd=['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','-c:a','pcm_s16le','/home/claude/v9/avto/v/audio.wav']
subprocess.run(cmd,check=True); print('audio ok')
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/home/claude/v9/avto/v/video_jim.mp4','-i','/home/claude/v9/avto/v/audio.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','/home/claude/v9/avto/v/avtomobil-yhq-test-01.mp4'],check=True); print('mux ok')
