"""Prepare original short narration locally using the CC0 Denis voice dataset."""
import json, pathlib, wave, subprocess, sys
from piper import PiperVoice
from piper.config import SynthesisConfig

root = pathlib.Path(__file__).resolve().parents[1]
lines = json.loads((root / 'src/lines.json').read_text())
voice = PiperVoice.load('/tmp/bip-voices/denis.onnx')
for key, line in lines.items():
    if len(sys.argv)>1 and key not in sys.argv[1:]:
        continue
    raw = pathlib.Path('/tmp/bip-voices') / f'{key}.wav'
    with wave.open(str(raw), 'wb') as wav:
        voice.synthesize_wav(line['text'], wav, syn_config=SynthesisConfig(length_scale=1.08, noise_scale=.6, noise_w_scale=.7))
    # Distinct, gentle toy voices; preserve speaking speed after pitch shifting.
    ratio = 1.16 if line['who'] == 'plyukh' else 1.31
    filt = f'asetrate=22050*{ratio},aresample=44100,atempo={1/ratio},highpass=f=80,loudnorm=I=-18:TP=-2:LRA=7'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(raw),'-af',filt,'-codec:a','libmp3lame','-q:a','3',str(root/'public/audio'/f'{key}.mp3')],check=True)
    print(f'{key}: prepared', flush=True)
