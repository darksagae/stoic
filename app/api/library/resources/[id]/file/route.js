import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { get, libraryRoot } from '@/lib/library/store';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request, { params }) {
  const resource = get('resources', (await params).id);
  if (!resource || resource.status !== 'Published') return new Response('Resource not found.', { status: 404 });
  const file = get('files', resource.fileId); if (!file) return new Response('File unavailable.', { status: 404 });
  if (file.publicUrl) return new Response(null, { status: 307, headers: { Location: file.publicUrl, 'Cache-Control': 'no-store' } });
  try {
    const bytes = await readFile(join(libraryRoot(), 'files', file.sha256 + '.pdf'));
    const disposition = new URL(request.url).searchParams.get('download') === '1' ? 'attachment' : 'inline';
    return new Response(bytes, { headers: { 'Content-Type': 'application/pdf', 'Content-Length': String(bytes.length), 'Content-Disposition': `${disposition}; filename="stoic-resource.pdf"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "sandbox" } });
  } catch { return new Response('File temporarily unavailable.', { status: 503 }); }
}
