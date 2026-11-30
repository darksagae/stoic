import { teachingAssets } from "@/lib/library/teaching";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { get, libraryRoot } from "@/lib/library/store";
import { isLibraryAdmin } from "@/lib/library/admin";
import {
  readEbookRecord,
  readPublishedEbook,
  readEbookFile,
} from "@/lib/library/ebook-service";
import { cloudReadFile } from "@/lib/library/ebook-cloud";
export const runtime = "nodejs";
export async function GET(request, { params }) {
  const { id, assetId } = await params;
  const draft = new URL(request.url).searchParams.get("draft") === "1";
  if (draft && !isLibraryAdmin(request))
    return new Response("Sign in required.", { status: 401 });
  let book;
  try {
    book = draft
      ? (await readEbookRecord(id)).draft
      : await readPublishedEbook(id);
  } catch {}
  const asset = await readEbookFile(id, assetId, "media");
  if (!book || !asset || (!draft && !(book.overlays.some((o) => o.assetId === assetId) || teachingAssets(book).includes(assetId))))
    return new Response("Media not found.", { status: 404 });
  if (asset.storagePath) {
    try {
      const upstream = await cloudReadFile(asset, request.headers.get("range"));
      const headers = new Headers({
        "Content-Type": asset.mime,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      });
      for (const h of ["content-length", "content-range", "accept-ranges"])
        if (upstream.headers.has(h)) headers.set(h, upstream.headers.get(h));
      return new Response(upstream.body, { status: upstream.status, headers });
    } catch {
      return new Response("Media unavailable.", { status: 503 });
    }
  }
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
