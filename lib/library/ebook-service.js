import { validateTeaching } from "./teaching.js";
import { randomUUID, createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { all, get, put, libraryRoot } from "./store.js";
import {
  ebookDraft,
  saveEbook,
  unpublishEbook,
  publishedEbook,
  replaceEbookPdf,
} from "./ebooks.js";
import { ebookSchema, DEFAULT_SETTINGS } from "./ebook-schema.js";
import {
  cloudEbooksConfigured,
  cloudGetBook,
  cloudListBooks,
  cloudSaveBook,
  cloudStoreFile,
  cloudRecordEvent,
  cloudStats,
} from "./ebook-cloud.js";
import { isLibraryAdmin } from "./admin.js";
import { isStudentPreview } from "./preview.js";
import {
  ebookStats,
  recordReadingEvent,
  summarizeSessions,
  validateReadingEvent,
} from "./ebook-stats.js";
export function requireEbookAdmin(request) {
  if (isStudentPreview() && !cloudEbooksConfigured())
    return Response.json(
      {
        error:
          "Live ebook editing needs shared storage. Configure Supabase and ADMIN_API_SECRET in Vercel; see EBOOK_CLOUD_SETUP.md.",
      },
      { status: 503 },
    );
  return isLibraryAdmin(request)
    ? null
    : Response.json({ error: "Admin sign-in required." }, { status: 401 });
}
function baseline(id) {
  const record = ebookDraft(id);
  return {
    ...record,
    files: [get("files", record.draft.fileId)].filter(Boolean),
    media: [],
  };
}
export async function readEbookRecord(id) {
  if (cloudEbooksConfigured()) {
    const saved = await cloudGetBook(id);
    if (saved) return saved;
  }
  return baseline(id);
}
export async function listEbookRecords() {
  const map = new Map(
    all("resources").map((r) => [
      r.id,
      { id: r.id, title: r.title, status: r.status, pages: r.pages },
    ]),
  );
  if (cloudEbooksConfigured())
    for (const r of await cloudListBooks())
      map.set(r.id, {
        id: r.id,
        title: r.resource.title,
        status: r.published ? "Published" : "Draft",
        pages: r.draft.pageCount,
      });
  return [...map.values()];
}
export async function readPublishedEbook(id) {
  if (!cloudEbooksConfigured()) return publishedEbook(id);
  const record = await cloudGetBook(id);
  if (!record) return publishedEbook(id);
  if (record.resource.status !== "Published" || !record.published) return null;
  return { id, title: record.resource.title, ...record.published };
}
export async function readEbookFile(id, fileId, kind = "files") {
  if (cloudEbooksConfigured()) {
    const r = await readEbookRecord(id);
    const found = (r[kind] || []).find((f) => f.id === fileId);
    if (found) return found;
  }
  return get(kind, fileId);
}
export async function writeEbook(id, input) {
  if (!cloudEbooksConfigured()) return saveEbook(id, input);
  const config = ebookSchema.parse(input.config),
    current = await readEbookRecord(id);
  if (input.revision !== current.revision)
    throw new Error(
      "This ebook changed in another session. Reload before saving.",
    );
  if (input.fileId !== current.draft.fileId)
    throw new Error("The PDF has changed. Reload the studio.");
  validateTeaching(config,current.media||[],input.publish);
  for (const o of config.overlays)
    if (
      o.assetId &&
      !(current.media || []).some(
        (m) => m.id === o.assetId && m.kind === o.kind,
      )
    )
      throw new Error(
        "An element references missing or incompatible uploaded media.",
      );
  if (input.publish && current.resource.status !== "Published")
    throw new Error(
      "Publish the note before publishing its interactive reader.",
    );
  const now = new Date().toISOString(),
    draft = { ...config, fileId: current.draft.fileId };
  return cloudSaveBook({
    ...current,
    revision: current.revision + 1,
    draft,
    published: input.publish
      ? { ...draft, publishedAt: now }
      : current.published,
    resource: input.publish
      ? {
          ...current.resource,
          fileId: draft.fileId,
          pages: draft.pageCount,
          updatedAt: now,
        }
      : current.resource,
    updatedAt: now,
  });
}
export async function withdrawEbook(id) {
  if (!cloudEbooksConfigured()) return unpublishEbook(id);
  const current = await readEbookRecord(id);
  return cloudSaveBook({
    ...current,
    revision: current.revision + 1,
    published: null,
    updatedAt: new Date().toISOString(),
  });
}
export async function replacePdf(id, input) {
  if (!cloudEbooksConfigured()) return replaceEbookPdf(id, input);
  const current = await readEbookRecord(id);
  if (input.revision !== current.revision)
    throw new Error(
      "This ebook changed in another session. Reload before replacing its PDF.",
    );
  if (
    !Number.isInteger(input.pageCount) ||
    input.pageCount < 1 ||
    input.pageCount > 300 ||
    !current.files.some((f) => f.id === input.fileId)
  )
    throw new Error("Upload a valid PDF of up to 300 pages.");
  return cloudSaveBook({
    ...current,
    revision: current.revision + 1,
    draft: {
      ...current.draft,
      fileId: input.fileId,
      pageCount: input.pageCount,
      overlays: input.keepLayout
        ? current.draft.overlays.filter((o) => o.page <= input.pageCount)
        : [],
      contents: input.keepLayout
        ? current.draft.contents.filter((c) => c.page <= input.pageCount)
        : [],
    },
    updatedAt: new Date().toISOString(),
  });
}
export async function uploadEbookFile(bookId, file, expected) {
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!bytes.length || bytes.length > 20 * 1024 * 1024)
    throw new Error("Files must be 20 MB or smaller.");
  let kind, mime;
  if (
    bytes.subarray(0, 5).toString() === "%PDF-" &&
    bytes.subarray(-2048).includes(Buffer.from("%%EOF"))
  ) {
    kind = "pdf";
    mime = "application/pdf";
  } else if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    kind = "image";
    mime = "image/png";
  } else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    kind = "image";
    mime = "image/jpeg";
  } else if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    kind = "image";
    mime = "image/webp";
  } else if (bytes.toString("ascii", 4, 8) === "ftyp") {
    kind = "video";
    mime = "video/mp4";
  } else if (bytes.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163]))) {
    kind = "video";
    mime = "video/webm";
  } else if (bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WAVE") {
    kind="audio"; mime="audio/wav";
  } else if (
    bytes.toString("ascii", 0, 3) === "ID3" ||
    (bytes[0] === 255 && (bytes[1] & 224) === 224)
  ) {
    kind = "audio";
    mime = "audio/mpeg";
  } else throw new Error("Use PDF, PNG, JPEG, WebP, MP3, MP4 or WebM.");
  if (kind !== expected) throw new Error(`Choose a ${expected} file.`);
  let record = {
    id: randomUUID(),
    kind,
    mime,
    name: file.name.slice(0, 200),
    size: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    createdAt: new Date().toISOString(),
  };
  if (cloudEbooksConfigured()) {
    const current = await readEbookRecord(bookId);
    record = await cloudStoreFile(bookId, record, bytes);
    const collection = kind === "pdf" ? "files" : "media";
    const saved = await cloudSaveBook({
      ...current,
      revision: current.revision + 1,
      [collection]: [...(current[collection] || []), record],
    });
    return { file: record, record: saved };
  }
  const collection = kind === "pdf" ? "files" : "media",
    folder = kind === "pdf" ? "files" : "media";
  await mkdir(join(libraryRoot(), folder), { recursive: true, mode: 0o700 });
  await writeFile(
    join(
      libraryRoot(),
      folder,
      kind === "pdf" ? record.sha256 + ".pdf" : record.id,
    ),
    bytes,
    { mode: 0o600 },
  );
  put(collection, record);
  return { file: record };
}
export async function recordEbookEvent(id, input) {
  const book = await readPublishedEbook(id);
  if (!book || book.settings.trackViews === false) return null;
  const event = validateReadingEvent(book, input);
  if (cloudEbooksConfigured()) await cloudRecordEvent(id, event);
  else if (!isStudentPreview()) recordReadingEvent(book, event);
  else return null;
  return { ok: true };
}
export async function readEbookStats(id) {
  if (cloudEbooksConfigured()) {
    return { available: true, ...(await cloudStats(id)) };
  }
  if (isStudentPreview())
    return {
      available: false,
      reason:
        "View statistics need shared cloud storage on Vercel. No live counts are being stored yet.",
    };
  return { available: true, ...ebookStats(id) };
}
