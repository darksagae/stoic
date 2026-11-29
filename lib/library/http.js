import { isStudentPreview } from './preview.js';
import { isLibraryAdmin, sameOrigin } from './admin.js';
export async function jsonInput(request, max = 200000) {
  if (!sameOrigin(request)) throw new Error('Send this action from the Stoic Labs website.');
  const raw = await request.text(); if (raw.length > max) throw new Error('This submission is too large.');
  try { return JSON.parse(raw); } catch { throw new Error('Enter valid JSON.'); }
}
export function requireAdmin(request) { if (isStudentPreview()) return Response.json({ error: 'Admin actions are not enabled in the student preview.' }, { status: 503 }); return isLibraryAdmin(request) ? null : Response.json({ error: 'Operator sign-in required.' }, { status: 401 }); }
export function failure(error, status = 400) { return Response.json({ error: error.issues?.[0]?.message || error.message || 'This action could not be completed.' }, { status }); }
