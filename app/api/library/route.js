import { libraryCatalogue } from '@/lib/library/catalogue';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export function GET(request) {
  try { return Response.json(libraryCatalogue(Object.fromEntries(new URL(request.url).searchParams)), { headers: { 'Cache-Control': 'no-store' } }); }
  catch { return Response.json({ error: 'The library is temporarily unavailable.' }, { status: 503 }); }
}
