"use client";
import { useEffect, useRef, useState } from "react";
import {
  CAST,
  VOICES,
  ROLES,
  lineKey,
  videoKey,
  readyLine,
  starterLesson,
} from "@/lib/library/teaching";
import TeachingPlayer from "./TeachingPlayer";
async function api(url, options) {
  const r = await fetch(url, options),
    d = await r.json();
  if (!r.ok) throw Error(d.error || "Action failed");
  return d;
}
export default function TeachingStudio({
  id,
  config,
  patch,
  page,
  onRecord,
  published,
}) {
  const lessons = config.overlays.filter((o) => o.kind === "teaching");
  const [selected, setSelected] = useState(""),
    [jobs, setJobs] = useState([]),
    [available, setAvailable] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(false),
    [audition, setAudition] = useState(""),
    [favorites, setFavorites] = useState([]),
    [draftAvailable, setDraftAvailable] = useState(false),
    [draftLocal, setDraftLocal] = useState(false),
    [draftTitle, setDraftTitle] = useState("Cell biology"),
    [source, setSource] = useState(""),
    [candidate, setCandidate] = useState(null);
  const audio = useRef(null);
  const item = lessons.find((l) => l.id === selected) || lessons[0],
    lesson = item?.teaching;
  useEffect(() => {
    api("/api/library/admin/drafting")
      .then((s) => {
        setDraftAvailable(s.available);
        setDraftLocal(s.local);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    try {
      setFavorites(
        JSON.parse(
          localStorage.getItem("stoic-voice-favorites") || "[]",
        ).filter((v) => VOICES.includes(v)),
      );
    } catch {}
  }, []);
  useEffect(() => {
    let live = true;
    async function poll() {
      try {
        const d = await api(`/api/library/admin/ebooks/${id}/voices`);
        if (live) {
          setJobs(d.jobs);
          setAvailable(d.available);
        }
      } catch (e) {
        if (live) setError(e.message);
      }
    }
    poll();
    const t = setInterval(poll, 2500);
    return () => {
      live = false;
      clearInterval(t);
      audio.current?.pause();
    };
  }, [id]);
  function applyCandidate() {
    const teaching = {
      ...candidate,
      cast: structuredClone(config.teachingCast || candidate.cast),
      lines: candidate.lines.map((l) => ({
        ...l,
        id: crypto.randomUUID(),
        assetId: "",
        audioKey: "",
      })),
    };
    const o = {
      id: crypto.randomUUID(),
      kind: "teaching",
      label: teaching.title,
      page,
      x: 5,
      y: 1,
      width: 90,
      height: 9,
      text: "",
      url: "",
      assetId: "",
      linkUrl: "",
      teaching,
    };
    patch({ overlays: [...config.overlays, o] });
    setSelected(o.id);
    setCandidate(null);
    setMessage(
      "Draft added. Review the facts and wording before generating audio.",
    );
  }
  async function queueVideo() {
    const job = await api(`/api/library/admin/ebooks/${id}/voices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "video", lesson }),
    });
    setJobs((old) => [job, ...old.filter((j) => j.id !== job.id)]);
    setMessage("Video job " + job.state + ". Keep the CPU worker running.");
  }
  function update(next) {
    patch({
      overlays: config.overlays.map((o) =>
        o.id === item.id ? { ...o, label: next.title, teaching: next } : o,
      ),
    });
  }
  function linePatch(lineId, p) {
    update({
      ...lesson,
      lines: lesson.lines.map((l) => (l.id === lineId ? { ...l, ...p } : l)),
    });
  }
  async function action(fn) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function add() {
    const teaching = starterLesson();
    teaching.cast = structuredClone(
      config.teachingCast || lessons.at(-1)?.teaching.cast || CAST,
    );
    const o = {
      id: crypto.randomUUID(),
      kind: "teaching",
      label: teaching.title,
      page,
      x: 5,
      y: 1,
      width: 90,
      height: 9,
      text: "",
      url: "",
      assetId: "",
      linkUrl: "",
      teaching,
    };
    patch({ overlays: [...config.overlays, o] });
    setSelected(o.id);
  }
  async function queue(line) {
    const j = await api(`/api/library/admin/ebooks/${id}/voices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lesson, lineId: line.id }),
    });
    setJobs((old) => [j, ...old.filter((x) => x.id !== j.id)]);
    setMessage(
      j.state === "complete"
        ? "Cached recording ready. Select Use recording."
        : "Queued. Keep the CPU worker terminal running.",
    );
  }
  async function upload(line, file) {
    if (!file) return;
    const f = new FormData();
    f.set("file", file);
    f.set("kind", "audio");
    const d = await api(`/api/library/admin/ebooks/${id}/upload`, {
      method: "POST",
      body: f,
    });
    if (d.record) onRecord(d.record);
    linePatch(line.id, {
      assetId: d.file.id,
      audioKey: lineKey(line, lesson.cast),
    });
    setMessage(
      "Recording imported for this script. Save the draft to retain it.",
    );
  }
  async function auditionVoice(voice) {
    audio.current?.pause();
    audio.current = new Audio("/voice-auditions/" + voice + ".mp3");
    await audio.current.play();
    setAudition(voice);
  }

  return (
    <div className="teaching-studio">
      <header>
        <h2>Teaching studio</h2>
        <p>
          Create a conversation, choose a consistent cast, and attach the lesson
          to an ebook page.
        </p>
        <button onClick={add}>+ New teaching lesson on page {page}</button>{" "}
        <a href="/voice-auditions/index.html" target="_blank" rel="noopener">
          Hear all 28 teaching voices ↗
        </a>
      </header>
      {error && (
        <p role="alert" className="ebook-error">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <p className="teaching-info">
        {available
          ? "CPU queue available. Run node scripts/voice-worker.mjs beside this local admin."
          : "Import mode: generate on your computer and upload MP3 or WAV. Vercel does not run speech models."}{" "}
        All voices listed here are Kokoro; other engines remain unavailable
        until tested.
      </p>
      {lessons.length > 0 && (
        <label>
          Lesson{" "}
          <select value={item.id} onChange={(e) => setSelected(e.target.value)}>
            {lessons.map((o) => (
              <option key={o.id} value={o.id}>
                {o.teaching.title} · page {o.page}
              </option>
            ))}
          </select>
        </label>
      )}
      <section className="teaching-line">
        <h3>Draft a teaching script</h3>
        <p>
          {draftAvailable
            ? draftLocal
              ? "Connected local AI model. No provider API credits used."
              : "Connected AI drafting provider. A request may use your provider credits."
            : "No AI drafting provider connected. Manual writing and the labelled example work without one."}
        </p>
        <label>
          Draft topic
          <input
            value={draftTitle}
            maxLength={120}
            onChange={(e) => setDraftTitle(e.target.value)}
          />
        </label>
        <label>
          Reference notes for the draft
          <textarea
            value={source}
            maxLength={12000}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Paste the specific notes this explanation should teach."
          />
        </label>
        <button
          disabled={busy || !draftAvailable || source.trim().length < 40}
          onClick={() =>
            action(async () => {
              const d = await api("/api/library/admin/drafting", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title: draftTitle, source }),
              });
              setCandidate(d.lesson);
            })
          }
        >
          Draft with connected AI
        </button>
        <button
          disabled={busy}
          onClick={() =>
            action(async () => {
              const d = await api("/lessons/cell-membrane/script.json");
              setCandidate(d);
              setMessage(
                "Loaded the AI-authored Biology example prepared for this project. This is an example, not a live drafting request.",
              );
            })
          }
        >
          Load Biology example
        </button>{" "}
        <a
          href="/lessons/cell-membrane/index.html"
          target="_blank"
          rel="noopener"
        >
          Watch the finished example ↗
        </a>
        {candidate && (
          <div>
            <h4>Review draft: {candidate.title}</h4>
            {candidate.lines.map((l, i) => (
              <p key={i}>
                <strong>{candidate.cast[l.role].name}:</strong> {l.text}
              </p>
            ))}
            <button onClick={applyCandidate}>
              Add reviewed draft as a new lesson
            </button>
            <button onClick={() => setCandidate(null)}>Discard draft</button>
          </div>
        )}
      </section>
      {lesson && (
        <>
          <div className="teaching-fields">
            <label>
              Lesson title
              <input
                value={lesson.title}
                maxLength={120}
                onChange={(e) => update({ ...lesson, title: e.target.value })}
              />
            </label>
            <label>
              Attach to page
              <input
                type="number"
                min="1"
                max={config.pageCount}
                value={item.page}
                onChange={(e) =>
                  patch({
                    overlays: config.overlays.map((o) =>
                      o.id === item.id
                        ? { ...o, page: Number(e.target.value) }
                        : o,
                    ),
                  })
                }
              />
            </label>
          </div>
          <h3>Your teaching cast</h3>
          <div className="teaching-cast">
            {ROLES.map((role) => {
              const c = lesson.cast[role];
              return (
                <fieldset key={role}>
                  <legend>{role}</legend>
                  <label>
                    Character name
                    <input
                      value={c.name}
                      maxLength={60}
                      onChange={(e) =>
                        update({
                          ...lesson,
                          cast: {
                            ...lesson.cast,
                            [role]: { ...c, name: e.target.value },
                          },
                        })
                      }
                    />
                  </label>
                  <label>
                    Voice
                    <select
                      value={c.voice}
                      onChange={(e) =>
                        update({
                          ...lesson,
                          cast: {
                            ...lesson.cast,
                            [role]: { ...c, voice: e.target.value },
                          },
                        })
                      }
                    >
                      {[...VOICES]
                        .sort(
                          (a, b) =>
                            Number(favorites.includes(b)) -
                            Number(favorites.includes(a)),
                        )
                        .map((v) => (
                          <option key={v} value={v}>
                            {favorites.includes(v) ? "★ " : ""}
                            {v}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Speed
                    <input
                      type="number"
                      min=".7"
                      max="1.3"
                      step=".05"
                      value={c.speed}
                      onChange={(e) =>
                        update({
                          ...lesson,
                          cast: {
                            ...lesson.cast,
                            [role]: { ...c, speed: Number(e.target.value) },
                          },
                        })
                      }
                    />
                  </label>
                  <button onClick={() => action(() => auditionVoice(c.voice))}>
                    Hear sample
                  </button>
                  <button
                    aria-pressed={favorites.includes(c.voice)}
                    onClick={() => {
                      const next = favorites.includes(c.voice)
                        ? favorites.filter((v) => v !== c.voice)
                        : [...favorites, c.voice];
                      setFavorites(next);
                      try {
                        localStorage.setItem(
                          "stoic-voice-favorites",
                          JSON.stringify(next),
                        );
                      } catch {}
                    }}
                  >
                    {favorites.includes(c.voice)
                      ? "★ Favorite"
                      : "☆ Favorite voice"}
                  </button>
                </fieldset>
              );
            })}
          </div>
          <button
            onClick={() => {
              patch({ teachingCast: structuredClone(lesson.cast) });
              setMessage(
                "Cast selected for this ebook. Save draft to retain it.",
              );
            }}
          >
            Save cast for this ebook
          </button>{" "}
          <button
            disabled={!config.teachingCast}
            onClick={() =>
              update({ ...lesson, cast: structuredClone(config.teachingCast) })
            }
          >
            Apply saved cast
          </button>
          <h3>Write the lesson</h3>
          <p>
            Hook → question → explanation → familiar example → student attempt →
            feedback → recap. Give the learner time to think. Review facts and
            pronunciation before publishing.
          </p>
          {lesson.lines.map((line, i) => {
            const key = lineKey(line, lesson.cast),
              job = jobs.find((j) => j.key === key),
              ready = readyLine(line, lesson.cast);
            return (
              <article className="teaching-line" key={line.id}>
                <div className="teaching-fields">
                  <b>Line {i + 1}</b>
                  <label>
                    Speaker
                    <select
                      value={line.role}
                      onChange={(e) =>
                        linePatch(line.id, { role: e.target.value })
                      }
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {lesson.cast[r].name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Pause after line (seconds)
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step=".1"
                      value={line.pauseMs / 1000}
                      onChange={(e) =>
                        linePatch(line.id, {
                          pauseMs: Math.round(Number(e.target.value) * 1000),
                        })
                      }
                    />
                  </label>
                </div>
                <label>
                  Spoken words
                  <textarea
                    value={line.text}
                    maxLength={1000}
                    onChange={(e) =>
                      linePatch(line.id, { text: e.target.value })
                    }
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={!!line.check}
                    onChange={(e) =>
                      linePatch(line.id, {
                        check: e.target.checked
                          ? {
                              question: "Which explanation is correct?",
                              options: ["First answer", "Second answer"],
                              answer: 0,
                              feedback: "Explain why this answer is correct.",
                            }
                          : undefined,
                      })
                    }
                  />{" "}
                  Ask the student a question after this line
                </label>
                {line.check && (
                  <fieldset>
                    <legend>Student checkpoint</legend>
                    <label>
                      Question
                      <input
                        value={line.check.question}
                        maxLength={400}
                        onChange={(e) =>
                          linePatch(line.id, {
                            check: { ...line.check, question: e.target.value },
                          })
                        }
                      />
                    </label>
                    {line.check.options.map((option, n) => (
                      <label key={n}>
                        Answer {n + 1}
                        <input
                          value={option}
                          maxLength={180}
                          onChange={(e) =>
                            linePatch(line.id, {
                              check: {
                                ...line.check,
                                options: line.check.options.map((v, j) =>
                                  j === n ? e.target.value : v,
                                ),
                              },
                            })
                          }
                        />
                      </label>
                    ))}
                    <label>
                      Correct answer
                      <select
                        value={line.check.answer}
                        onChange={(e) =>
                          linePatch(line.id, {
                            check: {
                              ...line.check,
                              answer: Number(e.target.value),
                            },
                          })
                        }
                      >
                        {line.check.options.map((v, n) => (
                          <option key={n} value={n}>
                            Answer {n + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Explanation after a correct answer
                      <textarea
                        value={line.check.feedback}
                        maxLength={500}
                        onChange={(e) =>
                          linePatch(line.id, {
                            check: { ...line.check, feedback: e.target.value },
                          })
                        }
                      />
                    </label>
                  </fieldset>
                )}
                <p>
                  {ready
                    ? "✓ Current recording"
                    : line.assetId
                      ? "Recording outdated — regenerate or import"
                      : "Needs a recording"}
                  {job ? " · " + job.state : ""}
                </p>
                <div className="teaching-controls">
                  <button
                    disabled={
                      busy ||
                      !available ||
                      !line.text.trim() ||
                      ["queued", "running"].includes(job?.state)
                    }
                    onClick={() => action(() => queue(line))}
                  >
                    {ready ? "Regenerate / reuse" : "Generate line"}
                  </button>
                  {job?.state === "complete" && (
                    <button
                      onClick={() =>
                        linePatch(line.id, {
                          assetId: job.assetId,
                          audioKey: key,
                        })
                      }
                    >
                      Use recording
                    </button>
                  )}
                  <label className="teaching-import">
                    Import matching MP3 / WAV
                    <input
                      aria-label={`Import audio for line ${i + 1}`}
                      type="file"
                      accept="audio/mpeg,audio/wav,.mp3,.wav"
                      disabled={busy}
                      onChange={(e) => {
                        const f = e.target.files[0];
                        action(() => upload(line, f));
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    disabled={i === 0}
                    onClick={() => {
                      const lines = [...lesson.lines];
                      [lines[i - 1], lines[i]] = [lines[i], lines[i - 1]];
                      update({ ...lesson, lines });
                    }}
                  >
                    Move up
                  </button>
                  <button
                    disabled={i === lesson.lines.length - 1}
                    onClick={() => {
                      const lines = [...lesson.lines];
                      [lines[i + 1], lines[i]] = [lines[i], lines[i + 1]];
                      update({ ...lesson, lines });
                    }}
                  >
                    Move down
                  </button>
                  <button
                    disabled={lesson.lines.length === 1}
                    onClick={() =>
                      update({
                        ...lesson,
                        lines: lesson.lines.filter((l) => l.id !== line.id),
                      })
                    }
                  >
                    Delete line
                  </button>
                </div>
                {job?.error && <p role="alert">{job.error}</p>}
                {ready && (
                  <audio
                    controls
                    preload="none"
                    src={`/api/library/ebooks/${id}/assets/${line.assetId}?draft=1`}
                  />
                )}
              </article>
            );
          })}
          <button
            disabled={lesson.lines.length >= 60}
            onClick={() =>
              update({
                ...lesson,
                lines: [
                  ...lesson.lines,
                  {
                    id: crypto.randomUUID(),
                    role: "teacher",
                    text: "Write your next explanation.",
                    pauseMs: 600,
                    assetId: "",
                    audioKey: "",
                  },
                ],
              })
            }
          >
            + Add dialogue line
          </button>{" "}
          <button onClick={() => setPreview(true)}>Preview lesson</button>{" "}
          <button
            onClick={() => {
              const blob = new Blob(
                [
                  JSON.stringify(
                    {
                      id: "teaching-lesson",
                      cast: Object.fromEntries(
                        ROLES.map((r) => [
                          r,
                          {
                            ...lesson.cast[r],
                            engine: "kokoro",
                            voices: { kokoro: lesson.cast[r].voice },
                          },
                        ]),
                      ),
                      segments: lesson.lines.map((l) => ({
                        id: l.id,
                        role: l.role,
                        text: l.text,
                      })),
                    },
                    null,
                    2,
                  ),
                ],
                { type: "application/json" },
              );
              const u = URL.createObjectURL(blob),
                a = document.createElement("a");
              a.href = u;
              a.download = "teaching-project.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(u), 1000);
            }}
          >
            Export script for local generation
          </button>
          <section className="teaching-line">
            <h3>Make a captioned lesson video</h3>
            <p>
              Combines your finished character recordings with gently moving
              visual cards and captions. No presenter avatar or generative video
              service is used. Maximum 12 lines and six minutes.
            </p>
            <button
              disabled={
                busy ||
                !available ||
                lesson.lines.some((l) => !readyLine(l, lesson.cast)) ||
                lesson.lines.length > 12
              }
              onClick={() => action(queueVideo)}
            >
              Render captioned video on CPU
            </button>
            {jobs
              .filter((j) => j.type === "video" && j.key === videoKey(lesson))
              .slice(0, 1)
              .map((j) => (
                <div key={j.id}>
                  <p>
                    Video: {j.state} {j.error || ""}
                  </p>
                  {j.state === "complete" && (
                    <button
                      onClick={() => {
                        patch({
                          overlays: [
                            ...config.overlays,
                            {
                              id: crypto.randomUUID(),
                              kind: "video",
                              label: lesson.title + " — video",
                              page: item.page,
                              x: 5,
                              y: 12,
                              width: 90,
                              height: 45,
                              text: "",
                              url: "",
                              assetId: j.assetId,
                              linkUrl: "",
                            },
                          ],
                        });
                        setMessage(
                          "Video added to the page. Save and preview; adjust its placement in Editor.",
                        );
                      }}
                    >
                      Attach video to this page
                    </button>
                  )}
                </div>
              ))}
          </section>
          <p>
            <strong>
              {lesson.lines.filter((l) => readyLine(l, lesson.cast)).length} /{" "}
              {lesson.lines.length} lines ready.
            </strong>{" "}
            Save draft, preview, then use Publish ebook above. Import only
            recordings matching the current words and character.
          </p>
          <button
            onClick={() => {
              patch({
                overlays: config.overlays.filter((o) => o.id !== item.id),
              });
              setSelected("");
            }}
          >
            Remove this lesson from draft
          </button>
          {preview && (
            <TeachingPlayer
              lesson={lesson}
              bookId={id}
              draft
              onClose={() => setPreview(false)}
            />
          )}
        </>
      )}
      {published && (
        <p>
          <button
            onClick={() =>
              patch({
                overlays: [
                  ...config.overlays.filter((o) => o.kind !== "teaching"),
                  ...structuredClone(
                    published.overlays.filter((o) => o.kind === "teaching"),
                  ),
                ],
              })
            }
          >
            Restore teaching lessons from published edition
          </button>{" "}
          This changes the draft only.
        </p>
      )}
    </div>
  );
}
