import { createHash } from "node:crypto";
import { z } from "zod";
import { all, get, put, transaction } from "./store.js";
export const readingEventSchema = z.object({
  session: z.string().uuid(),
  kind: z.enum(["open", "page", "media"]),
  page: z.number().int().min(1).max(300).optional(),
  elementId: z.string().uuid().optional(),
});
export function validateReadingEvent(book, input) {
  const event = readingEventSchema.parse(input);
  if (event.kind === "page" && (!event.page || event.page > book.pageCount))
    throw new Error("Unknown page.");
  if (
    event.kind === "media" &&
    !book.overlays.some((o) => o.id === event.elementId)
  )
    throw new Error("Unknown media element.");
  return event;
}
export function recordReadingEvent(book, event) {
  return transaction(() => {
    const id = createHash("sha256")
      .update(book.id + event.session)
      .digest("hex");
    const previous = get("ebookSessions", id);
    const now = new Date().toISOString();
    const session = previous || {
      id,
      bookId: book.id,
      startedAt: now,
      pages: [],
      media: [],
    };
    if (event.kind === "page" && !session.pages.includes(event.page))
      session.pages.push(event.page);
    if (event.kind === "media" && !session.media.includes(event.elementId))
      session.media.push(event.elementId);
    put("ebookSessions", { ...session, lastSeenAt: now });
    return { ok: true };
  });
}
export function summarizeSessions(sessions) {
  const days = new Map(),
    pages = new Map(),
    media = new Map();
  for (const s of sessions) {
    const day = s.startedAt.slice(0, 10);
    days.set(day, (days.get(day) || 0) + 1);
    for (const p of s.pages) pages.set(p, (pages.get(p) || 0) + 1);
    for (const m of s.media) media.set(m, (media.get(m) || 0) + 1);
  }
  return {
    sessions: sessions.length,
    pageReads: sessions.reduce((sum, s) => sum + s.pages.length, 0),
    mediaLoads: sessions.reduce((sum, s) => sum + s.media.length, 0),
    byDay: [...days]
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30),
    byPage: [...pages]
      .map(([page, count]) => ({ page, count }))
      .sort((a, b) => a.page - b.page),
    byMedia: [...media].map(([id, count]) => ({ id, count })),
  };
}
export function ebookStats(id) {
  return summarizeSessions(all("ebookSessions").filter((s) => s.bookId === id));
}
