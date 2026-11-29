import { saveResource } from '@/lib/library/catalogue';
import { requireAdmin, jsonInput, failure } from '@/lib/library/http';
export const runtime = 'nodejs';
export async function POST(request) {
  const denied = requireAdmin(request); if (denied) return denied;
  try { const body = await jsonInput(request); return Response.json(saveResource(body.resource, body.id), { status: body.id ? 200 : 201 }); } catch (error) { return failure(error); }
}
