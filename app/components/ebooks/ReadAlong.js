"use client";
import { useEffect, useRef, useState } from "react";
import { recordCue } from "@/lib/reading-progress";
export default function ReadAlong({ onCue, onClose, pauseSignal, progressId, startCueId, startPage = 1, startSeconds = 0, autoPlay = false, ready = true, base = "/ebooks/biology-read-along/" }) {
  const [guide, setGuide] = useState(null),
    [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(autoPlay),
    [rate, setRate] = useState(1),
    [focus, setFocus] = useState(true),
    [error, setError] = useState(""),
    [finished, setFinished] = useState(false),
    [options, setOptions] = useState(false);
  const audio = useRef(null),
    timer = useRef(null);
  const cue = guide?.cues[index];
  const previousPause = useRef(pauseSignal), resumePending = useRef(true), lastSaved = useRef(0), latest = useRef(null);
  function persist(seconds, complete = false) { if(progressId && cue) recordCue(progressId,cue,seconds,complete); }
  latest.current = { cue, progressId };
  useEffect(() => () => { const current=latest.current; if(current?.cue && current.progressId && audio.current) recordCue(current.progressId,current.cue,audio.current.currentTime); }, []);
  useEffect(() => {
    const c = new AbortController();
    fetch(base + "manifest.json", { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw Error("Narrated edition is unavailable.");
        return r.json();
      })
      .then((data) => {
        const requested = data.cues.findIndex(c => startCueId ? c.id === startCueId : c.page === startPage);
        setIndex(Math.max(0,requested)); setGuide(data);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => c.abort();
  }, [base]);
  useEffect(() => {
    const element = audio.current;
    const savePosition = () => {
      const current = latest.current;
      if(current?.progressId && current.cue && element) recordCue(current.progressId,current.cue,element.currentTime);
    };
    const hide = () => {
      if (document.hidden) { savePosition(); setPlaying(false); }
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", savePosition);
    return () => {
      clearTimeout(timer.current);
      savePosition();
      element?.pause();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", savePosition);
    };
  }, [!!guide]);
  useEffect(() => {
    if (cue) onCue(cue);
  }, [cue?.id, onCue]);
  useEffect(() => {
    if (playing && cue) onCue(cue);
  }, [playing, onCue]);
  useEffect(() => {
    if (previousPause.current === pauseSignal) return;
    previousPause.current = pauseSignal;
    setPlaying(false);
    clearTimeout(timer.current);
    audio.current?.pause();
  }, [pauseSignal]);
  useEffect(() => {
    clearTimeout(timer.current);
    const element = audio.current;
    if (!element) return;
    if (!playing || !ready) {
      element.pause();
      return;
    }
    let cancelled = false;
    timer.current = setTimeout(() => {
      element.playbackRate = rate;
      element.play().catch(() => {
        if (!cancelled) {
          setPlaying(false);
          setError("Press Play to start the narration.");
        }
      });
    }, 650);
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
      element.pause();
    };
  }, [cue?.id, playing, ready]);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);
  function move(n) {
    setFinished(false);
    setError("");
    setIndex(Math.max(0, Math.min(guide.cues.length - 1, n)));
  }
  return (
    <section className="ebook-read-along" aria-label="Guided reading">
      <div className="ebook-read-along-head">
        <strong>Listen & follow</strong>
        <span>Teaching explanations · passage highlights · Kokoro AI voices</span>
        <button onClick={onClose}>Close narration</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!guide && !error && <p role="status">Opening the narrated guide…</p>}
      {cue && (
        <>
          <div
            className={"ebook-read-controls" + (options ? " show-options" : "")}
          >
            <button disabled={index === 0} onClick={() => move(index - 1)}>
              Previous passage
            </button>
            <button
              onClick={() => {
                setError("");
                if (audio.current?.ended) audio.current.currentTime = 0;
                setPlaying((v) => !v);
                setFinished(false);
              }}
            >
              {playing ? "Pause narration" : "Play narration"}
            </button>
            <button
              disabled={index === guide.cues.length - 1}
              onClick={() => move(index + 1)}
            >
              Next passage
            </button>
            <button
              className="ebook-read-options-toggle"
              aria-expanded={options}
              onClick={() => setOptions((v) => !v)}
            >
              Reading options
            </button>
            <label>
              Speed
              <select
                aria-label="Narration speed"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
              >
                <option value=".85">0.85×</option>
                <option value="1">1×</option>
                <option value="1.15">1.15×</option>
                <option value="1.3">1.3×</option>
              </select>
            </label>
            <label>
              Choose narrated page
              <select
                aria-label="Choose narrated page"
                value={cue.page}
                onChange={(e) =>
                  move(
                    guide.cues.findIndex(
                      (c) => c.page === Number(e.target.value),
                    ),
                  )
                }
              >
                {guide.cues
                  .filter((c, i, a) => i === 0 || c.page !== a[i - 1].page)
                  .map((c) => (
                    <option key={c.page} value={c.page}>
                      {c.page}. {c.title}
                    </option>
                  ))}
              </select>
            </label>
            {guide.cues.some(c => c.focus) && <label>
              <input
                type="checkbox"
                checked={focus}
                onChange={(e) => setFocus(e.target.checked)}
              />{" "}
              Diagram close-ups
            </label>}
          </div>
          <div className="ebook-read-caption">
            <div>
              <span className="ebook-read-speaker">
                {cue.name} · Page {cue.page} · {index + 1}/{guide.cues.length}
              </span>
              <p aria-live="polite">{cue.text}</p>
              {finished && (
                <strong>
                  Guided reading complete. Explore or replay any page.
                </strong>
              )}
            </div>
            {focus && cue.focus && (
              <figure className="ebook-read-focus">
                <img
                  src={base + cue.focus.file}
                  alt={"Diagram close-up: " + cue.title}
                />
                <figcaption>{cue.title} · diagram close-up</figcaption>
              </figure>
            )}
          </div>
          <audio
            ref={audio}
            src={base + cue.file}
            preload="auto"
            onLoadedMetadata={() => {
              if (resumePending.current) { audio.current.currentTime = Math.min(startSeconds, Math.max(0,audio.current.duration - .25)); resumePending.current = false; }
            }}
            onTimeUpdate={() => { const now=Date.now(); if(now-lastSaved.current>1500 && playing) { persist(audio.current.currentTime); lastSaved.current=now; } }}
            onPlay={() => persist(audio.current.currentTime)}
            onPause={() => { if(audio.current) persist(audio.current.currentTime); }}
            onError={() => {
              setPlaying(false);
              setError(
                "This recording could not load. Retry Play or choose another passage.",
              );
            }}
            onEnded={() => {
              if (!playing) return;
              persist(audio.current?.duration || cue.duration || 0, true);
              if (index === guide.cues.length - 1) {
                setPlaying(false);
                setFinished(true);
                return;
              }
              timer.current = setTimeout(() => move(index + 1), cue.pauseMs);
            }}
          />
          <details>
            <summary>About this guided edition</summary>
            <p>
              {guide.description} Highlights follow the related passage, not individual words. {base === "/ebooks/biology-read-along/" && "The original PDF and author credit are preserved. The guide includes an updated explanation of the older health notes on page 25."}
            </p>
          </details>
        </>
      )}
    </section>
  );
}
