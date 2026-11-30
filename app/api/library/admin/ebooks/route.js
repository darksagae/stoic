import {
  listEbookRecords,
  requireEbookAdmin,
} from "@/lib/library/ebook-service";
import { failure } from "@/lib/library/http";
export const runtime = "nodejs";
export async function GET(request) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  try {
    return Response.json(
      { books: await listEbookRecords() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e, 503);
  }
}
