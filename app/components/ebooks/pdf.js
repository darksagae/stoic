"use client";
import { useEffect, useState } from "react";
export function usePdf(url) {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false,
      task;
    setDoc(null);
    setError("");
    if (!url) return;
    (async () => {
      try {
        const pdf = await import("pdfjs-dist");
        if (cancelled) return;
        pdf.GlobalWorkerOptions.workerSrc = "/vendor/pdf/pdf.worker.min.mjs";
        task = pdf.getDocument({
          url,
          cMapUrl: "/vendor/pdf/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/vendor/pdf/standard_fonts/",
          wasmUrl: "/vendor/pdf/wasm/",
          isEvalSupported: false,
          enableXfa: false,
        });
        const d = await task.promise;
        if (cancelled) return;
        if (d.numPages > 300)
          throw new Error(
            "This reader supports PDFs up to 300 pages. Split this ebook into volumes.",
          );
        setDoc(d);
      } catch (e) {
        if (!cancelled)
          setError(
            e.name === "PasswordException"
              ? "This PDF is password-protected. Upload an unlocked copy."
              : "Could not open this PDF. It may be damaged, unavailable, or over the 300-page limit.",
          );
      }
    })();
    return () => {
      cancelled = true;
      task?.destroy();
    };
  }, [url]);
  return { doc, error };
}
