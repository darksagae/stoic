import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';

export function adminSecret() {
  if (process.env.ADMIN_API_SECRET) return process.env.ADMIN_API_SECRET;
  const file = process.env.LIBRARY_ADMIN_SECRET_FILE || (process.env.NODE_ENV !== 'production' ? join(process.cwd(), '.local', 'library-admin-key') : '');
  if (!file) return '';
  try { return readFileSync(/* turbopackIgnore: true */ file, 'utf8').trim(); } catch { return ''; }
}
function equal(a, b) { return !!a && !!b && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b)); }
export function validAdminKey(key) { return equal(key, adminSecret()); }
export function createAdminSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  return payload + '.' + createHmac('sha256', adminSecret()).update(payload).digest('base64url');
}
export function isLibraryAdmin(request) {
  const secret = adminSecret(); if (!secret) return false;
  const bearer = request.headers.get('authorization') || '';
  if (bearer.startsWith('Bearer ') && equal(bearer.slice(7), secret)) return true;
  const cookie = request.headers.get('cookie')?.split(';').map((s) => s.trim()).find((s) => s.startsWith('stoic_library_admin='))?.slice('stoic_library_admin='.length);
  if (!cookie) return false;
  try {
    const [payload, signature] = cookie.split('.');
    const expected = createHmac('sha256', secret).update(payload).digest('base64url');
    return equal(signature, expected) && JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now();
  } catch { return false; }
}
export function sameOrigin(request) {
  const origin = request.headers.get('origin'); if (!origin) return true;
  try { return new URL(origin).host === request.headers.get('host'); } catch { return false; }
}
