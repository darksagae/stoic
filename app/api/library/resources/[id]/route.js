import { get } from '@/lib/library/store';
import { publicResource } from '@/lib/library/catalogue';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request, { params }) {
  const resource = publicResource(get('resources', (await params).id));
  return resource ? Response.json(resource, { headers: { 'Cache-Control': 'no-store' } }) : Response.json({ error: 'Resource not found.' }, { status: 404 });
}
