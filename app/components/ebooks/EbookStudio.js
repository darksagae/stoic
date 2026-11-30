"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePdf } from "./pdf";
import PdfPage from "./PdfPage";
import EbookReader from "./EbookReader";
import TeachingStudio from "./TeachingStudio";
import MediaElement from "./MediaElement";
import { EmbedPanel, StatsPanel, ReplacePdfPanel } from "./StudioPanels";
import { DEFAULT_SETTINGS } from "@/lib/library/ebook-schema";
import "./ebooks.css";
async function api(url, options = {}) {
  const r = await fetch(url, options);
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Action failed.");
  return d;
}
export default function EbookStudio({ id, initialPanel = "Editor" }) {
  const [record, setRecord] = useState(null),
    [config, setConfig] = useState(null),
    [key, setKey] = useState(""),
    [auth, setAuth] = useState(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(""),
    [preview, setPreview] = useState(false),
    [tab, setTab] = useState(
      initialPanel === "Customize" ? "Settings" : "Elements",
    ),
    [panel, setPanel] = useState(
      initialPanel === "Customize" ? "Editor" : initialPanel,
    ),
    [mediaPreview, setMediaPreview] = useState(false),
    [history, setHistory] = useState([]),
    [future, setFuture] = useState([]);
  const stage = useRef(null),
    drag = useRef(null),
    configRef = useRef(config);
  configRef.current = config;
  const { doc, error: pdfError } = usePdf(
    auth && record
      ? `/api/library/ebooks/${id}/file?draft=1&file=${record.draft.fileId}`
      : null,
  );
  async function load() {
    const r = await api(`/api/library/admin/ebooks/${id}`);
    setRecord(r);
    setConfig({
      ...r.draft,
      settings: { ...DEFAULT_SETTINGS, ...r.draft.settings },
    });
    setHistory([]);
    setFuture([]);
    setDirty(false);
  }
  useEffect(() => {
    api("/api/library/admin/session")
      .then(async (s) => {
        setAuth(s.authenticated);
        if (s.authenticated) await load();
      })
      .catch((e) => setError(e.message));
  }, [id]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (doc && config && config.pageCount !== doc.numPages) {
      setConfig((c) => ({ ...c, pageCount: doc.numPages }));
      setDirty(true);
    }
  }, [doc, config?.pageCount]);
  function change(next, remember = true) {
    if (remember) {
      setHistory((h) => [...h.slice(-29), configRef.current]);
      setFuture([]);
    }
    setConfig(next);
    setDirty(true);
    setMessage("");
  }
  function patch(p) {
    change({ ...configRef.current, ...p });
  }
  function elementPatch(p, remember = true) {
    const c = configRef.current;
    change(
      {
        ...c,
        overlays: c.overlays.map((o) =>
          o.id === selected ? { ...o, ...p } : o,
        ),
      },
      remember,
    );
  }
  function undo() {
    if (!history.length) return;
    const old = history.at(-1);
    setFuture((f) => [configRef.current, ...f]);
    setConfig(old);
    setHistory((h) => h.slice(0, -1));
    setDirty(true);
  }
  function redo() {
    if (!future.length) return;
    setHistory((h) => [...h, configRef.current]);
    setConfig(future[0]);
    setFuture((f) => f.slice(1));
    setDirty(true);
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
  async function save(publish = false) {
    if (!doc) throw new Error("Wait for the PDF to open before saving.");
    const c = { ...configRef.current, pageCount: doc.numPages };
    const r = await api(`/api/library/admin/ebooks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileId: record.draft.fileId,
        revision: record.revision,
        config: c,
        publish,
      }),
    });
    setRecord(r);
    setConfig({
      ...r.draft,
      settings: { ...DEFAULT_SETTINGS, ...r.draft.settings },
    });
    setDirty(false);
    setMessage(
      publish
        ? "Interactive ebook published. Students can open it from the note page."
        : "Draft saved. The published ebook is unchanged.",
    );
  }
  function add(kind) {
    const item = {
      id: crypto.randomUUID(),
      kind,
      ...(kind === "lesson" ? { lessonId: "inside-a-cell" } : {}),
      page,
      label:
        kind === "text"
          ? "Study note"
          : kind === "lesson"
            ? "Cell City interactive lesson"
            : `New ${kind}`,
      text: kind === "text" ? "Write your note here." : "",
      url: "",
      assetId: "",
      x: 10,
      y: 10,
      width: kind === "link" ? 45 : 65,
      height: kind === "link" ? 10 : kind === "audio" ? 15 : 30,
    };
    patch({ overlays: [...config.overlays, item] });
    setSelected(item.id);
    setTab("Elements");
    setMediaPreview(false);
  }
  const item = config?.overlays.find((o) => o.id === selected);
  async function upload(file) {
    if (!file || !item) return;
    const form = new FormData();
    form.set("file", file);
    form.set("kind", item.kind);
    const uploaded = await api(`/api/library/admin/ebooks/${id}/upload`, {
      method: "POST",
      body: form,
    });
    const asset = uploaded.file;
    if (uploaded.record) setRecord(uploaded.record);
    if (asset.kind !== item.kind)
      throw new Error(`Upload a ${item.kind} file for this element.`);
    elementPatch({ assetId: asset.id, url: "", label: asset.name });
    setMessage(
      "Media uploaded. Save your draft before testing it in the reader.",
    );
  }
  function startDrag(e, o) {
    if (busy || e.button !== 0) return;
    e.preventDefault();
    setSelected(o.id);
    const rect = stage.current.getBoundingClientRect();
    drag.current = { id: o.id, x: e.clientX, y: e.clientY, old: o, rect };
    setHistory((h) => [...h.slice(-29), configRef.current]);
    setFuture([]);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveDrag(e) {
    if (!drag.current) return;
    const d = drag.current,
      c = configRef.current;
    const x = Math.min(
      Math.min(95, 100 - d.old.width),
      Math.max(0, d.old.x + ((e.clientX - d.x) / d.rect.width) * 100),
    );
    const y = Math.min(
      Math.min(95, 100 - d.old.height),
      Math.max(0, d.old.y + ((e.clientY - d.y) / d.rect.height) * 100),
    );
    change(
      {
        ...c,
        overlays: c.overlays.map((o) =>
          o.id === d.id
            ? { ...o, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
            : o,
        ),
      },
      false,
    );
  }
  if (auth === null) return <p role="status">Checking sign-in…</p>;
  if (!auth)
    return (
      <section className="ebook-login">
        <h1>Ebook studio</h1>
        <p>Sign in with your operator key to upload and edit ebooks.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action(async () => {
              await api("/api/library/admin/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ key }),
              });
              setKey("");
              setAuth(true);
              await load();
            });
          }}
        >
          <label>
            Operator key
            <input
              type="password"
              autoComplete="current-password"
              required
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
          <button disabled={busy}>Sign in</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  if (!config) return <p role="alert">{error || "Opening studio…"}</p>;
  return (
    <div className="ebook-studio">
      <header className="ebook-studio-header">
        <div>
          <Link
            href="/library/manage/ebooks"
            onClick={(e) => {
              if (
                dirty &&
                !window.confirm("Leave without saving your ebook changes?")
              )
                e.preventDefault();
            }}
          >
            ← All ebooks
          </Link>
          <span className="ebook-kicker">STOIC LABS / EBOOK STUDIO</span>
          <h1>{record.resource.title}</h1>
          <p>
            {dirty ? "Unsaved changes" : `Saved revision ${record.revision}`} ·{" "}
            {record.published ? "Published reader available" : "Draft reader"}
          </p>
        </div>
        <div className="ebook-studio-actions">
          <button disabled={!history.length || busy} onClick={undo}>
            Undo
          </button>
          <button disabled={!future.length || busy} onClick={redo}>
            Redo
          </button>
          <button
            disabled={busy || !doc}
            onClick={() =>
              action(async () => {
                await save();
                setPreview(!preview);
              })
            }
          >
            {preview ? "Back to editor" : "Save & preview"}
          </button>
          <button disabled={busy || !doc} onClick={() => action(() => save())}>
            Save draft
          </button>
          <button
            className="ebook-primary"
            disabled={busy || !doc}
            onClick={() => action(() => save(true))}
          >
            Publish ebook
          </button>
        </div>
      </header>
      {(error || pdfError) && (
        <p className="ebook-error" role="alert">
          {error || pdfError}
        </p>
      )}
      {message && (
        <p className="ebook-success" role="status">
          {message}
        </p>
      )}
      {busy && <p role="status">Saving…</p>}
      <nav className="ebook-studio-nav" aria-label="Ebook tools">
        {["Editor", "Teaching", "Embed", "View stats", "Replace PDF", "Customize"].map(
          (name) => (
            <button
              key={name}
              className={
                panel === name ||
                (name === "Customize" &&
                  panel === "Editor" &&
                  tab === "Settings")
                  ? "active"
                  : ""
              }
              disabled={busy}
              onClick={() => {
                if (name === "Customize") {
                  setPanel("Editor");
                  setTab("Settings");
                  setPreview(false);
                } else setPanel(name);
              }}
            >
              {name}
            </button>
          ),
        )}
      </nav>
      {panel === "Teaching" ? (
        <TeachingStudio id={id} config={config} patch={patch} page={page} onRecord={setRecord} published={record.published}/>
      ) : panel === "Embed" ? (
        <EmbedPanel id={id} published={!!record.published} />
      ) : panel === "View stats" ? (
        <StatsPanel id={id} overlays={config.overlays} />
      ) : panel === "Replace PDF" ? (
        <ReplacePdfPanel
          dirty={dirty}
          busy={busy}
          onReplace={(file, keepLayout) =>
            action(async () => {
              if (file.size > 20 * 1024 * 1024)
                throw new Error("Choose a PDF up to 20 MB.");
              const pdf = await import("pdfjs-dist");
              pdf.GlobalWorkerOptions.workerSrc =
                "/vendor/pdf/pdf.worker.min.mjs";
              const task = pdf.getDocument({
                data: new Uint8Array(await file.arrayBuffer()),
                isEvalSupported: false,
                enableXfa: false,
              });
              let pageCount;
              try {
                const document = await task.promise;
                pageCount = document.numPages;
                if (pageCount > 300)
                  throw new Error("Split PDFs over 300 pages into volumes.");
              } finally {
                await task.destroy();
              }
              const form = new FormData();
              form.set("file", file);
              form.set("kind", "pdf");
              const uploaded = await api(
                `/api/library/admin/ebooks/${id}/upload`,
                { method: "POST", body: form },
              );
              const next = await api(
                `/api/library/admin/ebooks/${id}/replace`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    fileId: uploaded.file.id,
                    pageCount,
                    revision: uploaded.record?.revision ?? record.revision,
                    keepLayout,
                  }),
                },
              );
              setRecord(next);
              setConfig({
                ...next.draft,
                settings: { ...DEFAULT_SETTINGS, ...next.draft.settings },
              });
              setDirty(false);
              setHistory([]);
              setFuture([]);
              setPage(1);
              setSelected("");
              setPreview(false);
              setPanel("Editor");
              setMessage(
                "Draft PDF replaced. Review the retained elements, then publish when ready.",
              );
            })
          }
        />
      ) : preview ? (
        <>
          <p className="ebook-notice">
            Saved draft preview. Test your media panels, page turns and chapters
            here.
          </p>
          <EbookReader
            key={record.revision}
            book={{ id, title: record.resource.title, ...record.draft }}
            draft
          />
        </>
      ) : (
        <fieldset className="ebook-workspace" disabled={busy}>
          <aside className="ebook-sidebar">
            <h2>Pages</h2>
            <label>
              Current page
              <select
                value={page}
                onChange={(e) => {
                  setPage(Number(e.target.value));
                  setSelected("");
                }}
              >
                {Array.from({ length: doc?.numPages || 1 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Page {i + 1}
                    {config.overlays.some((o) => o.page === i + 1)
                      ? " · interactive"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            <p>{doc ? `${doc.numPages} pages` : "Loading PDF…"}</p>
            <div className="ebook-page-buttons">
              {Array.from({ length: doc?.numPages || 0 }, (_, i) => (
                <button
                  key={i}
                  className={page === i + 1 ? "active" : ""}
                  onClick={() => {
                    setPage(i + 1);
                    setSelected("");
                  }}
                  aria-label={`Edit page ${i + 1}`}
                >
                  {i + 1}
                  {config.overlays.some((o) => o.page === i + 1) && <i />}
                </button>
              ))}
            </div>
            <p className="ebook-help">
              Add content over the PDF. Drag a panel to position it, or enter
              exact percentages in the inspector.
            </p>
          </aside>
          <section className="ebook-editor">
            <div className="ebook-add-toolbar" aria-label="Add page content">
              {[
                "video",
                "audio",
                "image",
                "link",
                "text",
                "embed",
                "lesson",
              ].map((k) => (
                <button key={k} disabled={!doc || busy} onClick={() => add(k)}>
                  + {k[0].toUpperCase() + k.slice(1)}
                </button>
              ))}
            </div>
            <div className="ebook-editor-scroll">
              <div className="ebook-edit-page" ref={stage}>
                {doc && <PdfPage doc={doc} number={page} />}{" "}
                {!doc && <p>Opening PDF…</p>}
                {config.overlays
                  .filter((o) => o.page === page)
                  .map((o) => (
                    <div
                      key={o.id}
                      tabIndex={0}
                      role="button"
                      aria-label={`Select ${o.label}`}
                      aria-pressed={o.id === selected}
                      className={`ebook-overlay ebook-edit-element${o.id === selected ? " selected" : ""}`}
                      style={{
                        left: `${o.x}%`,
                        top: `${o.y}%`,
                        width: `${o.width}%`,
                        height: `${o.height}%`,
                      }}
                      onClick={() => setSelected(o.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelected(o.id);
                        }
                      }}
                      onPointerDown={(e) => startDrag(e, o)}
                      onPointerMove={moveDrag}
                      onPointerUp={() => {
                        drag.current = null;
                      }}
                      onPointerCancel={() => {
                        drag.current = null;
                      }}
                    >
                      <MediaElement item={o} editing />
                    </div>
                  ))}
              </div>
            </div>
            <div className="ebook-editor-pagination">
              <button
                disabled={page <= 1}
                onClick={() => {
                  setPage(page - 1);
                  setSelected("");
                }}
              >
                ← Previous
              </button>
              <span>
                Page {page} of {doc?.numPages || "…"}
              </span>
              <button
                disabled={!doc || page >= doc.numPages}
                onClick={() => {
                  setPage(page + 1);
                  setSelected("");
                }}
              >
                Next →
              </button>
            </div>
          </section>
          <aside className="ebook-inspector">
            <div className="ebook-inspector-tabs">
              {["Elements", "Chapters", "Settings"].map((t) => (
                <button
                  key={t}
                  className={tab === t ? "active" : ""}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Elements" && (
              <>
                <h2>Page {page} elements</h2>
                <div className="ebook-element-list">
                  {config.overlays
                    .filter((o) => o.page === page)
                    .map((o) => (
                      <button
                        className={selected === o.id ? "active" : ""}
                        key={o.id}
                        onClick={() => setSelected(o.id)}
                      >
                        {o.kind} · {o.label}
                      </button>
                    ))}
                </div>
                {!item ? (
                  <p className="ebook-help">
                    Choose + Video, Audio, Image, Link, Text or Embed above the
                    page, then select it to edit.
                  </p>
                ) : (
                  <div className="ebook-fields">
                    <h3>
                      {item.kind[0].toUpperCase() + item.kind.slice(1)} element
                    </h3>
                    <label>
                      Label / accessible description
                      <input
                        maxLength={180}
                        value={item.label}
                        onChange={(e) =>
                          elementPatch({ label: e.target.value })
                        }
                      />
                    </label>
                    {item.kind === "lesson" ? (
                      <p className="ebook-help">
                        Cell City is a built-in interactive Biology lesson: an
                        animated cell tour, clickable parts, three challenges
                        and optional device narration. It opens over the ebook
                        and returns students to their page.
                      </p>
                    ) : item.kind === "text" ? (
                      <label>
                        Text
                        <textarea
                          aria-label="Text"
                          maxLength={2000}
                          value={item.text}
                          onChange={(e) =>
                            elementPatch({ text: e.target.value })
                          }
                        />
                      </label>
                    ) : (
                      <>
                        <label>
                          {item.kind === "embed"
                            ? "Embed URL or iframe code"
                            : item.kind === "video"
                              ? "YouTube, Vimeo or direct video HTTPS URL"
                              : item.kind === "link"
                                ? "Destination HTTPS URL"
                                : "Media HTTPS URL"}
                          <input
                            type={item.kind === "embed" ? "text" : "url"}
                            value={item.url}
                            placeholder="https://…"
                            onChange={(e) =>
                              elementPatch({ url: e.target.value, assetId: "" })
                            }
                          />
                        </label>
                        {["video", "audio", "image"].includes(item.kind) && (
                          <label>
                            Or upload {item.kind}
                            <input
                              type="file"
                              disabled={busy}
                              accept={
                                item.kind === "image"
                                  ? ".png,.jpg,.jpeg,.webp"
                                  : item.kind === "audio"
                                    ? ".mp3"
                                    : ".mp4,.webm"
                              }
                              onChange={(e) => {
                                const f = e.target.files[0];
                                action(() => upload(f));
                                e.target.value = "";
                              }}
                            />
                            {item.assetId && (
                              <small>Uploaded media selected ✓</small>
                            )}
                          </label>
                        )}
                      </>
                    )}
                    {item.kind === "image" && (
                      <label>
                        Image destination link (optional)
                        <input
                          type="url"
                          value={item.linkUrl || ""}
                          onChange={(e) =>
                            elementPatch({ linkUrl: e.target.value })
                          }
                        />
                      </label>
                    )}
                    {item.kind !== "text" && (
                      <>
                        <button
                          type="button"
                          onClick={() => setMediaPreview(!mediaPreview)}
                        >
                          {mediaPreview
                            ? "Hide media preview"
                            : "Preview media"}
                        </button>
                        {mediaPreview && (
                          <div className="ebook-inspector-media">
                            <MediaElement
                              key={item.id + item.url}
                              item={item}
                              bookId={id}
                              draft
                            />
                          </div>
                        )}
                      </>
                    )}
                    <div className="ebook-geometry">
                      {["x", "y", "width", "height"].map((k) => (
                        <label key={k}>
                          {
                            {
                              x: "Left",
                              y: "Top",
                              width: "Width",
                              height: "Height",
                            }[k]
                          }{" "}
                          %
                          <input
                            type="number"
                            min={k === "width" ? 5 : k === "height" ? 3 : 0}
                            max={k === "x" || k === "y" ? 95 : 100}
                            step="0.5"
                            value={item[k]}
                            onChange={(e) => {
                              const n = Number(e.target.value);
                              if (!Number.isFinite(n)) return;
                              let p = {
                                [k]: Math.max(
                                  k === "width" ? 5 : k === "height" ? 3 : 0,
                                  Math.min(100, n),
                                ),
                              };
                              if (k === "x")
                                p.x = Math.min(95, p.x, 100 - item.width);
                              if (k === "y")
                                p.y = Math.min(95, p.y, 100 - item.height);
                              if (k === "width")
                                p.width = Math.min(p.width, 100 - item.x);
                              if (k === "height")
                                p.height = Math.min(p.height, 100 - item.y);
                              elementPatch(p);
                            }}
                          />
                        </label>
                      ))}
                    </div>
                    <label>
                      Move to page
                      <select
                        aria-label="Move to page"
                        value={item.page}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          elementPatch({ page: n });
                          setPage(n);
                        }}
                      >
                        {Array.from({ length: doc?.numPages || 1 }, (_, i) => (
                          <option key={i} value={i + 1}>
                            Page {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="ebook-inline-buttons">
                      <button
                        onClick={() => {
                          const copy = {
                            ...item,
                            id: crypto.randomUUID(),
                            x: Math.min(100 - item.width, item.x + 3),
                            y: Math.min(100 - item.height, item.y + 3),
                          };
                          patch({ overlays: [...config.overlays, copy] });
                          setSelected(copy.id);
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        className="ebook-danger"
                        onClick={() => {
                          patch({
                            overlays: config.overlays.filter(
                              (o) => o.id !== selected,
                            ),
                          });
                          setSelected("");
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
            {tab === "Chapters" && (
              <div className="ebook-fields">
                <h2>Table of contents</h2>
                <p className="ebook-help">
                  Students can jump straight to a chapter in Pages & chapters.
                </p>
                {config.contents.map((c, i) => (
                  <fieldset key={i}>
                    <label>
                      Chapter title
                      <input
                        maxLength={120}
                        value={c.title}
                        onChange={(e) =>
                          patch({
                            contents: config.contents.map((v, j) =>
                              j === i ? { ...v, title: e.target.value } : v,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Page
                      <input
                        type="number"
                        min="1"
                        max={doc?.numPages || 1}
                        value={c.page}
                        onChange={(e) =>
                          patch({
                            contents: config.contents.map((v, j) =>
                              j === i
                                ? { ...v, page: Number(e.target.value) }
                                : v,
                            ),
                          })
                        }
                      />
                    </label>
                    <button
                      onClick={() =>
                        patch({
                          contents: config.contents.filter((_, j) => j !== i),
                        })
                      }
                    >
                      Remove chapter
                    </button>
                  </fieldset>
                ))}
                <button
                  disabled={config.contents.length >= 100}
                  onClick={() =>
                    patch({
                      contents: [
                        ...config.contents,
                        {
                          title: `Chapter ${config.contents.length + 1}`,
                          page,
                        },
                      ],
                    })
                  }
                >
                  + Add chapter
                </button>
              </div>
            )}
            {tab === "Settings" && (
              <div className="ebook-fields">
                <h2>Reader settings</h2>
                <label>
                  Background
                  <input
                    type="color"
                    value={config.settings.background}
                    onChange={(e) =>
                      patch({
                        settings: {
                          ...config.settings,
                          background: e.target.value,
                        },
                      })
                    }
                  />
                </label>
                <div className="ebook-color-presets">
                  {["#edf1eb", "#f5efe2", "#202b35", "#ffffff", "#dfe8f5"].map(
                    (color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Use background ${color}`}
                        style={{ background: color }}
                        onClick={() =>
                          patch({
                            settings: { ...config.settings, background: color },
                          })
                        }
                      />
                    ),
                  )}
                </div>
                <label>
                  Page-turn speed (ms)
                  <input
                    type="number"
                    min="200"
                    max="1500"
                    step="50"
                    value={config.settings.pageTurnMs}
                    onChange={(e) =>
                      patch({
                        settings: {
                          ...config.settings,
                          pageTurnMs: Number(e.target.value),
                        },
                      })
                    }
                  />
                </label>
                <label>
                  Arrow & swipe direction
                  <select
                    value={config.settings.direction}
                    onChange={(e) =>
                      patch({
                        settings: {
                          ...config.settings,
                          direction: e.target.value,
                        },
                      })
                    }
                  >
                    <option value="ltr">Left to right</option>
                    <option value="rtl">Right to left</option>
                  </select>
                </label>
                {[
                  ["fitToScreen", "Fit the screen automatically when opened"],
                  ["trackViews", "Collect anonymous reading statistics"],
                  ["hardCover", "Hard covers"],
                  ["showDownload", "Show Open PDF button"],
                  ["showThumbnails", "Show page & chapter navigation"],
                ].map(([k, label]) => (
                  <label className="ebook-checkbox" key={k}>
                    <input
                      type="checkbox"
                      checked={config.settings[k]}
                      onChange={(e) =>
                        patch({
                          settings: {
                            ...config.settings,
                            [k]: e.target.checked,
                          },
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
                <button
                  onClick={() => patch({ settings: { ...DEFAULT_SETTINGS } })}
                >
                  Reset reader settings
                </button>
                <p className="ebook-help">
                  Hiding the PDF button changes the toolbar; it does not prevent
                  copying or downloading the underlying PDF.
                </p>
              </div>
            )}
          </aside>
        </fieldset>
      )}
      <footer className="ebook-studio-footer">
        <p>
          The PDF stays unchanged. Interactive content appears in the Stoic
          reader, not in the downloaded PDF.
        </p>
        {record.published && (
          <>
            <Link href={`/library/ebooks/${id}`} target="_blank">
              Open published ebook ↗
            </Link>
            <button
              className="ebook-danger"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  const r = await api(`/api/library/admin/ebooks/${id}`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: "{}",
                  });
                  setRecord(r);
                  setMessage(
                    "Interactive ebook unpublished. The original note remains available.",
                  );
                })
              }
            >
              Unpublish reader
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
