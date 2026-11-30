"use client";
import { useEffect, useRef, useState } from "react";
import {
  CAST,
  VOICES,
  ROLES,
  lineKey,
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
    [favorites, setFavorites] = useState([]);
  const audio = useRef(null);
  const item = lessons.find((l) => l.id === selected) || lessons[0],
    lesson = item?.teaching;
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
