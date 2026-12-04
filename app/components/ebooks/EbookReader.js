"use client";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_SETTINGS } from "@/lib/library/ebook-schema";
import { usePdf } from "./pdf";
import TeachingPlayer from "./TeachingPlayer";
import ReadAlong from "./ReadAlong";
import LessonPlayer from "./LessonPlayer";
import PdfPage from "./PdfPage";
import MediaElement from "./MediaElement";
import "./ebooks.css";
import { readProgress, writeProgress } from "@/lib/reading-progress";
export default function EbookReader({ book, draft = false, embedded = false, initialPage = 1, initialNarration = null }) {
  const { doc, error: pdfError } = usePdf(
    book.sourceFileUrl || `/api/library/ebooks/${book.id}/file?file=${encodeURIComponent(book.fileId)}${draft ? "&draft=1" : ""}`,
  );
  const host = useRef(null),
    flip = useRef(null),
    shell = useRef(null),
    stage = useRef(null),
    session = useRef(null);
  const [readAlong, setReadAlong] = useState(Boolean(initialNarration)),
    [guideCue, setGuideCue] = useState(null),
    [narrationStart, setNarrationStart] = useState(initialNarration),
    [narrationPause, setNarrationPause] = useState(0),
    [nodes, setNodes] = useState([]),
    [page, setPage] = useState(initialPage - 1),
    [portrait, setPortrait] = useState(false),
    [error, setError] = useState(""),
    [plain, setPlain] = useState(false),
    [thumbs, setThumbs] = useState(false),
    [jump, setJump] = useState(String(initialPage)),
    [teachingOpen, setTeachingOpen] = useState(null),
    [activeLessonId, setActiveLessonId] = useState("inside-a-cell"),
    [lessonOpen, setLessonOpen] = useState(false),
    [expanded, setExpanded] = useState(
      embedded || (!draft && book.settings.fitToScreen !== false),
    ),
    [layout, setLayout] = useState(null);
  const guideCueRef = useRef(null);
  guideCueRef.current = guideCue;
  const followCue = useCallback((cue) => setGuideCue({ ...cue }), []);
  useEffect(() => {
    if (lessonOpen || teachingOpen) setNarrationPause((n) => n + 1);
  }, [lessonOpen, teachingOpen]);
  useEffect(() => {
    if (!guideCue || !doc) return;
    const n = guideCue.page - 1,
      instance = flip.current,
      current = instance?.getCurrentPageIndex() ?? page;
    const spread = instance?.getOrientation() === "landscape" && current > 0;
    if (n !== current && !(spread && n === current + 1)) {
      if (instance && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        instance.flip(n, "top");
      else instance?.turnToPage(n);
      setPage(n);
      setJump(String(n + 1));
    }
  }, [guideCue, doc, nodes]);
  const lastStoredPage = useRef(initialPage - 1);
  useEffect(() => {
    if (doc && !readAlong && book.progressId && page !== lastStoredPage.current) writeProgress(book.progressId, { page: page + 1, cueId: null, seconds: 0 });
    lastStoredPage.current = page;
  }, [doc, page, readAlong, book.progressId]);
  const closeLesson = useCallback(() => setLessonOpen(false), []);
  const count = doc?.numPages || 0;
  const lesson = book.overlays.find(
    (item) => item.kind === "lesson" && item.lessonId === "inside-a-cell",
  );
  const autoLessonOpened = useRef(false);
  useEffect(() => {
    if (!lesson || autoLessonOpened.current || !nodes.length) return;
    if (
      new URLSearchParams(window.location.search).get("lesson") ===
      "inside-a-cell"
    ) {
      autoLessonOpened.current = true;
      flip.current?.turnToPage(lesson.page - 1);
      setLessonOpen(true);
    }
  }, [nodes.length, lesson]);
  const settings = useMemo(
    () => ({ ...DEFAULT_SETTINGS, ...book.settings }),
    [book.settings],
  );
  const track = useCallback(
    (kind, detail = {}) => {
      if (
        draft ||
        settings.trackViews === false ||
        !session.current ||
        document.visibilityState !== "visible"
      )
        return;
      fetch(`/api/library/ebooks/${book.id}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: session.current, kind, ...detail }),
        keepalive: true,
      }).catch(() => {});
    },
    [book.id, draft, settings.trackViews],
  );
  useEffect(() => {
    if (draft || settings.trackViews === false) return;
    const key = `stoic-reader-session-${book.id}`;
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(key) || "null");
    } catch {}
    if (!saved || Date.now() - saved.at > 30 * 60 * 1000)
      saved = { id: crypto.randomUUID(), at: Date.now() };
    session.current = saved.id;
    try {
      sessionStorage.setItem(key, JSON.stringify(saved));
    } catch {}
    track("open");
  }, [book.id, draft, settings.trackViews, track]);
  useEffect(() => {
    if (doc) {
      track("page", { page: page + 1 });
      if (
        !plain &&
        !portrait &&
        (!settings.hardCover || page !== 0) &&
        page + 1 < count
      )
        track("page", { page: page + 2 });
    }
  }, [doc, page, track, plain, portrait, settings.hardCover, count]);
  useEffect(() => {
    if (!expanded) return;
    document.body.classList.add("ebook-focus-open");
    const previous = document.activeElement;
    shell.current?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove("ebook-focus-open");
      previous?.focus?.({ preventScroll: true });
    };
  }, [expanded]);
  useEffect(() => {
    if (!doc || !stage.current) return;
    let disposed = false,
      observer;
    (async () => {
      const first = await doc.getPage(1);
      if (disposed) return;
      const v = first.getViewport({ scale: 1 }),
        ratio = v.height / v.width;
      const measure = () => {
        const el = stage.current;
        if (!el) return;
        const r = el.getBoundingClientRect(),
          style = getComputedStyle(el);
        const availableWidth = Math.max(
          80,
          r.width -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight),
        );
        const availableHeight = Math.max(
          80,
          r.height -
            parseFloat(style.paddingTop) -
            parseFloat(style.paddingBottom),
        );
        const portrait = availableWidth < 640;
        const width = Math.max(
          40,
          Math.floor(
            Math.min(
              availableWidth / (portrait ? 1 : 2),
              availableHeight / ratio,
            ),
          ),
        );
        const next = { width, height: Math.round(width * ratio), portrait };
        setLayout((old) =>
          old &&
          old.width === next.width &&
          old.height === next.height &&
          old.portrait === next.portrait
            ? old
            : next,
        );
      };
      measure();
      observer = new ResizeObserver(measure);
      observer.observe(stage.current);
    })();
    return () => {
      disposed = true;
      observer?.disconnect();
    };
  }, [doc, expanded, plain, thumbs]);
  useEffect(() => {
    if (!doc || plain || !layout) return;
    let disposed = false,
      instance;
    setNodes([]);
    setError("");
    (async () => {
      try {
        const { PageFlip } = await import("page-flip");
        if (disposed || !host.current) return;
        const pdfPage = await doc.getPage(1);
        if (disposed) return;
        const v = pdfPage.getViewport({ scale: 1 });
        const { width, height } = layout;
        host.current.style.width = `${width * (layout.portrait ? 1 : 2)}px`;
        const root = document.createElement("div");
        const pages = Array.from({ length: doc.numPages }, (_, i) => {
          const el = document.createElement("div");
          el.className = "ebook-flip-page";
          if (settings.hardCover && (i === 0 || i === doc.numPages - 1))
            el.dataset.density = "hard";
          root.appendChild(el);
          return el;
        });
        host.current.replaceChildren(root);
        instance = new PageFlip(root, {
          width,
          height,
          size: "fixed",
          minWidth: Math.min(240, width),
          maxWidth: Math.max(430, width),
          minHeight: Math.round((height * 240) / 430),
          maxHeight: height,
          showCover: settings.hardCover,
          usePortrait: layout.portrait,
          flippingTime: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 1
            : settings.pageTurnMs,
          mobileScrollSupport: false,
          disableFlipByClick: false,
          showPageCorners: true,
          clickEventForward: true,
          useMouseEvents: true,
          startPage: Math.min(page, doc.numPages - 1),
          maxShadowOpacity: 0.25,
        });
        flip.current = instance;
        instance.on("flip", (e) => {
          setPage(e.data);
          setJump(String(e.data + 1));
        });
        instance.on("changeOrientation", (e) =>
          setPortrait(e.data === "portrait"),
        );
        instance.loadFromHTML(pages);
        setPortrait(instance.getOrientation() === "portrait");
        setNodes(pages);
      } catch {
        if (!disposed)
          setError(
            "Animated view is unavailable. Switch to page view to keep reading.",
          );
      }
    })();
    return () => {
      disposed = true;
      flip.current = null;
      try {
        instance?.destroy();
      } catch {}
    };
  }, [doc, plain, settings, layout]);
  function go(n) {
    setNarrationPause((v) => v + 1);
    n = Math.max(0, Math.min(count - 1, n));
    setPage(n);
    setJump(String(n + 1));
    flip.current?.turnToPage(n);
  }
  function turn(d) {
    setNarrationPause((v) => v + 1);
    if (plain) {
      go(page + d);
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      go(page + d * (portrait || page === 0 ? 1 : 2));
      return;
    }
    d > 0 ? flip.current?.flipNext() : flip.current?.flipPrev();
  }
  function content(n, active, visible = active) {
    return (
      <>
        <PdfPage doc={doc} number={n} active={active} />
        {readAlong && guideCue?.page === n && (
          <div
            className="ebook-read-highlight"
            aria-hidden="true"
            style={{
              left: guideCue.highlight[0] + "%",
              top: guideCue.highlight[1] + "%",
              width: guideCue.highlight[2] + "%",
              height: guideCue.highlight[3] + "%",
            }}
          />
        )}
        {visible &&
          book.overlays
            .filter((o) => o.page === n)
            .map((o) => (
              <div
                key={o.id}
                ref={(node) => {
                  if (!node) return;
                  // Stop native page-flip listeners before media controls reach the book wrapper.
                  node.onmousedown = (event) => event.stopPropagation();
                  node.ontouchstart = (event) => event.stopPropagation();
                }}
                className="ebook-overlay"
                style={{
                  left: `${o.x}%`,
                  top: `${o.y}%`,
                  width: `${o.width}%`,
                  height: `${o.height}%`,
                }}
              >
                <MediaElement
                  item={o}
                  bookId={book.id}
                  draft={draft}
                  onInteract={() => track("media", { elementId: o.id })}
                  onOpenLesson={(id) => {
                    setActiveLessonId(id);
                    setLessonOpen(true);
                  }}
                />
              </div>
            ))}
      </>
    );
  }
  const backDisabled = page === 0,
    nextDisabled =
      count <= 1 ||
      (page >= (portrait || plain ? count - 1 : count - 2) && page !== 0);
  return (
    <section
      className={`ebook-reader${expanded ? " is-fit-screen" : ""}`}
      role={expanded ? "dialog" : "region"}
      aria-modal={expanded || undefined}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (expanded && e.key === "Tab") {
          const focusable = shell.current.querySelectorAll(
            'button:not([disabled]),a[href],input:not([disabled]),select,iframe,[tabindex="0"]',
          );
          const first = focusable[0],
            last = focusable[focusable.length - 1];
          if (
            e.shiftKey &&
            (document.activeElement === first ||
              document.activeElement === shell.current)
          ) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }}
      ref={shell}
      style={{ "--ebook-bg": settings.background }}
      aria-label={`${book.title} interactive reader`}
    >
      <div className="ebook-reader-bar">
        <strong>
          {book.progressId && <a href={`/book/${book.progressId}`} style={{marginRight:12}}>Chapters</a>}
          {book.title}
          {draft ? " · Draft preview" : ""}
        </strong>
        <div>
          {!embedded && (
            <button onClick={() => setExpanded(!expanded)}>
              {expanded ? "Exit screen-fit" : "Fit screen"}
            </button>
          )}
          <button onClick={() => setPlain(!plain)}>
            {plain ? "Flipbook view" : "Page view"}
          </button>
          {book.overlays
            .filter((o) => o.kind === "teaching")
            .map((o) => (
              <button
                key={o.id}
                onClick={() => {
                  go(o.page - 1);
                  setTeachingOpen(o);
                  track("media", { elementId: o.id });
                }}
              >
                ▶ {o.teaching.title}
              </button>
            ))}
          {book.overlays.some((o) => o.lessonId === "cell-membrane-video") && (
            <button
              onClick={() => {
                setActiveLessonId("cell-membrane-video");
                setLessonOpen(true);
              }}
            >
              ▶ Watch teaching video
            </button>
          )}
          {lesson && (
            <button
              className="ebook-lesson-launch"
              onClick={() => {
                go(lesson.page - 1);
                setActiveLessonId("inside-a-cell");
                setLessonOpen(true);
                track("media", { elementId: lesson.id });
              }}
            >
              ▶ Play cell lesson
            </button>
          )}
          {(book.readAlongBase || (book.id === "55bb2e41-374b-45e5-8e1f-25bb768a522d" &&
            book.fileId === "530a0da5-f5e8-4d7f-b6b9-50353ebbd9e4")) && (
              <button
                aria-pressed={readAlong}
                onClick={() => {
                  if (!readAlong) {
                    const saved = book.progressId ? readProgress(book.progressId) : null;
                    setNarrationStart({ cueId: saved?.cueId, page: saved?.page || page + 1, seconds: saved?.seconds || 0 });
                  }
                  setReadAlong((v) => !v);
                  setGuideCue(null);
                }}
              >
                Listen & follow
              </button>
            )}
          {settings.showThumbnails && (
            <button onClick={() => setThumbs(!thumbs)} aria-expanded={thumbs}>
              Pages & chapters
            </button>
          )}
          <button
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await shell.current.requestFullscreen();
              } catch {
                setError("Full screen is unavailable in this browser.");
              }
            }}
          >
            Full screen
          </button>
          {settings.showDownload && (
            <a
              href={book.sourceFileUrl || `/api/library/ebooks/${book.id}/file?file=${encodeURIComponent(book.fileId)}${draft ? "&draft=1" : ""}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open PDF
            </a>
          )}
        </div>
      </div>
      {readAlong && (
        <ReadAlong
          progressId={book.progressId}
          startCueId={narrationStart?.cueId}
          startPage={narrationStart?.page || initialPage}
          startSeconds={narrationStart?.seconds || 0}
          autoPlay={Boolean(initialNarration)}
          ready={Boolean(doc && nodes.length)}
          base={book.readAlongBase}
          onCue={followCue}
          pauseSignal={narrationPause}
          onClose={() => {
            setReadAlong(false);
            setGuideCue(null);
          }}
        />
      )}
      {(pdfError || error) && (
        <p role="alert" className="ebook-error">
          {pdfError || error}
        </p>
      )}
      {!doc && !pdfError && <p role="status">Opening PDF…</p>}
      {thumbs && doc && (
        <nav className="ebook-page-list" aria-label="Pages and chapters">
          {book.contents.map((c, i) => (
            <button key={i} onClick={() => go(c.page - 1)}>
              {c.title} · {c.page}
            </button>
          ))}
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              aria-current={i === page ? "page" : undefined}
              onClick={() => go(i)}
            >
              Page {i + 1}
            </button>
          ))}
        </nav>
      )}
      {teachingOpen && (
        <TeachingPlayer
          lesson={teachingOpen.teaching}
          bookId={book.id}
          draft={draft}
          onClose={() => setTeachingOpen(null)}
        />
      )}
      <LessonPlayer
        lessonId={activeLessonId}
        open={lessonOpen}
        onClose={closeLesson}
      />
      {doc && (
        <>
          <div
            className="ebook-reading-stage"
            ref={stage}
            tabIndex={0}
            aria-label="Reader. Use arrow keys to turn pages."
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
                e.preventDefault();
                turn(
                  (e.key === "ArrowRight" ? 1 : -1) *
                    (settings.direction === "rtl" ? -1 : 1),
                );
              }
            }}
            onPointerDownCapture={() => {
              if (guideCueRef.current) setNarrationPause((n) => n + 1);
            }}
            onTouchStart={(e) => {
              if (
                e.target.closest(
                  ".ebook-overlay,button,a,iframe,video,audio,input",
                )
              )
                return;
              shell.current.touchX = e.touches[0].clientX;
              shell.current.touchY = e.touches[0].clientY;
              shell.current.touchAt = Date.now();
            }}
            onTouchEnd={(e) => {
              const start = shell.current.touchX;
              shell.current.touchX = null;
              if (!plain) {
                const touch = e.changedTouches[0];
                const target = e.target.closest(".ebook-flip-page");
                // The page-flip library handles swipes and held drags; handle quick taps here.
                if (
                  start != null &&
                  target &&
                  !e.target.closest(".ebook-overlay") &&
                  Date.now() - shell.current.touchAt < 230 &&
                  Math.abs(touch.clientX - start) < 10 &&
                  Math.abs(touch.clientY - shell.current.touchY) < 10
                ) {
                  const rect = target.getBoundingClientRect();
                  turn(
                    (touch.clientX > rect.x + rect.width / 2 ? 1 : -1) *
                      (settings.direction === "rtl" ? -1 : 1),
                  );
                }
                return;
              }
              if (
                start != null &&
                Math.abs(e.changedTouches[0].clientX - start) > 45
              )
                turn(
                  (e.changedTouches[0].clientX < start ? 1 : -1) *
                    (settings.direction === "rtl" ? -1 : 1),
                );
            }}
          >
            {plain ? (
              <div className="ebook-plain-page">{content(page + 1, true)}</div>
            ) : (
              <div ref={host} className="ebook-book-host" />
            )}
            {!plain &&
              nodes.map((node, i) =>
                createPortal(
                  content(
                    i + 1,
                    Math.abs(i - page) <= 3,
                    i === page ||
                      (!portrait &&
                        i === page + 1 &&
                        (!settings.hardCover || page !== 0)),
                  ),
                  node,
                ),
              )}
          </div>
          <div className="ebook-reader-controls">
            <button onClick={() => turn(-1)} disabled={backDisabled}>
              ← Previous
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(jump);
                if (Number.isInteger(n) && n >= 1 && n <= count) go(n - 1);
              }}
            >
              <span role="status">
                Page {page + 1} of {count}
              </span>
              <label>
                Go to page
                <input
                  type="number"
                  min="1"
                  max={count}
                  value={jump}
                  onChange={(e) => setJump(e.target.value)}
                />
              </label>
              <button>Go</button>
            </form>
            <button onClick={() => turn(1)} disabled={nextDisabled}>
              Next →
            </button>
          </div>
          <p className="ebook-reader-hint">
            Click a page corner, drag a page, swipe, or use the arrows to turn.
            Select a media panel to load it. External media connects to its
            provider only when selected.
          </p>
        </>
      )}
    </section>
  );
}
