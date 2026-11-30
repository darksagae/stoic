import { recordEbookEvent } from "@/lib/library/ebook-service";
import { jsonInput, failure } from "@/lib/library/http";
export const runtime = "nodejs";
const attempts = new Map();
function rateLimited(request) {
  const now = Date.now(),
    ip = request.headers.get("x-forwarded-for") || "local";
  if (attempts.size > 2000)
    for (const [key, value] of attempts)
      if (now - value.at > 60000) attempts.delete(key);
  if (attempts.size >= 5000 && !attempts.has(ip)) return true;
  const old = attempts.get(ip),
    item = old && now - old.at < 60000 ? old : { at: now, count: 0 };
  item.count++;
  attempts.set(ip, item);
  return item.count > 120;
}
export async function POST(request, { params }) {
  if (rateLimited(request))
    return new Response(null, {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  try {
    const result = await recordEbookEvent(
      (await params).id,
      await jsonInput(request, 4000),
    );
    return result ? Response.json(result) : new Response(null, { status: 204 });
  } catch (e) {
    return failure(e);
  }
}
