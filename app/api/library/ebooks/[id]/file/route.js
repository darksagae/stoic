import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { get, libraryRoot } from "@/lib/library/store";
import { isLibraryAdmin } from "@/lib/library/admin";
import { ebookDraft, publishedEbook } from "@/lib/library/ebooks";
export const runtime = "nodejs";
export async function GET(request, { params }) {
  const { id } = await params;
  const draft = new URL(request.url).searchParams.get("draft") === "1";
  if (draft && !isLibraryAdmin(request))
    return new Response("Sign in required.", { status: 401 });
  let book;
  try {
    book = draft ? ebookDraft(id).draft : publishedEbook(id);
  } catch {}
  if (!book) return new Response("Ebook not found.", { status: 404 });
  const file = get("files", book.fileId);
  if (!file) return new Response("PDF not found.", { status: 404 });
  if (file.publicUrl) return new Response(null, { status: 307, headers: { Location: file.publicUrl, 'Cache-Control': 'no-store' } });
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
