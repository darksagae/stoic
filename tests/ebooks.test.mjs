import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { put, get } from "../lib/library/store.js";
import {
  ebookDraft,
  saveEbook,
  publishedEbook,
  unpublishEbook,
} from "../lib/library/ebooks.js";
import {
  ebookSchema,
  DEFAULT_SETTINGS,
  videoEmbed,
} from "../lib/library/ebook-schema.js";
const root = await mkdtemp(join(tmpdir(), "stoic-ebooks-"));
process.env.LIBRARY_DATA_DIR = root;
const id = randomUUID(),
  fileId = randomUUID();
put("files", { id: fileId });
put("resources", { id, fileId, title: "Test ebook", status: "Published" });
const config = {
  pageCount: 4,
  settings: DEFAULT_SETTINGS,
  overlays: [],
  contents: [{ title: "Introduction", page: 1 }],
};
const save = (revision, c = config, publish = false) =>
  saveEbook(id, { revision, fileId, config: c, publish });
test("new ebook starts as a private draft; publishing creates a separate snapshot", () => {
  assert.equal(ebookDraft(id).revision, 0);
  assert.equal(publishedEbook(id), null);
  save(0);
  assert.equal(publishedEbook(id), null);
  save(1, config, true);
  assert.equal(publishedEbook(id).pageCount, 4);
  save(2, { ...config, contents: [{ title: "Draft chapter", page: 3 }] });
  assert.equal(ebookDraft(id).draft.contents[0].title, "Draft chapter");
  assert.equal(publishedEbook(id).contents[0].title, "Introduction");
});
test("stale edits fail without overwriting a newer draft", () => {
  const before = ebookDraft(id);
  assert.throws(() => save(0), /another session/);
  assert.deepEqual(ebookDraft(id), before);
});
test("unsafe URLs, duplicate IDs and off-page placements are rejected", () => {
  const o = {
    id: randomUUID(),
    page: 1,
    kind: "link",
    label: "Read more",
    url: "javascript:alert(1)",
    x: 10,
    y: 10,
    width: 40,
    height: 10,
  };
  assert.equal(
    ebookSchema.safeParse({ ...config, overlays: [o] }).success,
    false,
  );
  o.url = "https://example.com";
  assert.equal(
    ebookSchema.safeParse({ ...config, overlays: [o] }).success,
    true,
  );
  assert.equal(
    ebookSchema.safeParse({ ...config, overlays: [o, o] }).success,
    false,
  );
  assert.equal(
    ebookSchema.safeParse({ ...config, overlays: [{ ...o, x: 90 }] }).success,
    false,
  );
  assert.equal(
    ebookSchema.safeParse({ ...config, overlays: [{ ...o, page: 5 }] }).success,
    false,
  );
  assert.equal(
    videoEmbed("https://youtu.be/OxIIbA6_lgo?x=y"),
    "https://www.youtube-nocookie.com/embed/OxIIbA6_lgo?autoplay=0",
  );
  assert.equal(
    videoEmbed("https://www.youtube.com.evil.test/watch?v=OxIIbA6_lgo"),
    null,
  );
  assert.equal(
    videoEmbed("https://vimeo.com/12345"),
    "https://player.vimeo.com/video/12345?autoplay=0&dnt=1",
  );
});
test("media references must match uploaded file type", () => {
  const o = {
    id: randomUUID(),
    page: 1,
    kind: "video",
    label: "Lesson",
    assetId: randomUUID(),
    x: 10,
    y: 10,
    width: 40,
    height: 30,
  };
  assert.throws(
    () => save(3, { ...config, overlays: [o] }),
    /missing or incompatible/,
  );
  put("media", { id: o.assetId, kind: "image" });
  assert.throws(
    () => save(3, { ...config, overlays: [o] }),
    /missing or incompatible/,
  );
  put("media", { id: o.assetId, kind: "video" });
  save(3, { ...config, overlays: [o] }, true);
  assert.equal(publishedEbook(id).overlays.length, 1);
});
test("unpublish removes reader without deleting the note or draft", () => {
  unpublishEbook(id);
  assert.equal(publishedEbook(id), null);
  assert.equal(ebookDraft(id).draft.overlays.length, 1);
  assert.equal(get("resources", id).status, "Published");
});
test("changing source PDF invalidates prior reader and starts a fresh draft", () => {
  const current = ebookDraft(id);
  save(current.revision, config, true);
  put("resources", { ...get("resources", id), fileId: randomUUID() });
  assert.equal(publishedEbook(id), null);
  assert.deepEqual(ebookDraft(id).draft.overlays, []);
  assert.throws(
    () =>
      saveEbook(id, {
        revision: ebookDraft(id).revision,
        fileId,
        config,
        publish: true,
      }),
    /PDF has changed/,
  );
});
test("draft notes cannot publish an interactive reader", () => {
  const r = get("resources", id);
  put("resources", { ...r, status: "Draft" });
  assert.throws(
    () =>
      saveEbook(id, {
        revision: ebookDraft(id).revision,
        fileId: r.fileId,
        config,
        publish: true,
      }),
    /Publish the note/,
  );
});
after(() => rm(root, { recursive: true, force: true }));
