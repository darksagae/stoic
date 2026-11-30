import { requireEbookAdmin } from "@/lib/library/ebook-service";
import { jsonInput, failure } from "@/lib/library/http";
import { draftLesson, draftStatus } from "@/lib/library/ai-drafting";
export const runtime = "nodejs";
export function GET(request) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  return Response.json(draftStatus(), {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(request) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  try {
    return Response.json({
      lesson: await draftLesson(await jsonInput(request, 60000)),
      reviewRequired: true,
    });
  } catch (e) {
    return failure(e);
  }
}
