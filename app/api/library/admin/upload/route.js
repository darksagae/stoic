import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { all, put, libraryRoot, audit } from '@/lib/library/store';
import { sameOrigin } from '@/lib/library/admin';
import { requireAdmin } from '@/lib/library/http';
export const runtime = 'nodejs';
export async function POST(request) {
  const denied = requireAdmin(request); if (denied) return denied;
  if (!sameOrigin(request)) return Response.json({ error: 'Origin not accepted.' }, { status: 403 });
  if (Number(request.headers.get('content-length')) > 22 * 1024 * 1024) return Response.json({ error: 'PDF must be 20 MB or smaller.' }, { status: 413 });
  try {
    const form = await request.formData(); const file = form.get('file');
    if (!file || typeof file.arrayBuffer !== 'function' || file.size > 20 * 1024 * 1024 || !file.size) return Response.json({ error: 'Choose a PDF up to 20 MB.' }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) || !bytes.subarray(-2048).includes(Buffer.from('%%EOF'))) return Response.json({ error: 'This file does not appear to be a PDF.' }, { status: 400 });
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const existing = all('files').find((f) => f.sha256 === sha256); if (existing) return Response.json({ ...existing, duplicate: true });
    await mkdir(join(libraryRoot(), 'files'), { recursive: true, mode: 0o700 });
    try { await writeFile(join(libraryRoot(), 'files', sha256 + '.pdf'), bytes, { mode: 0o600, flag: 'wx' }); } catch (error) { if (error.code !== 'EEXIST') throw error; }
    const record = put('files', { id: randomUUID(), sha256, size: bytes.length, name: file.name.slice(0, 200), mime: 'application/pdf', createdAt: new Date().toISOString() });
    audit('file-uploaded', record.id); return Response.json(record, { status: 201 });
  } catch { return Response.json({ error: 'The upload could not be stored. Please try again.' }, { status: 503 }); }
}
