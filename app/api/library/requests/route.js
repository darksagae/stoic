import { isStudentPreview } from '@/lib/library/preview';
import { createRequest } from '@/lib/library/requests';
import { jsonInput, failure } from '@/lib/library/http';
export const runtime = 'nodejs';
export async function POST(request) {
  if (isStudentPreview()) return Response.json({ error: 'Material requests will open when the notes library launches.' }, { status: 503 });
  try { return Response.json(createRequest(await jsonInput(request, 12000)), { status: 201, headers: { 'Cache-Control': 'no-store' } }); }
  catch (error) { if (error.code && /SQLITE|ENO|EACCES|EROFS/.test(error.code)) return Response.json({ error: 'Requests are temporarily unavailable.' }, { status: 503 }); return failure(error); }
}
