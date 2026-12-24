"""Experimental MMS Tajik voice test for Barscha.

Generates one take per approved expression script using
facebook/mms-tts-tjk (single-speaker VITS model).

Outputs per expression into apps/academy/brand/voice/test/:
    barscha-<name>.wav  master (model sampling rate, 16kHz mono)
    barscha-<name>.ogg  web test (Vorbis)
    barscha-<name>.mp3  web test (MP3)

Run from repo root:
    venv\\Scripts\\python.exe apps\\academy\\brand\\mascot\\tools\\voice_test.py
"""
import os
import torch
import soundfile as sf
from transformers import VitsModel, AutoTokenizer

MODEL = "facebook/mms-tts-tgk"  # ISO 639-3 code for Tajik
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "voice", "test")
SEED = 42
# VITS stochastic params: lower noise => cleaner/slower delivery,
# speaking_rate < 1 slows down slightly for a calmer teacher tone.
SPEAKING_RATE = 0.95
NOISE_SCALE = 0.45
NOISE_SCALE_DURATION = 0.6

SCRIPTS = {
    "happy": "Салом, дӯсти азиз! Ба олами дониш хуш омадӣ!",
    "thinking": "Биё, якҷоя фикр мекунем!",
    "encouraging": "Ту метавонӣ! Ба худ бовар дошта бош!",
    "victory": "Офарин! Ту ғолиб шудӣ!",
    "reward": "Табрик! Ин мукофот барои кӯшиши туст!",
    "resting": "Каме истироҳат кун. Баъд боз дониш меомӯзем!",
}


def main():
    os.makedirs(OUT, exist_ok=True)
    tok = AutoTokenizer.from_pretrained(MODEL)
    model = VitsModel.from_pretrained(MODEL)
    sr = model.config.sampling_rate
    print("sampling_rate:", sr)

    for name, text in SCRIPTS.items():
        torch.manual_seed(SEED)
        inputs = tok(text, return_tensors="pt")
        with torch.no_grad():
            try:
                wav = model(
                    **inputs,
                    speaking_rate=SPEAKING_RATE,
                    noise_scale=NOISE_SCALE,
                    noise_scale_duration=NOISE_SCALE_DURATION,
                ).waveform
            except TypeError:
                wav = model(**inputs).waveform
        audio = wav.squeeze().cpu().numpy()
        base = os.path.join(OUT, f"barscha-{name}")
        sf.write(base + ".wav", audio, sr, subtype="PCM_16")
        sf.write(base + ".ogg", audio, sr, format="OGG", subtype="VORBIS")
        try:
            sf.write(base + ".mp3", audio, sr, format="MP3")
        except Exception as e:
            print(name, "mp3 skipped:", e)
        print(f"{name}: {len(audio)/sr:.2f}s  tokens={inputs['input_ids'].shape[1]}")


if __name__ == "__main__":
    main()
