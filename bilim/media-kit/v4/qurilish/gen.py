import soundfile as sf, numpy as np, json
from kokoro_onnx import Kokoro
k = Kokoro("/home/claude/tts_en/kokoro-v1.0.onnx", "/home/claude/tts_en/voices-v1.0.bin")
S = [("This downspout is quietly wrecking the house.", 0.3),
 ("One inch of rain on this roof is six hundred gallons.", 0.3),
 ("And all of it lands right here, at the foundation.", 0.4),
 ("The soil soaks it up, swells, and pushes on the wall.", 0.3),
 ("First, a hairline crack. Then, a wet basement.", 0.4),
 ("Check yours: washed-out soil under the spout is the first sign.", 0.45),
 ("The fix is simple. Add an extension, at least five feet out.", 0.35),
 ("Then slope the soil: six inches of drop over ten feet.", 0.35),
 ("Now the water runs away from the house.", 0.4),
 ("Five feet. Six inches. Dry basement.", 0.0)]
def trim(a, sr, th=0.012):
    i = np.where(np.abs(a) > th)[0]; return a[max(0, i[0] - int(0.02 * sr)): i[-1] + int(0.06 * sr)]
out = [np.zeros(int(0.3*24000), dtype=np.float32)]; t = 0.3; m = []
for txt, gap in S:
    a, sr = k.create(txt, voice="af_bella", speed=1.0, lang="en-us"); a = trim(a, sr).astype(np.float32); m.append([round(t, 2), round(t + len(a) / sr, 2)]); out += [a, np.zeros(int(gap * sr), dtype=np.float32)]; t += len(a) / sr + gap
sf.write("qg4/ovoz.wav", np.concatenate(out), sr); print(json.dumps(m), round(t,2))
