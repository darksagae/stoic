import { cloudEbooksConfigured } from "@/lib/library/ebook-cloud";
import { isStudentPreview } from "@/lib/library/preview";
import { cookies } from "next/headers";
import {
  adminSecret,
  validAdminKey,
  createAdminSession,
  isLibraryAdmin,
  sameOrigin,
} from "@/lib/library/admin";
import { jsonInput } from "@/lib/library/http";
export const runtime = "nodejs";
const attempts = new Map();
export async function POST(request) {
  if (isStudentPreview() && !cloudEbooksConfigured())
    return Response.json(
      { error: "Operator access is not enabled in the student preview." },
      { status: 503 },
    );
  if (!adminSecret())
    return Response.json(
      {
        error:
          "Operator access is not configured. Set ADMIN_API_SECRET securely, or run the local library-admin setup script for development.",
      },
      { status: 503 },
    );
  const ip = request.headers.get("x-forwarded-for") || "local";
  const previous = attempts.get(ip);
  const current =
    previous && Date.now() - previous.at < 60000
      ? previous
      : { count: 0, at: Date.now() };
  if (current.count >= 8)
    return Response.json(
      { error: "Too many sign-in attempts. Try again in a minute." },
      { status: 429 },
    );
  let body;
  try {
    body = await jsonInput(request, 4000);
  } catch {
    return Response.json(
      { error: "Invalid sign-in request." },
      { status: 400 },
    );
  }
  if (typeof body.key !== "string" || !validAdminKey(body.key)) {
    current.count++;
    attempts.set(ip, current);
    return Response.json(
      { error: "Operator key not accepted." },
      { status: 401 },
    );
  }
  attempts.delete(ip);
  const jar = await cookies();
  jar.set("stoic_library_admin", createAdminSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: (request.headers.get("origin") || request.url).startsWith("https:"),
    path: "/",
    maxAge: 8 * 3600,
  });
  return Response.json({ ok: true });
}
export function GET(request) {
  return Response.json(
    {
      authenticated: isLibraryAdmin(request),
      storageReady: !isStudentPreview() || cloudEbooksConfigured(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function DELETE(request) {
  if (!sameOrigin(request))
    return Response.json({ error: "Origin not accepted." }, { status: 403 });
  (await cookies()).delete("stoic_library_admin");
  return Response.json({ ok: true });
}
