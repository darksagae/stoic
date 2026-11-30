"use client";
import { useEffect, useState } from "react";
export function EmbedPanel({ id, published }) {
  const [origin, setOrigin] = useState(""),
    [height, setHeight] = useState(720),
    [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/embed/ebooks/${id}`,
    code = `<iframe src="${url}" title="Stoic Labs ebook" width="100%" height="${height}" style="border:0" loading="lazy" allow="fullscreen" allowfullscreen></iframe>`;
  return (
    <section className="ebook-tool-panel">
      <span className="ebook-kicker">SHARE YOUR EBOOK</span>
      <h2>Embed this flipbook</h2>
      <p>
        Add the interactive reader to a school website, blog or learning
        platform. Videos, links and your reader design stay inside the embedded
        book.
      </p>
      {!published ? (
        <p className="ebook-notice">
          Publish your ebook before embedding it. Drafts remain private.
        </p>
      ) : (
        <>
          <label>
            Embed height (pixels)
            <input
              type="number"
              min="300"
              max="1600"
              value={height}
              onChange={(e) =>
                setHeight(Math.max(300, Math.min(1600, Number(e.target.value))))
              }
            />
          </label>
          <label>
            Iframe embed code
            <textarea
              aria-label="Iframe embed code"
              readOnly
              value={code}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <div className="ebook-inline-buttons">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? "Copied ✓" : "Copy embed code"}
            </button>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open embedded reader ↗
            </a>
          </div>
          <label>
            Shareable reader link
            <input
              readOnly
              value={`${origin}/library/ebooks/${id}`}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <p className="ebook-help">
            The iframe fits its own available space automatically. Your book
            must stay published for the embed to work.
          </p>
        </>
      )}
    </section>
  );
}
export function StatsPanel({ id, overlays }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    fetch(`/api/library/admin/ebooks/${id}/stats`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, refresh]);
  return (
    <section className="ebook-tool-panel">
      <div className="ebook-panel-heading">
        <div>
          <span className="ebook-kicker">UNDERSTAND YOUR READERS</span>
          <h2>View stats</h2>
        </div>
        <button onClick={() => setRefresh((v) => v + 1)}>Refresh stats</button>
      </div>
      {error && (
        <p className="ebook-error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Loading reading statistics…</p>}
      {data?.available === false && (
        <p className="ebook-notice">{data.reason}</p>
      )}
      {data?.available && (
        <>
          <div className="ebook-metrics">
            {[
              ["Reading sessions", data.sessions],
              ["Pages reached", data.pageReads],
              ["Media opened", data.mediaLoads],
            ].map(([label, value]) => (
              <article key={label}>
                <span>{label}</span>
                <strong>{value.toLocaleString()}</strong>
              </article>
            ))}
          </div>
          <p className="ebook-help">
            Counts begin when tracking is enabled. Pages and media count once
            per reading session. Sessions are not unique people. Admin previews
            are excluded.
          </p>
          <h3>Daily reading sessions · UTC</h3>
          {!data.byDay.length ? (
            <p>No reading sessions recorded yet.</p>
          ) : (
            <div className="ebook-stat-bars">
              {data.byDay.map((d) => (
                <div key={d.date}>
                  <span>{d.date}</span>
                  <i
                    style={{
                      width: `${Math.max(2, (d.count / Math.max(...data.byDay.map((v) => v.count))) * 100)}%`,
                    }}
                  />
                  <b>{d.count}</b>
                </div>
              ))}
            </div>
          )}
          <div className="ebook-stats-tables">
            <div>
              <h3>Pages reached</h3>
              <table>
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>Sessions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byPage.map((p) => (
                    <tr key={p.page}>
                      <td>Page {p.page}</td>
                      <td>{p.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3>Media opened</h3>
              <table>
                <thead>
                  <tr>
                    <th>Element</th>
                    <th>Sessions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byMedia.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {overlays.find((o) => o.id === m.id)?.label ||
                          "Removed element"}
                      </td>
                      <td>{m.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
export function ReplacePdfPanel({ dirty, busy, onReplace }) {
  const [file, setFile] = useState(null),
    [keep, setKeep] = useState(true);
  return (
    <section className="ebook-tool-panel">
      <span className="ebook-kicker">UPDATE YOUR SOURCE</span>
      <h2>Replace PDF</h2>
      <p>
        Upload a new version while keeping the ebook link, categories and reader
        design. Your current published PDF stays available until you publish the
        replacement.
      </p>
      {dirty && (
        <p className="ebook-notice">
          Save your current draft before replacing its PDF.
        </p>
      )}
      <label>
        New PDF · up to 20 MB / 300 pages
        <input
          type="file"
          accept="application/pdf,.pdf"
          disabled={busy}
          onChange={(e) => setFile(e.target.files[0] || null)}
        />
      </label>
      <label className="ebook-checkbox">
        <input
          type="checkbox"
          checked={keep}
          onChange={(e) => setKeep(e.target.checked)}
        />
        Keep elements and chapters that fit within the new page count
      </label>
      <p className="ebook-help">
        Check every retained element after replacing the PDF—its position may
        need adjusting on the new pages. Elements beyond the new page count are
        removed from the draft.
      </p>
      <button
        className="ebook-primary"
        disabled={busy || dirty || !file}
        onClick={() => onReplace(file, keep)}
      >
        Replace draft PDF
      </button>
    </section>
  );
}
