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

## Make your own audio without an assistant

After setup, run this from the repository root on your own Linux/macOS machine (Python 3.12 and `uv` required):

```sh
python voice/setup.py --engine kokoro --download-models
.local/voice-envs/kokoro/bin/python voice/make_audio.py --serve
```

The terminal prints the local address to open on that same machine. Choose one of 28 English voices, paste up to 12,000 characters, press **Create audio**, listen, and download the WAV. The first setup downloads approximately 340 MB of model/voice assets plus Python dependencies; later generation uses local files. CPU speed depends on your hardware. This is a local production tool; it is not hosted by Vercel and is not a public multi-user server. Stop with Ctrl+C. The tool binds only to loopback and rejects foreign browser origins.

For longer chapters, save plain UTF-8 text as `chapter.txt` and run:

```sh
.local/voice-envs/kokoro/bin/python voice/make_audio.py --text-file chapter.txt --voice af_heart --output chapter.wav
.local/voice-envs/kokoro/bin/python voice/make_audio.py --list
```

The terminal workflow splits long input into short chunks and writes audio incrementally. For teacher/learner conversations, make a separate file for each speaker, select a consistent voice for each, and combine clips in Audacity or another audio editor. The existing project renderer automates multi-role clips from `voice/projects/cell-city.json`. The local form makes one voice per recording; it does not currently edit dialogue timelines.

CPU audition results: all 28 English presets passed nonempty/finite waveform checks and produced playable WAVs. The installed voice bank contains 54 presets across languages; the other 26 have not been tested here. Do not describe speaker IDs in Dia/CSM or prompting variations as extra verified stock voices. Human-like quality and accent preference require listening. These are AI-generated voices, not human recordings.

## Teaching-style auditions for every English voice

```sh
OMP_NUM_THREADS=4 .local/voice-envs/kokoro/bin/python scripts/generate-teaching-auditions.py --out .local/teaching-auditions
```

This generates all 28 English presets with four rotating Biology teaching scripts: a hook, an everyday analogy, thinking pauses and a student challenge. It writes individual WAV/MP3 recordings, exact TXT scripts, timing/hash metadata, a self-contained listening/download gallery, and a ZIP alongside the output directory. No API credits are used. Questions and pacing come from the scripts and editing; Kokoro does not reliably provide fine-grained emotional acting from instructions. Listen to compare warmth, pronunciation, accent and expression before selecting the cast. The generator requires the Kokoro setup and ffmpeg/ffprobe. It regenerates all auditions when rerun.
