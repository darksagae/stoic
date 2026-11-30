"use client";
import { useEffect, useRef, useState } from "react";
export default function PdfPage({ doc, number, active = true }) {
  const canvas = useRef(null);
  const [error, setError] = useState(false);
  const [image, setImage] = useState("");
  useEffect(() => {
    if (!doc) return;
    setImage("");
    if (!active) {
      if (canvas.current) {
        canvas.current.width = 1;
        canvas.current.height = 1;
      }
      return;
    }
    let disposed = false,
      task;
    setError(false);
    (async () => {
      try {
        const [p, first] = await Promise.all([
          doc.getPage(number),
          doc.getPage(1),
        ]);
        if (disposed || !canvas.current) return;
        const base = p.getViewport({ scale: 1 });
        // Normalize mixed-size pages to the first-page frame in both editor and reader.
        const frame = first.getViewport({ scale: 1 });
        const scale = Math.min(1.7, 1000 / frame.width);
        const c = canvas.current;
        c.width = Math.round(frame.width * scale);
        c.height = Math.round(frame.height * scale);
        const viewport = p.getViewport({
          scale: Math.min(c.width / base.width, c.height / base.height),
        });
        task = p.render({
          canvasContext: c.getContext("2d"),
          viewport,
          transform: [
            1,
            0,
            0,
            1,
            (c.width - viewport.width) / 2,
            (c.height - viewport.height) / 2,
          ],
        });
        await task.promise;
        // page-flip clones page DOM during turns; image pixels survive cloning, canvas pixels do not.
        if (!disposed) setImage(c.toDataURL("image/png"));
      } catch (e) {
        if (!disposed && e.name !== "RenderingCancelledException")
          setError(true);
      }
    })();
    return () => {
      disposed = true;
      task?.cancel();
    };
  }, [doc, number, active]);
  return (
    <>
      {error ? (
        <p className="ebook-page-error">
          Page {number} could not render. Try the PDF view.
        </p>
      ) : (
        <>
          <canvas
            style={{ display: image ? "none" : undefined }}
            ref={canvas}
            className="ebook-canvas"
            aria-label={`PDF page ${number}`}
            role="img"
          />
          {image && (
            <img
              className="ebook-canvas"
              src={image}
              alt={`PDF page ${number}`}
              draggable={false}
            />
          )}
        </>
      )}
    </>
  );
}
