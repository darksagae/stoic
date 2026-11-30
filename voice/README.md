# Recorded character voices

Cell City ships 33 prerecorded Kokoro cues (teacher `af_heart`, learner `am_puck`, quiz host `bf_emma`). The manifest records engine, voice, text, duration and audio SHA256. The browser plays finished MP3 files with captions; no API keys or inference services are exposed to students.

## Tested CPU workflow

From the repository root, with Python 3.12, uv and ffmpeg available:

```sh
UV_CACHE_DIR=/tmp/uv-cache python voice/setup.py --engine kokoro --download-models
node scripts/render-voice-pack.mjs --status
node scripts/render-voice-pack.mjs --engine kokoro --project voice/projects/cell-city.json --out .local/voice-output/cell-city
```

Model downloads are checksum verified. Models and isolated environments stay in ignored `.local/`; never commit them. Rendering uses local weights, caches completed segments and never silently substitutes engines. Rendering is an offline production operation, not a Vercel request handler. Publishing new recordings requires copying their MP3s and manifest to `public/lessons/inside-a-cell/audio/` and redeploying.

## Other adapters: implemented, not inference-tested

Qwen3-TTS and Parler-TTS need their isolated runtimes and Hugging Face checkpoints. Dia2 and Sesame CSM additionally require a CUDA worker. CSM/Llama require acceptance of their gated model terms; Dia2 requires tokenizer/codec/Whisper assets. Reference clips must be recordings you have permission to use. Preserve CSM's watermark. Review upstream licenses before commercial use.

```sh
python voice/setup.py --engine qwen --download-models
python voice/setup.py --engine parler --download-models
python voice/setup.py --engine dia2 --device cuda --download-models
python voice/setup.py --engine csm --device cuda --download-models
node scripts/render-voice-pack.mjs --engine all --project voice/projects/audition.json --out .local/voice-auditions
```

The two-role audition supports Dia2. The three-role Cell City project needs `--roles teacher,student` when rendering Dia2. Other engines can render all three roles. `--require-all` returns failure if any engine is unavailable; otherwise `engine-results.json` explicitly reports blocked engines. HF downloads were blocked in the tested environment and no GPU was available: only Kokoro synthesis is verified. No paid services are started by these scripts. This is an adapter and audition workflow, not an automatic five-engine mixer.

## Playback

Open the Biology ebook and select **Play cell lesson**, then **Watch the quick explanation**. Teacher and learner alternate; the quiz host presents challenges. Tour advances when the recordings finish. Voice toggle, pause, page navigation and closing the lesson cancel playback. `public/lessons/inside-a-cell/voices.html` contains the three auditions and honest engine availability labels.
