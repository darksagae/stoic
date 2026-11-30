import { cloudEbooksConfigured } from "@/lib/library/ebook-cloud";
import { randomUUID } from "node:crypto";
import { all, put, get } from "@/lib/library/store";
import {
  requireEbookAdmin,
  readEbookRecord,
} from "@/lib/library/ebook-service";
import { jsonInput, failure } from "@/lib/library/http";
import {
  teachingSchema,
  lineKey,
  readyLine,
  videoKey,
} from "@/lib/library/teaching";
export const runtime = "nodejs";
export async function GET(request, { params }) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  return Response.json(
    {
      available: !process.env.VERCEL && !cloudEbooksConfigured(),
      jobs:
        process.env.VERCEL || cloudEbooksConfigured()
          ? []
          : all("voice_jobs")
              .filter((j) => j.bookId === id)
              .slice(0, 60),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(request, { params }) {
  const denied = requireEbookAdmin(request);
  if (denied) return denied;
  try {
    if (process.env.VERCEL || cloudEbooksConfigured())
      throw Error(
        "Generate on your computer and import the recordings. Vercel cannot run the CPU voice worker.",
      );
    const { id } = await params;
    await readEbookRecord(id);
    const input = await jsonInput(request, 100000);
    const lesson = teachingSchema.parse(input.lesson);
    if (input.action === "video") {
      if (lesson.lines.length > 12)
        throw Error("Use at most 12 lines per video.");
      if (
        lesson.lines.some(
          (l) =>
            !readyLine(l, lesson.cast) ||
            get("media", l.assetId)?.kind !== "audio",
        )
      )
        throw Error("Finish every audio line before making the video.");
      const key = videoKey(lesson),
        old = all("voice_jobs").find(
          (j) =>
            j.bookId === id &&
            j.key === key &&
            ["queued", "running", "complete"].includes(j.state),
        );
      if (old) return Response.json(old);
      if (
        all("voice_jobs").filter((j) => ["queued", "running"].includes(j.state))
          .length >= 60
      )
        throw Error("The queue is full.");
      return Response.json(
        put("voice_jobs", {
          id: randomUUID(),
          bookId: id,
          key,
          type: "video",
          lesson,
          state: "queued",
          createdAt: new Date().toISOString(),
        }),
      );
    }
    const line = lesson.lines.find((l) => l.id === input.lineId);
    if (!line) throw Error("Choose a dialogue line.");
    const key = lineKey(line, lesson.cast);
    const existing = all("voice_jobs").find(
      (j) =>
        j.bookId === id &&
        j.key === key &&
        ["queued", "running", "complete"].includes(j.state),
    );
    if (existing) return Response.json(existing);
    if (
      all("voice_jobs").filter((j) => ["queued", "running"].includes(j.state))
        .length >= 60
    )
      throw Error("The queue is full. Finish existing jobs first.");
    const job = put("voice_jobs", {
      id: randomUUID(),
      bookId: id,
      lineId: line.id,
      key,
      text: line.text,
      voice: lesson.cast[line.role].voice,
      speed: lesson.cast[line.role].speed,
      state: "queued",
      createdAt: new Date().toISOString(),
    });
    return Response.json(job);
  } catch (e) {
    return failure(e);
  }
}
