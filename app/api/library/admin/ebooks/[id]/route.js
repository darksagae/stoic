import { ebookDraft, saveEbook, unpublishEbook } from "@/lib/library/ebooks";
import { requireAdmin, jsonInput, failure } from "@/lib/library/http";
export const runtime = "nodejs";
export async function GET(request, { params }) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    return Response.json(ebookDraft((await params).id), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return failure(e, 404);
  }
}
export async function PUT(request, { params }) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    const input = await jsonInput(request, 1800000);
    if (typeof input.publish !== "boolean" || !Number.isInteger(input.revision))
      throw new Error("Invalid save request.");
    return Response.json(saveEbook((await params).id, input));
  } catch (e) {
    return failure(
      e,
      /another session|PDF has changed/.test(e.message) ? 409 : 400,
    );
  }
}
export async function DELETE(request, { params }) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    await jsonInput(request);
    return Response.json(unpublishEbook((await params).id));
  } catch (e) {
    return failure(e);
  }
}
