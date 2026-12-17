import numpy as np, soundfile as sf, sys
from kokoro_onnx import Kokoro
k = Kokoro("/home/claude/tts_en/kokoro-v1.0.onnx", "/home/claude/tts_en/voices-v1.0.bin")
L=[("q1","Where does this water go?"),("q2","Right at the foundation."),
("q3","When the barrel overflows, the soil against the wall gets soaked."),
("q4","Wet soil pushes on the wall, and seeps through any crack."),
("q5","The fix is cheap."),("q6","Add an extension, so water lands at least five feet away."),
("q7","Then check the slope: six inches of drop in the first ten feet."),
("q8","Codes vary, so check yours."),("q9","Save this before the next storm.")]
tot=0
for n,t in L:
    a,sr=k.create(t,voice="am_onyx",speed=0.95,lang="en-us"); a=a.astype(np.float32)
    idx=np.where(np.abs(a)>0.01)[0]; a=a[max(0,idx[0]-400):idx[-1]+800]
    f=int(sr*.01); a[:f]*=np.linspace(0,1,f); a[-f:]*=np.linspace(1,0,f)
    sf.write(n+".wav",a,sr); d=len(a)/sr; tot+=d; print(n,round(d,2),t)
print('jami',round(tot,2))
