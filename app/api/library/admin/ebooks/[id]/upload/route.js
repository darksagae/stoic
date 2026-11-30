import {
  requireEbookAdmin,
  uploadEbookFile,
} from "@/lib/library/ebook-service";
import { sameOrigin } from "@/lib/library/admin";
import { failure } from "@/lib/library/http";
export const runtime = "nodejs";
export async function POST(request, { params }) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  if (!sameOrigin(request))
    return Response.json({ error: "Origin not accepted." }, { status: 403 });
  if (Number(request.headers.get("content-length")) > 22 * 1024 * 1024)
    return Response.json(
      { error: "Files must be 20 MB or smaller." },
      { status: 413 },
    );
  try {
    const form = await request.formData(),
      file = form.get("file"),
      kind = form.get("kind");
    if (
      !file ||
      typeof file.arrayBuffer !== "function" ||
      !["pdf", "video", "audio", "image"].includes(kind)
    )
      throw new Error("Choose a supported file.");
    return Response.json(await uploadEbookFile((await params).id, file, kind), {
      status: 201,
    });
  } catch (e) {
    return failure(e);
  }
}
