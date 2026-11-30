import { notFound } from "next/navigation";
import Link from "next/link";
import { get } from "@/lib/library/store";
import { publicResource } from "@/lib/library/catalogue";
import { readPublishedEbook, readEbookFile } from "@/lib/library/ebook-service";
import EbookReader from "@/app/components/ebooks/EbookReader";
import ResourceSave from "../../../components/library/ResourceSave";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export default async function ResourcePage({ params }) {
  const r = publicResource(get("resources", (await params).id));
  if (!r) notFound();
  const ebook = await readPublishedEbook(r.id);
  const readerFile = ebook ? await readEbookFile(r.id, ebook.fileId) : null;
  const pages = ebook?.pageCount || r.pages,
    size = readerFile?.size || r.size;
  return (
    <main className="lib-page section">
      <nav className="lib-breadcrumb">
        <Link href="/library">Library</Link>
        <span>/</span>
        <span>Resource</span>
      </nav>
      <header className="lib-hero">
        <span className="lib-kicker">{r.type} · FREE RESOURCE</span>
        <h1>{r.title}</h1>
        <p>{r.description}</p>
      </header>
      <dl className="lib-metadata">
        <div>
          <dt>Author / source</dt>
          <dd>{r.author}</dd>
        </div>
        <div>
          <dt>Pages &amp; file size</dt>
          <dd>
            {pages ? `${pages} pages · ` : ""}
            {(size / 1024 / 1024).toFixed(1)} MB · PDF
          </dd>
        </div>
        <div>
          <dt>Academic year</dt>
          <dd>{r.academicYear || "Not specified"}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{r.updatedAt.slice(0, 10)}</dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd>{r.version}</dd>
        </div>
        <div>
          <dt>Access</dt>
          <dd>Free</dd>
        </div>
      </dl>
      <div className="lib-nav">
        {ebook && (
          <Link href={`/library/ebooks/${r.id}`} className="lib-button">
            Read interactive ebook →
          </Link>
        )}
        <a href={r.downloadUrl} download className="lib-button">
          Download PDF
        </a>
        <a
          href={r.previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="lib-button light"
        >
          Open PDF preview
        </a>
        <ResourceSave id={r.id} />
      </div>
      <h2>Applies to</h2>
      {r.schoolTags.map((t) => (
        <p className="lib-placement" key={t.classSlug + t.subject}>
          <Link href={`/category/${t.classSlug}`}>
            {t.classSlug.replaceAll("-", " ")} · {t.subject}
          </Link>
        </p>
      ))}
      {r.placementIds.map((id) => {
        const p = get("placements", id);
        const c = p && get("courses", p.courseId);
        return c ? (
          <p className="lib-placement" key={id}>
            <Link
              className="lib-text-link"
              href={`/library/courses/${c.id}?programmeId=${p.programmeId}`}
            >
              {c.code ? `${c.code} · ` : ""}
              {c.title}
            </Link>
            <br />
            {[p.year && `Year ${p.year}`, p.period].filter(Boolean).join(" · ")}
          </p>
        ) : null;
      })}
      <p className="lib-notice">
        Notes are uploaded and categorized manually by the notes manager.
      </p>
      {ebook ? (
        <EbookReader book={ebook} />
      ) : (
        <iframe
          className="lib-preview"
          src={r.previewUrl}
          title={`Preview of ${r.title}`}
        />
      )}
    </main>
  );
}
