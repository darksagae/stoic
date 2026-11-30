import { validateTeaching } from "./teaching.js";
import { get, put, transaction, audit } from "./store.js";
import { ebookSchema, DEFAULT_SETTINGS } from "./ebook-schema.js";
export function ebookDraft(id) {
  const resource = get("resources", id);
  if (!resource)
    throw new Error(
      "Save the note and its categories before opening the ebook studio.",
    );
  const saved = get("ebooks", id);
  if (saved && (saved.sourceFileId || saved.draft.fileId) === resource.fileId)
    return { resource, ...saved };
  return {
    resource,
    id,
    revision: saved?.revision || 0,
    draft: {
      fileId: resource.fileId,
      pageCount: 1,
      settings: DEFAULT_SETTINGS,
      overlays: [],
      contents: [],
    },
    published: saved?.published || null,
  };
}
export function saveEbook(id, input) {
  const config = ebookSchema.parse(input.config);
  return transaction(() => {
    const current = ebookDraft(id);
    if (input.revision !== current.revision)
      throw new Error(
        "This ebook changed in another session. Reload before saving.",
      );
    if (input.fileId !== current.draft.fileId)
      throw new Error("The PDF has changed. Reload the studio.");
    validateTeaching(config, config.overlays.flatMap(o=>(o.teaching?.lines||[]).map(l=>get("media",l.assetId))).filter(Boolean), input.publish);
    for (const o of config.overlays)
      if (o.assetId) {
        const a = get("media", o.assetId);
        if (!a || a.kind !== o.kind)
          throw new Error(
            "An element references missing or incompatible uploaded media.",
          );
      }
    if (input.publish && current.resource.status !== "Published")
      throw new Error(
        "Publish the note in the notes manager before publishing its interactive reader.",
      );
    const draft = { ...config, fileId: current.draft.fileId };
    const now = new Date().toISOString();
    if (input.publish && current.resource.fileId !== draft.fileId)
      put("resources", {
        ...current.resource,
        fileId: draft.fileId,
        pages: draft.pageCount,
        updatedAt: now,
        version: current.resource.version + 1,
      });
    const saved = put("ebooks", {
      id,
      sourceFileId: input.publish ? draft.fileId : current.resource.fileId,
      revision: current.revision + 1,
      draft,
      published: input.publish
        ? { ...draft, publishedAt: now }
        : current.published,
      updatedAt: now,
    });
    audit(input.publish ? "ebook-published" : "ebook-draft-saved", id);
    return { resource: get("resources", id), ...saved };
  });
}
export function publishedEbook(id) {
  const resource = get("resources", id);
  const book = get("ebooks", id);
  if (
    !resource ||
    resource.status !== "Published" ||
    !book?.published ||
    book.published.fileId !== resource.fileId
  )
    return null;
  return { id, title: resource.title, ...book.published };
}
export function unpublishEbook(id) {
  return transaction(() => {
    const current = ebookDraft(id);
    const saved = put("ebooks", {
      id,
      revision: current.revision + 1,
      draft: current.draft,
      sourceFileId: current.resource.fileId,
      published: null,
      updatedAt: new Date().toISOString(),
    });
    audit("ebook-unpublished", id);
    return { resource: current.resource, ...saved };
  });
}

export function replaceEbookPdf(
  id,
  { fileId, pageCount, revision, keepLayout },
) {
  if (
    !Number.isInteger(pageCount) ||
    pageCount < 1 ||
    pageCount > 300 ||
    !get("files", fileId)
  )
    throw new Error("Upload a valid PDF of up to 300 pages.");
  return transaction(() => {
    const current = ebookDraft(id);
    if (revision !== current.revision)
      throw new Error(
        "This ebook changed in another session. Reload before replacing its PDF.",
      );
    const draft = {
      ...current.draft,
      fileId,
      pageCount,
      overlays: keepLayout
        ? current.draft.overlays.filter((o) => o.page <= pageCount)
        : [],
      contents: keepLayout
        ? current.draft.contents.filter((c) => c.page <= pageCount)
        : [],
    };
    const saved = put("ebooks", {
      id,
      revision: current.revision + 1,
      sourceFileId: current.resource.fileId,
      draft,
      published: current.published,
      updatedAt: new Date().toISOString(),
    });
    audit("ebook-pdf-replaced", id);
    return { resource: current.resource, ...saved };
  });
}
