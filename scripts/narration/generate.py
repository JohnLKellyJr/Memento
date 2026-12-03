"""Voices every line from lines.json with Kokoro (free, open source, Apache 2.0) into audio/<voice>/<id>.mp3."""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro import KPipeline

lines = json.load(open(sys.argv[1]))
out = sys.argv[2]
VOICES = [  # id, lang code, label shown in the app
    ("af_heart", "a", "Heart (US)"),
    ("bf_emma", "b", "Emma (UK)"),
    ("am_michael", "a", "Michael (US)"),
    ("bm_george", "b", "George (UK)"),
]
SPEED = 0.88  # a little slower than normal speech, for a calm session
pipes = {}
for vid, lang, _ in VOICES:
    pipe = pipes.setdefault(lang, KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M"))
    d = os.path.join(out, vid)
    os.makedirs(d, exist_ok=True)
    keep = set()
    for L in lines:
        path = os.path.join(d, L["id"] + ".mp3")
        keep.add(L["id"] + ".mp3")
        if os.path.exists(path):
            continue
        chunks = [a.numpy() if hasattr(a, "numpy") else np.asarray(a) for _, _, a in pipe(L["text"], voice=vid, speed=SPEED)]
        wav = np.concatenate(chunks)
        with tempfile.NamedTemporaryFile(suffix=".wav") as t:
            sf.write(t.name, wav, 24000)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", t.name, "-ac", "1", "-b:a", "64k", path], check=True)
        print(vid, L["id"], L["text"])
    for f in os.listdir(d):  # remove lines that no longer exist
        if f not in keep:
            os.remove(os.path.join(d, f))

json.dump({"voices": [{"id": v, "label": l} for v, _, l in VOICES], "lines": {L["text"]: L["id"] for L in lines}},
          open(os.path.join(out, "index.json"), "w"), indent=1)
