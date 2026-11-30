"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { readyLine } from "@/lib/library/teaching";
export default function TeachingPlayer({
  lesson,
  bookId,
  draft = false,
  onClose,
}) {
  const [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState(""),
    [answers, setAnswers] = useState({}),
    [feedback, setFeedback] = useState("");
  const player = useRef(null),
    timer = useRef(null),
    close = useRef(null),
    advance = useRef(false);
  const line = lesson.lines[index],
    character = lesson.cast[line.role];
  useEffect(() => {
    const old = document.activeElement,
      element = player.current;
    close.current?.focus();
    return () => {
      clearTimeout(timer.current);
      element?.pause();
      old?.focus?.();
    };
  }, []);
  useEffect(() => {
    clearTimeout(timer.current);
    setError("");
    if (!playing) {
      player.current?.pause();
      return;
    }
    if (!readyLine(line, lesson.cast)) {
      setPlaying(false);
      setError("This recording is not ready. Read the caption below.");
      return;
    }
    player.current?.play().catch(() => {
      setPlaying(false);
      setError("Press Play to start the recording.");
    });
    return () => {
      clearTimeout(timer.current);
      player.current?.pause();
    };
  }, [index, playing, line.assetId]);
  useEffect(() => setFeedback(""), [index]);
  function stop() {
    advance.current = false;
    clearTimeout(timer.current);
    setPlaying(false);
    player.current?.pause();
  }
  function next() {
    if (index < lesson.lines.length - 1) {
      advance.current = true;
      setIndex((i) => i + 1);
    } else stop();
  }
  return createPortal(
    <section
      className="cell-lesson-modal teaching-player"
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
        if (e.key === "Tab") {
          const controls = [
            ...e.currentTarget.querySelectorAll(
              "button:not(:disabled),summary",
            ),
          ].filter((n) => n.getClientRects().length);
          const first = controls[0],
            last = controls.at(-1);
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }}
    >
      <header>
        <div>
          <span>STOIC LABS · TEACHING LESSON</span>
          <strong>{lesson.title}</strong>
        </div>
        <button ref={close} onClick={onClose}>
          ← Back to book
        </button>
      </header>
      <div className="teaching-play-body">
        <p>
          Line {index + 1} of {lesson.lines.length} · AI-generated narration
        </p>
        <h2>{character.name}</h2>
        <p className="teaching-caption" aria-live="polite">
          {line.text}
        </p>
        <audio
          ref={player}
          src={
            readyLine(line, lesson.cast)
              ? `/api/library/ebooks/${bookId}/assets/${line.assetId}${draft ? "?draft=1" : ""}`
              : undefined
          }
          onError={() => {
            stop();
            setError("Recording unavailable. Captions remain available.");
          }}
          onEnded={() => {
            if (line.check && !answers[line.id]) {
              stop();
              return;
            }
            if (playing) timer.current = setTimeout(next, line.pauseMs);
          }}
        />
        <div className="teaching-controls">
          <button
            disabled={index === 0}
            onClick={() => {
              stop();
              setIndex((i) => i - 1);
            }}
          >
            Previous
          </button>
          <button
            onClick={() => {
              if (playing) stop();
              else {
                if (player.current?.ended) player.current.currentTime = 0;
                setPlaying(true);
              }
            }}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            onClick={() => {
              stop();
              if (player.current) player.current.currentTime = 0;
              setPlaying(true);
            }}
          >
            Replay line
          </button>
          <button
            disabled={index === lesson.lines.length - 1}
            onClick={() => {
              stop();
              setIndex((i) => i + 1);
            }}
          >
            Next
          </button>
        </div>
        {line.check && (
          <section className="teaching-check" aria-label="Student checkpoint">
            <h3>Your turn</h3>
            <p>{line.check.question}</p>
            {line.check.options.map((option, n) => (
              <button
                key={n}
                onClick={() => {
                  stop();
                  if (n === line.check.answer) {
                    setAnswers((a) => ({ ...a, [line.id]: true }));
                    setFeedback("Correct! " + line.check.feedback);
                  } else
                    setFeedback(
                      "Good try. Think about the job of each structure and try again.",
                    );
                }}
              >
                {option}
              </button>
            ))}
            {feedback && <p role="status">{feedback}</p>}
          </section>
        )}
        {error && <p role="alert">{error}</p>}
        <details>
          <summary>Lesson transcript</summary>
          {lesson.lines.map((l, i) => (
            <p key={l.id}>
              <button
                onClick={() => {
                  stop();
                  setIndex(i);
                }}
              >
                {lesson.cast[l.role].name}
              </button>{" "}
              {l.text}
            </p>
          ))}
        </details>
      </div>
    </section>,
    document.body,
  );
}
