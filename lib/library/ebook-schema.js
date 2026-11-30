import { z } from "zod";
import { teachingSchema, castSchema } from "./teaching.js";
const https = z
  .string()
  .max(1600)
  .refine((value) => {
    try {
      const u = new URL(value);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "Use a full HTTPS address.");
export function videoEmbed(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    let id;
    if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "www.youtube-nocookie.com",
        "youtube-nocookie.com",
      ].includes(host)
    )
      id = u.pathname.startsWith("/embed/")
        ? u.pathname.split("/")[2]
        : u.searchParams.get("v");
    if (host === "youtu.be") id = u.pathname.slice(1);
    if (id && /^[\w-]{11}$/.test(id))
      return `https://www.youtube-nocookie.com/embed/${id}?autoplay=0`;
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const v = u.pathname.split("/").filter(Boolean).pop();
      if (/^\d+$/.test(v || ""))
        return `https://player.vimeo.com/video/${v}?autoplay=0&dnt=1`;
    }
  } catch {
    /* Invalid URLs are rejected below. */
  }
  return null;
}
const overlay = z
  .object({
    id: z.string().uuid(),
    page: z.number().int().min(1).max(300),
    kind: z.enum([
      "video",
      "audio",
      "image",
      "link",
      "text",
      "embed",
      "lesson",
      "teaching",
    ]),
    teaching: teachingSchema.optional(),
    lessonId: z.enum(["inside-a-cell", "cell-membrane-video"]).optional(),
    label: z.string().trim().min(1).max(180),
    text: z.string().max(2000).default(""),
    url: z.string().max(1600).default(""),
    assetId: z.string().uuid().or(z.literal("")).default(""),
    linkUrl: z.string().max(1600).default(""),
    x: z.number().min(0).max(95),
    y: z.number().min(0).max(95),
    width: z.number().min(5).max(100),
    height: z.number().min(3).max(100),
  })
  .superRefine((o, ctx) => {
    const issue = (message) => ctx.addIssue({ code: "custom", message });
    if (o.x + o.width > 100.01 || o.y + o.height > 100.01)
      issue("Keep each element inside its page.");
    if(o.kind === "teaching" && !o.teaching) issue("Add a teaching lesson.");
    if (o.kind === "lesson" && !["inside-a-cell","cell-membrane-video"].includes(o.lessonId))
      issue("Choose a supported interactive lesson.");
    if (o.kind === "embed" && !safeEmbedUrl(o.url))
      issue(
        "Use a supported HTTPS embed URL or iframe: YouTube, Vimeo, Google Docs/Slides, Microsoft Forms, GeoGebra or PhET.",
      );
    if (o.linkUrl && !https.safeParse(o.linkUrl).success)
      issue("Image links must use a full HTTPS address.");
    if (o.kind === "text") {
      if (!o.text.trim()) issue("Enter the text to place on the page.");
      return;
    }
    if (o.kind === "link" && !https.safeParse(o.url).success)
      issue("Links must use a full HTTPS address.");
    if (
      o.kind === "video" &&
      !o.assetId &&
      !videoEmbed(o.url) &&
      !https.safeParse(o.url).success
    )
      issue("Use a YouTube, Vimeo or HTTPS video address.");
    if (
      ["audio", "image"].includes(o.kind) &&
      !o.assetId &&
      !https.safeParse(o.url).success
    )
      issue("Upload media or enter its HTTPS address.");
  });
export const ebookSchema = z
  .object({
    teachingCast: castSchema.optional(),
    pageCount: z.number().int().min(1).max(300),
    settings: z.object({
      background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      pageTurnMs: z.number().int().min(200).max(1500),
      hardCover: z.boolean(),
      showDownload: z.boolean(),
      showThumbnails: z.boolean(),
      direction: z.enum(["ltr", "rtl"]),
      fitToScreen: z.boolean().default(true),
      trackViews: z.boolean().default(true),
    }),
    overlays: z.array(overlay).max(500),
    contents: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(120),
          page: z.number().int().min(1).max(300),
        }),
      )
      .max(100),
  })
  .superRefine((v, ctx) => {
    if (
      v.overlays.some((o) => o.page > v.pageCount) ||
      v.contents.some((o) => o.page > v.pageCount)
    )
      ctx.addIssue({
        code: "custom",
        message: "An element or chapter refers to a page outside this PDF.",
      });
    if (new Set(v.overlays.map((o) => o.id)).size !== v.overlays.length)
      ctx.addIssue({ code: "custom", message: "Element IDs must be unique." });
  });
export const DEFAULT_SETTINGS = {
  background: "#edf1eb",
  pageTurnMs: 750,
  hardCover: true,
  showDownload: true,
  showThumbnails: true,
  direction: "ltr",
  fitToScreen: true,
  trackViews: true,
};

export function safeEmbedUrl(input) {
  const match = input.trim().match(/<iframe\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1/i);
  const value = match ? match[2].replaceAll("&amp;", "&") : input.trim();
  const video = videoEmbed(value);
  if (video) return video;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    if (
      [
        "docs.google.com",
        "forms.office.com",
        "www.geogebra.org",
        "phet.colorado.edu",
      ].includes(u.hostname)
    )
      return u.href;
  } catch {}
  return null;
}
