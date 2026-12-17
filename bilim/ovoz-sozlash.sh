#!/usr/bin/env bash
# Studiya: Navoiy TTS (o'zbekcha, hissiyotli, klon) — agent serverida CPU'da o'rnatish.
# Sinalgan: 2026-11-16, Python 3.13, 2 CPU, 7 GB RAM. Vaqt: ~3–5 daqiqa (pip) + ~30 s (6.5 GB model).
# Ishlatish: bash ovoz-sozlash.sh /home/claude/tts   →  keyin: python3 /home/claude/tts/ovoz-navoiy.py --help
set -euo pipefail
D="${1:-/home/claude/tts}"; mkdir -p "$D"; cd "$D"
if [ ! -d CosyVoice ]; then
  git clone -q --depth 1 https://github.com/FunAudioLLM/CosyVoice.git
  (cd CosyVoice && git fetch -q --depth 1 origin 074ca6dc9e80a2f424f1f74b48bdd7d3fea531cc && git checkout -q FETCH_HEAD)
  git clone -q --depth 1 https://github.com/shivammehta25/Matcha-TTS.git CosyVoice/third_party/Matcha-TTS
fi
python3 -c "import torch" 2>/dev/null || pip install -q --break-system-packages torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -q --break-system-packages "transformers==4.51.3" "huggingface_hub==0.36.2" hyperpyyaml conformer==0.3.2 diffusers==0.29.0 \
  hydra-core==1.3.2 inflect lightning==2.2.4 librosa omegaconf onnxruntime openai-whisper soundfile wget x-transformers==2.11.24 \
  modelscope pyworld einops "numpy<2.3" gdown matplotlib pyarrow rich tqdm >/dev/null 2>&1 || true
python3 - "$D" <<'PY'
import sys
from huggingface_hub import snapshot_download, hf_hub_download
d = sys.argv[1]
snapshot_download("FunAudioLLM/CosyVoice2-0.5B", revision="eec1ae6c79877dbd9379285cf8789c9e0879293d", local_dir=f"{d}/CosyVoice2-0.5B")
for f in ["emotion_600h_joint.pt", "emotions_40h.json", "demo/warm_agent.wav"]:
    hf_hub_download("aisha-org/navoiy-tts", f, local_dir=f"{d}/navoiy")
print("Navoiy TTS tayyor")
PY
