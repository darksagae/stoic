import { updateRequest } from '@/lib/library/requests';
import { requireAdmin, jsonInput, failure } from '@/lib/library/http';
export const runtime = 'nodejs';
export async function POST(request) {
  const denied = requireAdmin(request); if (denied) return denied;
  try { const { id, ...update } = await jsonInput(request); return Response.json(updateRequest(id, update)); } catch (error) { return failure(error); }
}
