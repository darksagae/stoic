import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { put, libraryRoot } from "@/lib/library/store";
import { requireAdmin } from "@/lib/library/http";
import { sameOrigin } from "@/lib/library/admin";
export const runtime = "nodejs";
export async function POST(request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  if (!sameOrigin(request))
    return Response.json({ error: "Origin not accepted." }, { status: 403 });
  if (Number(request.headers.get("content-length")) > 22 * 1024 * 1024)
    return Response.json(
      { error: "Media must be 20 MB or smaller." },
      { status: 413 },
    );
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (
      !file ||
      typeof file.arrayBuffer !== "function" ||
      !file.size ||
      file.size > 20 * 1024 * 1024
    )
      throw new Error("Choose an image, MP3, MP4 or WebM file up to 20 MB.");
    const b = Buffer.from(await file.arrayBuffer());
    let mime, kind;
    if (
      b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ) {
      mime = "image/png";
      kind = "image";
    } else if (b[0] === 255 && b[1] === 216 && b[2] === 255) {
      mime = "image/jpeg";
      kind = "image";
    } else if (
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP"
    ) {
      mime = "image/webp";
      kind = "image";
    } else if (b.toString("ascii", 4, 8) === "ftyp") {
      mime = "video/mp4";
      kind = "video";
    } else if (b.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163]))) {
      mime = "video/webm";
      kind = "video";
    } else if (
      b.toString("ascii", 0, 3) === "ID3" ||
      (b[0] === 255 && (b[1] & 224) === 224)
    ) {
      mime = "audio/mpeg";
      kind = "audio";
    } else
      throw new Error("Supported formats: PNG, JPEG, WebP, MP3, MP4 and WebM.");
    const id = randomUUID();
    await mkdir(join(libraryRoot(), "media"), { recursive: true, mode: 0o700 });
    await writeFile(join(libraryRoot(), "media", id), b, {
      mode: 0o600,
      flag: "wx",
    });
    return Response.json(
      put("media", {
        id,
        kind,
        mime,
        size: b.length,
        name: file.name.slice(0, 200),
      }),
      { status: 201 },
    );
  } catch (e) {
    return Response.json(
      { error: e.message || "Media could not be stored." },
      { status: 400 },
    );
  }
}
