import { saveManualNote } from '@/lib/library/catalogue';
import { requireAdmin, jsonInput, failure } from '@/lib/library/http';
export const runtime = 'nodejs';
export async function POST(request) {
  const denied = requireAdmin(request); if (denied) return denied;
  try { const { note, id } = await jsonInput(request); return Response.json(saveManualNote(note, id), { status: id ? 200 : 201 }); }
  catch (error) { return failure(error); }
}
