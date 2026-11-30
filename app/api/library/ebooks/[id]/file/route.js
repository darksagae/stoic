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
  const { id } = await params;
  const draft = new URL(request.url).searchParams.get("draft") === "1";
  if (draft && !isLibraryAdmin(request))
    return new Response("Sign in required.", { status: 401 });
  let book;
  try {
    book = draft
      ? (await readEbookRecord(id)).draft
      : await readPublishedEbook(id);
  } catch {}
  if (!book) return new Response("Ebook not found.", { status: 404 });
  const file = await readEbookFile(id, book.fileId);
  if (!file) return new Response("PDF not found.", { status: 404 });
  if (file.storagePath) {
    try {
      const upstream = await cloudReadFile(file, request.headers.get("range"));
      const headers = new Headers({
        "Content-Type": file.mime,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      });
      for (const h of ["content-length", "content-range", "accept-ranges"])
        if (upstream.headers.has(h)) headers.set(h, upstream.headers.get(h));
      return new Response(upstream.body, { status: upstream.status, headers });
    } catch {
      return new Response("PDF unavailable.", { status: 503 });
    }
  }
  if (file.publicUrl)
    return new Response(null, {
      status: 307,
      headers: { Location: file.publicUrl, "Cache-Control": "no-store" },
    });
  try {
    const bytes = await readFile(
      join(libraryRoot(), "files", file.sha256 + ".pdf"),
    );
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox",
      },
    });
  } catch {
    return new Response("PDF unavailable.", { status: 503 });
  }
}
