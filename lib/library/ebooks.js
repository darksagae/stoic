import { get, put, transaction, audit } from "./store.js";
import { ebookSchema, DEFAULT_SETTINGS } from "./ebook-schema.js";
export function ebookDraft(id) {
  const resource = get("resources", id);
  if (!resource)
    throw new Error(
      "Save the note and its categories before opening the ebook studio.",
    );
  const saved = get("ebooks", id);
  if (saved?.draft.fileId === resource.fileId) return { resource, ...saved };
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
    if (input.fileId !== current.resource.fileId)
      throw new Error("The PDF has changed. Reload the studio.");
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
    const draft = { ...config, fileId: current.resource.fileId };
    const now = new Date().toISOString();
    const saved = put("ebooks", {
      id,
      revision: current.revision + 1,
      draft,
      published: input.publish
        ? { ...draft, publishedAt: now }
        : current.published,
      updatedAt: now,
    });
    audit(input.publish ? "ebook-published" : "ebook-draft-saved", id);
    return { resource: current.resource, ...saved };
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
      published: null,
      updatedAt: new Date().toISOString(),
    });
    audit("ebook-unpublished", id);
    return { resource: current.resource, ...saved };
  });
}
