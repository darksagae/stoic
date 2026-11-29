import { all } from '@/lib/library/store';
import { requireAdmin } from '@/lib/library/http';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export function GET(request) {
  const denied = requireAdmin(request); if (denied) return denied;
  return Response.json({ sources: all('sources'), courses: all('courses'), placements: all('placements'), files: all('files'), resources: all('resources'), requests: all('requests').map(({ accessHash, ...r }) => r) }, { headers: { 'Cache-Control': 'no-store' } });
}
