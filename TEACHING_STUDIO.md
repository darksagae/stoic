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
