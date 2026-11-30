import { requireEbookAdmin, replacePdf } from "@/lib/library/ebook-service";
import { jsonInput, failure } from "@/lib/library/http";
export const runtime = "nodejs";
export async function POST(request, { params }) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  try {
    return Response.json(
      await replacePdf((await params).id, await jsonInput(request)),
    );
  } catch (e) {
    return failure(e, /another session/.test(e.message) ? 409 : 400);
  }
}
