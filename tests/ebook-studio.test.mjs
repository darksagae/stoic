import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { get, put } from "../lib/library/store.js";
import {
  saveEbook,
  ebookDraft,
  publishedEbook,
  replaceEbookPdf,
} from "../lib/library/ebooks.js";
import {
  ebookSchema,
  DEFAULT_SETTINGS,
  safeEmbedUrl,
} from "../lib/library/ebook-schema.js";
import {
  validateReadingEvent,
  recordReadingEvent,
  ebookStats,
} from "../lib/library/ebook-stats.js";
import {
  writeEbook,
  readPublishedEbook,
  uploadEbookFile,
} from "../lib/library/ebook-service.js";
const root = await mkdtemp(join(tmpdir(), "stoic-studio-"));
process.env.LIBRARY_DATA_DIR = root;
const id = randomUUID(),
  oldFile = randomUUID(),
  newFile = randomUUID(),
  element = randomUUID();
put("files", { id: oldFile, mime: "application/pdf" });
put("files", { id: newFile, mime: "application/pdf" });
put("resources", {
  id,
  fileId: oldFile,
  status: "Published",
  title: "Studio test",
  version: 1,
});
const config = {
  pageCount: 4,
  settings: DEFAULT_SETTINGS,
  overlays: [
    {
      id: element,
      page: 2,
      kind: "video",
      label: "Lesson",
      url: "https://youtu.be/OxIIbA6_lgo",
      x: 10,
      y: 10,
      width: 50,
      height: 30,
    },
  ],
  contents: [{ title: "Last chapter", page: 4 }],
};
test("safe embeds extract only approved iframe sources and reject executable/image links", () => {
  assert.equal(
    safeEmbedUrl(
      '<iframe src="https://www.youtube.com/embed/OxIIbA6_lgo" onload="bad()"></iframe>',
    ),
    "https://www.youtube-nocookie.com/embed/OxIIbA6_lgo?autoplay=0",
  );
  assert.equal(
    safeEmbedUrl('<iframe src="javascript:alert(1)"></iframe>'),
    null,
  );
  assert.equal(
    safeEmbedUrl("https://docs.google.com.evil.test/presentation"),
    null,
  );
  assert.ok(safeEmbedUrl("https://docs.google.com/presentation/d/test/embed"));
  assert.equal(
    ebookSchema.safeParse({
      ...config,
      overlays: [
        {
          ...config.overlays[0],
          kind: "image",
          url: "https://example.com/image.png",
          linkUrl: "javascript:alert(1)",
        },
      ],
    }).success,
    false,
  );
  const parsed = ebookSchema.parse({
    ...config,
    settings: {
      ...DEFAULT_SETTINGS,
      fitToScreen: undefined,
      trackViews: undefined,
    },
  });
  assert.equal(parsed.settings.fitToScreen, true);
  assert.equal(parsed.settings.trackViews, true);
});
test("PDF replacement preserves the published PDF and link until republishing", () => {
  saveEbook(id, { revision: 0, fileId: oldFile, config, publish: true });
  const replaced = replaceEbookPdf(id, {
    revision: 1,
    fileId: newFile,
    pageCount: 2,
    keepLayout: true,
  });
  assert.equal(replaced.draft.fileId, newFile);
  assert.equal(replaced.draft.overlays.length, 1);
  assert.equal(replaced.draft.contents.length, 0);
  assert.equal(publishedEbook(id).fileId, oldFile);
  assert.equal(get("resources", id).fileId, oldFile);
  saveEbook(id, {
    revision: 2,
    fileId: newFile,
    config: replaced.draft,
    publish: false,
  });
  assert.equal(publishedEbook(id).fileId, oldFile);
  saveEbook(id, {
    revision: 3,
    fileId: newFile,
    config: ebookDraft(id).draft,
    publish: true,
  });
  assert.equal(publishedEbook(id).fileId, newFile);
  assert.equal(get("resources", id).pages, 2);
  assert.equal(ebookDraft(id).draft.fileId, newFile);
});
test("statistics deduplicate sessions, reached pages and media without counting previews", () => {
  const book = publishedEbook(id),
    session = randomUUID();
  for (const input of [
    { kind: "open" },
    { kind: "open" },
    { kind: "page", page: 1 },
    { kind: "page", page: 1 },
    { kind: "page", page: 2 },
    { kind: "media", elementId: element },
    { kind: "media", elementId: element },
  ])
    recordReadingEvent(book, validateReadingEvent(book, { session, ...input }));
  const stats = ebookStats(id);
  assert.equal(stats.sessions, 1);
  assert.equal(stats.pageReads, 2);
  assert.equal(stats.mediaLoads, 1);
  assert.deepEqual(stats.byPage, [
    { page: 1, count: 1 },
    { page: 2, count: 1 },
  ]);
  assert.throws(
    () => validateReadingEvent(book, { session, kind: "page", page: 3 }),
    /Unknown page/,
  );
  assert.throws(
    () =>
      validateReadingEvent(book, {
        session,
        kind: "media",
        elementId: randomUUID(),
      }),
    /Unknown media/,
  );
});
test("uploads check actual content before accepting a media kind", async () => {
  await assert.rejects(
    () =>
      uploadEbookFile(
        id,
        new File(["<svg></svg>"], "fake.png", { type: "image/png" }),
        "image",
      ),
    /Use PDF/,
  );
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO2pTL8AAAAASUVORK5CYII=",
    "base64",
  );
  await assert.rejects(
    () => uploadEbookFile(id, new File([png], "x.png"), "video"),
    /Choose a video/,
  );
  const saved = await uploadEbookFile(id, new File([png], "x.png"), "image");
  assert.equal(saved.file.kind, "image");
  assert.ok(get("media", saved.file.id));
});
test("cloud saves use optimistic revisions and published reads pick up changes without a build", async () => {
  const originalFetch = globalThis.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only-not-a-real-key";
  let stored = null,
    revision = 0;
  globalThis.fetch = async (url, options) => {
    assert.ok(String(url).startsWith("https://example.supabase.co/"));
    assert.equal(
      options.headers.Authorization,
      "Bearer test-only-not-a-real-key",
    );
    if (String(url).includes("/rest/v1/stoic_ebooks?"))
      return Response.json(
        stored ? [{ data: structuredClone(stored), revision }] : [],
      );
    if (String(url).endsWith("/rpc/stoic_save_ebook")) {
      const args = JSON.parse(options.body);
      if (args.p_expected !== revision) return Response.json(null);
      stored = args.p_data;
      revision++;
      return Response.json(revision);
    }
    throw new Error("Unexpected cloud endpoint.");
  };
  try {
    const current = ebookDraft(id),
      saved = await writeEbook(id, {
        revision: current.revision,
        fileId: current.draft.fileId,
        config: {
          ...current.draft,
          settings: { ...DEFAULT_SETTINGS, background: "#123456" },
        },
        publish: true,
      });
    assert.equal(saved.storageRevision, 1);
    assert.equal((await readPublishedEbook(id)).settings.background, "#123456");
    await assert.rejects(
      () =>
        writeEbook(id, {
          revision: current.revision,
          fileId: current.draft.fileId,
          config: current.draft,
          publish: false,
        }),
      /another session/,
    );
    globalThis.fetch = async () => new Response("", { status: 503 });
    await assert.rejects(() => readPublishedEbook(id), /unavailable/);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});
after(() => rm(root, { recursive: true, force: true }));
