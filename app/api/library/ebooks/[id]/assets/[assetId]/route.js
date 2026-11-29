import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { get, libraryRoot } from "@/lib/library/store";
import { isLibraryAdmin } from "@/lib/library/admin";
import { ebookDraft, publishedEbook } from "@/lib/library/ebooks";
export const runtime = "nodejs";
export async function GET(request, { params }) {
  const { id, assetId } = await params;
  const draft = new URL(request.url).searchParams.get("draft") === "1";
  if (draft && !isLibraryAdmin(request))
    return new Response("Sign in required.", { status: 401 });
  let book;
  try {
    book = draft ? ebookDraft(id).draft : publishedEbook(id);
  } catch {}
  const asset = get("media", assetId);
  if (!book || !asset || !book.overlays.some((o) => o.assetId === assetId))
    return new Response("Media not found.", { status: 404 });
  try {
    const bytes = await readFile(join(libraryRoot(), "media", assetId));
    const headers = {
      "Content-Type": asset.mime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    };
    const range = request.headers.get("range");
    if (range) {
      const m = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!m)
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${bytes.length}` },
        });
      const start = Number(m[1]),
        end = Math.min(
          m[2] ? Number(m[2]) : bytes.length - 1,
          bytes.length - 1,
        );
      if (start > end)
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${bytes.length}` },
        });
      headers["Content-Range"] = `bytes ${start}-${end}/${bytes.length}`;
      headers["Content-Length"] = String(end - start + 1);
      return new Response(bytes.subarray(start, end + 1), {
        status: 206,
        headers,
      });
    }
    return new Response(bytes, {
      headers: { ...headers, "Content-Length": String(bytes.length) },
    });
  } catch {
    return new Response("Media unavailable.", { status: 503 });
  }
}
