import { isStudentPreview } from '@/lib/library/preview';
import { NextResponse } from 'next/server';
import { notesRequestSchema, saveNotesRequest } from '@/lib/notes-requests';

export const runtime = 'nodejs';

export async function POST(request) {
  if (isStudentPreview()) return Response.json({ error: 'Material requests will open when the notes library launches.' }, { status: 503 });
  const origin = request.headers.get('origin');
  // Next may normalize request.url to its internal bind address. The Host
  // header identifies the public origin used by the browser.
  let sameHost = !origin;
  try { if (origin) sameHost = new URL(origin).host === request.headers.get('host'); } catch { sameHost = false; }
  if (!sameHost) {
    return NextResponse.json({ error: 'Send this request from the Stoic Labs website.' }, { status: 403 });
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ error: 'Expected a JSON request.' }, { status: 415 });
  }
  let input;
  try {
    const text = await request.text();
    if (text.length > 12000) return NextResponse.json({ error: 'Your request is too long.' }, { status: 413 });
    input = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'Your request could not be read.' }, { status: 400 });
  }
  const result = notesRequestSchema.safeParse(input);
  if (!result.success) return NextResponse.json({ error: result.error.issues[0].message }, { status: 400 });
  try {
    const saved = await saveNotesRequest(result.data);
    return NextResponse.json(saved, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch {
    // Do not log contact details or claim receipt when storage is unavailable.
    return NextResponse.json({ error: 'Requests are temporarily unavailable. Please try again later.' }, { status: 503 });
  }
}
