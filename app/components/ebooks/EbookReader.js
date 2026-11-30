"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePdf } from "./pdf";
import PdfPage from "./PdfPage";
import MediaElement from "./MediaElement";
import "./ebooks.css";
export default function EbookReader({ book, draft = false }) {
  const { doc, error: pdfError } = usePdf(
    `/api/library/ebooks/${book.id}/file${draft ? "?draft=1" : ""}`,
  );
  const host = useRef(null),
    flip = useRef(null),
    shell = useRef(null);
  const [nodes, setNodes] = useState([]),
    [page, setPage] = useState(0),
    [portrait, setPortrait] = useState(false),
    [error, setError] = useState(""),
    [plain, setPlain] = useState(false),
    [thumbs, setThumbs] = useState(false),
    [jump, setJump] = useState("1");
  const count = doc?.numPages || 0,
    settings = book.settings;
  useEffect(() => {
    if (!doc || plain) return;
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
        const width = 430,
          height = Math.round((width * v.height) / v.width);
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
          size: "stretch",
          minWidth: 240,
          maxWidth: 430,
          minHeight: Math.round((height * 240) / 430),
          maxHeight: height,
          showCover: settings.hardCover,
          usePortrait: true,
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
  }, [doc, plain, settings]);
  function go(n) {
    n = Math.max(0, Math.min(count - 1, n));
    setPage(n);
    setJump(String(n + 1));
    flip.current?.turnToPage(n);
  }
  function turn(d) {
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
                <MediaElement item={o} bookId={book.id} draft={draft} />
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
      className="ebook-reader"
      ref={shell}
      style={{ "--ebook-bg": settings.background }}
      aria-label={`${book.title} interactive reader`}
    >
      <div className="ebook-reader-bar">
        <strong>
          {book.title}
          {draft ? " · Draft preview" : ""}
        </strong>
        <div>
          <button onClick={() => setPlain(!plain)}>
            {plain ? "Flipbook view" : "Page view"}
          </button>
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
              href={`/api/library/ebooks/${book.id}/file${draft ? "?draft=1" : ""}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open PDF
            </a>
          )}
        </div>
      </div>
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
      {doc && (
        <>
          <div
            className="ebook-reading-stage"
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
