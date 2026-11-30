# Teaching studio

Open **Admin → Ebooks → your ebook → Teaching**. The existing admin sign-in and shared-storage requirements still apply. Vercel editing needs the Supabase configuration described in EBOOK_CLOUD_SETUP.md; no new provider has been provisioned by this change.

1. Add a lesson to the current page. Start with the teacher–student–quiz-host example or replace it with your own explanation, worked example or recap.
2. Select each character's name, Kokoro voice and speed. Hear all 28 teaching auditions. Favorite voices are saved in this browser; **Save cast for this ebook** persists the reusable cast when you save the draft.
3. Write short dialogue lines. Enable a student checkpoint on a line to author a multiple-choice question, choose the correct answer and write feedback. These are formative practice questions, not recorded grades. Choose speakers, reorder lines and set thinking pauses. A useful sequence is hook, question, explanation, familiar example, student attempt, feedback and recap. All text is editable; no AI account is needed to write a lesson.
4. Generate each line using the local CPU queue, or import a matching MP3/WAV made on your computer. After a queued job completes, click **Use recording**. Import only recordings of the current script and chosen character: no automated transcription check is performed.
5. Save draft, preview the lesson, then publish the ebook. Students can launch it from its page or the reader toolbar. They can play, pause, replay, step between speakers and read the transcript.

Changing words, voice or speed marks affected recordings outdated. Changes to names and pauses do not require regeneration. Publishing requires current audio on every line. The previous published snapshot stays available while you edit. **Restore teaching lessons from published edition** copies that edition's lessons back into the draft; it is not an unlimited version-history system.

## Local CPU generation

From `/workspace/stoic` (or your own checkout root), first prepare Kokoro:

```sh
UV_CACHE_DIR=/tmp/uv-cache python voice/setup.py --engine kokoro --download-models
npm run dev
```

In a second terminal, using the same checkout and the same `LIBRARY_DATA_DIR` if configured:

```sh
node scripts/voice-worker.mjs
```

Keep both terminals running. The worker processes one queued line at a time. Jobs and results are stored in the local library database. It reuses completed recordings for identical words, voice and speed. Failed jobs can be queued again; on restart interrupted jobs become failed with an explanation. Ctrl+C stops after the current job. `--once` drains the current queue and exits. Only run one worker per checkout. No API credits are used. Per line limit: 1,000 characters; per lesson: 60 lines; browser upload limit: 20 MB.

## Vercel / import mode

Vercel does not run this Python model or the local queue. When shared cloud storage is configured, choose voices and edit scripts in the admin, generate on your own computer, and import the resulting MP3/WAV files. The exported project JSON can be rendered with:

```sh
node scripts/render-voice-pack.mjs --engine kokoro --project teaching-project.json --out .local/my-lesson
```

Upload the resulting files to their matching dialogue lines. Local generation tools are documented in voice/README.md. The local worker does not currently connect to a cloud-hosted admin or support multiple servers. Other engines remain blocked/unverified and are not offered as working generation choices.

## Current scope

Included: 28-voice auditions, favorites, cast per ebook, editable/reorderable multi-speaker dialogue, thinking pauses, optional multiple-choice checkpoints with feedback, cached CPU jobs, matching-audio import, draft/publication checks, published-edition restore, transcript player and page placement. Optional AI drafting, animated video production, scored quizzes for newly authored lessons, historical version archives and lesson-specific analytics are future work. The existing Cell City interactive quiz remains available.

Validation: schema/publication tests plus browser flow covering admin authentication, import, actual Kokoro CPU generation, cast persistence, attachment, publication, outdated audio rejection, student playback, pause and close. Tests use an isolated library database.

## AI drafting and captioned video production

The Teaching tab now includes **Draft a teaching script**, a review step and **Render captioned video on CPU**.

- **Load Biology example** loads a labelled AI-authored example prepared for this project. It does not call a provider or consume credits. Review it and choose **Add reviewed draft as a new lesson**. The finished 46-second example is at `/lessons/cell-membrane/index.html` and is attached to page 2 of the packaged Biology ebook.
- **Draft with connected AI** uses reference notes you paste. Provider output is validated, given fresh line IDs and presented for review; it never silently replaces the current lesson or publishes. Review scientific facts, analogies and pronunciation yourself.
- For a local, OpenAI-compatible model server (for example Ollama), set `TEACHING_AI_URL=http://127.0.0.1:11434/v1/chat/completions` and `TEACHING_AI_MODEL` to a model actually installed on your machine. No API key is required for loopback HTTP. A local model is NOT installed in this environment; blocked model downloads remain a prerequisite. This connector is contract-tested with simulated provider responses, not verified against a running local language model.
- For a hosted OpenAI-compatible provider, set `TEACHING_AI_URL` to its full HTTPS chat-completions endpoint, `TEACHING_AI_MODEL` to its supported model and `TEACHING_AI_KEY` securely. The provider must support JSON-object responses. A click may incur that provider's fees. No hosted key is configured here and no billable drafting request has been made. Never put a key in browser code or in a script export.

After narration is ready, render the video, keep `node scripts/voice-worker.mjs` running, and click **Attach video to this page** when it completes. Save and preview before publishing. The local worker creates an MP4 using your recorded voices, gently moving visual cards and burned-in captions. It does not create a human presenter or invent topic-specific diagrams. The supplied Biology example includes a deliberately authored cell diagram. Caption phrase timings are approximate; review them before publication. Video jobs are limited to 12 lines and six minutes and use the existing 20 MB upload cap.

CPU rendering needs ffmpeg/ffprobe with libx264 and libass, Pillow (included in `voice/requirements/kokoro.txt`), and DejaVu Sans at `/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf`. This renderer was tested on Linux. For Windows, use a suitable Linux/WSL setup; other operating systems need font-path configuration before video rendering.

To rebuild the supplied example from the repository root:

```sh
OMP_NUM_THREADS=4 .local/voice-envs/kokoro/bin/python scripts/build-video-example.py
```

The example's script is `voice/projects/membrane-example.json`; finished MP4, script and caption files are in `public/lessons/cell-membrane/`. Vercel can serve those files. It cannot host the CPU renderer or reach a model server running on your personal computer's loopback address. Hosted admin users can import finished videos through Editor → Video.

## Biology Listen & follow edition

The existing Biology reader has a **Listen & follow** control for its original 26-page PDF. It adds a separately authored teaching guide; it does not edit or remove anything in the PDF. The original copying/housekeeping instructions and contact footers are skipped in the recorded guide. Author credit and exercises remain in the book.

The guide uses three recorded Kokoro characters, automatically advances to the relevant page, highlights a related passage or diagram region, and displays diagram close-ups while those cues play. It is teaching-style explanation, not a verbatim audiobook or word-level forced alignment. Students can pause, seek to a narrated page, change speed, disable diagram close-ups and close narration. Manual navigation, opening another lesson and backgrounding the browser pause playback. There is no autoplay on opening the ebook.

The authored guide also avoids repeating an outdated vaccine statement on original page 25 and explains that hepatitis B vaccines and vaccines for some Ebola virus species exist. The printed source remains unchanged. This is educational explanation, not personal medical advice.

To regenerate the guide on CPU from the repository root:

```sh
UV_CACHE_DIR=/tmp/uv-cache python voice/setup.py --engine kokoro --download-models
OMP_NUM_THREADS=4 .local/voice-envs/kokoro/bin/python scripts/build-biology-read-along.py
```

The editable script is `voice/projects/biology-guide.json`. PyMuPDF extracts the actual PDF regions; Kokoro generates the speech; ffmpeg produces the MP3s. The build verifies that the PDF checksum is unchanged. Output is `public/ebooks/biology-read-along/manifest.json`, recorded MP3s and diagram crops. Publish those static files with the website; students need neither a model nor an API key.

This guide is tied to this specific Biology resource and source file ID. Replacing its PDF disables the launch until a new guide is authored and mapped to the replacement; it must not reuse coordinates from an unrelated PDF. Other books can still use the Teaching studio's per-page lessons. Generic read-along authoring for arbitrary uploads is not yet an admin feature.
