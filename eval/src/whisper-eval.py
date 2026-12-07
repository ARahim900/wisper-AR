"""Runs the Whisper large-v3-turbo model over the test recordings.

This is the model the iPhone app would run on-device. Here it runs on a
computer, so the text is a close guide to what the phone would produce
(the phone uses a compressed copy) and the timings mean nothing for the
phone.

Three settings are tried, because they are the three ways the app could
call the model:
  whisper-auto     the model guesses the language
  whisper-ar       the model is told the speech is Arabic
  whisper-ar-hint  Arabic, plus the dictionary terms given as a hint

Audio files are named by clip number (11.wav ... 18.wav), or all.wav for
one unsplit recording. They must be 16 kHz mono WAV:
  ffmpeg -i recording.m4a -ar 16000 -ac 1 11.wav
Only text is written: one JSON file per setting, in the same shape as
dictated.json.

  python whisper-eval.py --audio=DIR --out=DIR --dictionary=../dictionary.json
  python whisper-eval.py ... --model=large-v3     (the larger, slower model)

Needs the faster-whisper package (pip install faster-whisper).
"""

import argparse
import json
import pathlib
import time
import wave

import numpy as np
from faster_whisper import WhisperModel

SETTINGS = [
    ("whisper-auto", None, False),
    ("whisper-ar", "ar", False),
    ("whisper-ar-hint", "ar", True),
]


def hint_text(dictionary_file: pathlib.Path) -> str:
    """A short Arabic sentence that lists the English terms to expect."""
    raw = json.loads(dictionary_file.read_text(encoding="utf-8"))
    terms = raw["terms"] if isinstance(raw, dict) else raw
    return "الكلام بالعربي مع مصطلحات إنجليزية مثل: " + ", ".join(terms) + "."


def load_wav(file: pathlib.Path) -> np.ndarray:
    """Reads a 16 kHz mono 16-bit WAV as the float samples Whisper expects."""
    with wave.open(str(file), "rb") as wav:
        if (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) != (16000, 1, 2):
            raise SystemExit(f"{file.name} must be 16 kHz mono 16-bit WAV")
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype=np.int16)
    return samples.astype(np.float32) / 32768.0


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio", required=True, type=pathlib.Path)
    parser.add_argument("--out", required=True, type=pathlib.Path)
    parser.add_argument("--dictionary", required=True, type=pathlib.Path)
    parser.add_argument("--model", default="turbo", help="turbo (default) or large-v3")
    args = parser.parse_args()

    files = sorted(p for p in args.audio.iterdir() if p.suffix.lower() == ".wav")
    if not files:
        raise SystemExit(f"No WAV files in {args.audio}")
    audio_by_file = {p: load_wav(p) for p in files}

    hint = hint_text(args.dictionary)
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    prefix = "whisper" if args.model == "turbo" else f"whisper-{args.model}"
    args.out.mkdir(parents=True, exist_ok=True)

    for name, language, use_hint in SETTINGS:
        texts: dict[str, str] = {}
        for audio in files:
            started = time.time()
            segments, info = model.transcribe(
                audio_by_file[audio],
                language=language,
                initial_prompt=hint if use_hint else None,
                beam_size=5,
                condition_on_previous_text=False,
            )
            text = " ".join(segment.text.strip() for segment in segments).strip()
            texts[audio.stem] = text
            print(f"{name:16} {audio.stem:4} language={info.language} {time.time() - started:5.1f}s  {text[:70]}")
        target = args.out / f"{name.replace('whisper', prefix, 1)}.json"
        target.write_text(json.dumps(texts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {target}")


if __name__ == "__main__":
    main()
