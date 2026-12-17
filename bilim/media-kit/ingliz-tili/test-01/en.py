import numpy as np, soundfile as sf, json
from kokoro_onnx import Kokoro
k = Kokoro("/home/claude/tts_en/kokoro-v1.0.onnx", "/home/claude/tts_en/voices-v1.0.bin")
L = [("e1","af_heart",1.0,"Hi! What can I get you?"),("e2","am_michael",1.0,"I want coffee."),
     ("e3","am_michael",0.95,"I'd like a coffee, please."),("e3b","am_michael",0.78,"I'd like a coffee, please."),
     ("e4","am_michael",0.95,"Can I get a latte?"),("e5","af_heart",1.0,"For here or to go?"),
     ("e6","am_michael",0.95,"To go, please."),("e7","af_heart",1.0,"Here you go!")]
out=[]
for n,v,s,t in L:
    a,sr=k.create(t,voice=v,speed=s,lang="en-us"); a=a.astype(np.float32)
    idx=np.where(np.abs(a)>0.01)[0]; a=a[max(0,idx[0]-400):idx[-1]+800]
    f=int(sr*.01); a[:f]*=np.linspace(0,1,f); a[-f:]*=np.linspace(1,0,f)
    sf.write(n+".wav",a,sr); out.append((n,round(len(a)/sr,2),t)); 
for o in out: print(o)
