"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
export default function LessonPlayer({ open, onClose }) {
  const frame = useRef(null),
    close = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    close.current?.focus();
    const listener = (event) => {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "stoic-close-lesson"
      )
        onClose();
    };
    window.addEventListener("message", listener);
    return () => {
      window.removeEventListener("message", listener);
      previous?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <section
      className="cell-lesson-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Cell City interactive lesson"
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") onClose();
        if (event.key === "Tab") {
          if (event.shiftKey && document.activeElement === close.current) {
            event.preventDefault();
            frame.current?.focus();
          } else if (
            !event.shiftKey &&
            document.activeElement === frame.current
          ) {
            event.preventDefault();
            close.current?.focus();
          }
        }
      }}
    >
      <header>
        <div>
          <span>STOIC LABS · INSIDE YOUR EBOOK</span>
          <strong>Cell City — explore, play, learn.</strong>
        </div>
        <button ref={close} onClick={onClose}>
          ← Back to book
        </button>
      </header>
      <iframe
        ref={frame}
        src="/lessons/inside-a-cell/index.html"
        title="Cell City interactive lesson"
        allow="autoplay"
      />
    </section>,
    document.body,
  );
}
