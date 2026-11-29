import { importCourses } from '@/lib/library/catalogue';
import { requireAdmin, jsonInput, failure } from '@/lib/library/http';
export const runtime = 'nodejs';
export async function POST(request) {
  const denied = requireAdmin(request); if (denied) return denied;
  try { return Response.json(importCourses(await jsonInput(request)), { status: 201 }); } catch (error) { return failure(error); }
}
