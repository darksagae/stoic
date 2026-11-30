"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import "./ebooks.css";
export default function EbookDashboard() {
  const [auth, setAuth] = useState(null),
    [ready, setReady] = useState(true),
    [books, setBooks] = useState([]),
    [key, setKey] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    const r = await fetch("/api/library/admin/ebooks"),
      d = await r.json();
    if (!r.ok) throw new Error(d.error);
    setBooks(d.books);
  }
  useEffect(() => {
    fetch("/api/library/admin/session")
      .then((r) => r.json())
      .then(async (s) => {
        setReady(s.storageReady !== false);
        setAuth(s.authenticated);
        if (s.authenticated && s.storageReady !== false) await load();
      })
      .catch((e) => setError(e.message));
  }, []);
  return (
    <main className="ebook-studio">
      <section className="ebook-tool-panel">
        <span className="ebook-kicker">STOIC LABS / ADMIN</span>
        <h1>Ebook studio</h1>
        <p>
          Edit page content, customize your reader, replace PDFs, embed books
          and see reading statistics.
        </p>
        {!ready ? (
          <div className="ebook-notice">
            <h2>Connect live ebook storage</h2>
            <p>
              The published ebook is available, but this Vercel project does not
              yet have shared storage for saving admin changes or statistics.
              Configure the Supabase connection and operator key described in
              EBOOK_CLOUD_SETUP.md. Your uploaded files and changes will then
              persist across deployments.
            </p>
          </div>
        ) : auth === null ? (
          <p role="status">Checking sign-in…</p>
        ) : !auth ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const r = await fetch("/api/library/admin/session", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ key }),
                  }),
                  d = await r.json();
                if (!r.ok) throw new Error(d.error);
                setKey("");
                setAuth(true);
                await load();
              } catch (e) {
                setError(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Operator key
              <input
                type="password"
                required
                value={key}
                autoComplete="current-password"
                onChange={(e) => setKey(e.target.value)}
              />
            </label>
            <button disabled={busy}>Sign in</button>
          </form>
        ) : (
          <>
            <div className="ebook-panel-heading">
              <p>{books.length} ebooks</p>
              <button
                onClick={async () => {
                  await fetch("/api/library/admin/session", {
                    method: "DELETE",
                  });
                  setAuth(false);
                  setBooks([]);
                }}
              >
                Sign out
              </button>
            </div>
            <div className="ebook-dashboard-books">
              {books.map((book) => (
                <article key={book.id}>
                  <span className="ebook-kicker">
                    {book.status} · {book.pages || "—"} pages
                  </span>
                  <h2>{book.title}</h2>
                  <nav>
                    {[
                      "Editor",
                      "Embed",
                      "View stats",
                      "Replace PDF",
                      "Customize",
                    ].map((panel) => (
                      <Link
                        key={panel}
                        href={`/library/manage/ebooks/${book.id}?panel=${encodeURIComponent(panel)}`}
                      >
                        {panel}
                      </Link>
                    ))}
                  </nav>
                </article>
              ))}
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="ebook-error">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
