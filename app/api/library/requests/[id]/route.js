import { requestReceipt } from '@/lib/library/requests';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request, { params }) {
  const receipt = requestReceipt((await params).id, request.headers.get('x-request-token'));
  return receipt ? Response.json(receipt, { headers: { 'Cache-Control': 'no-store' } }) : Response.json({ error: 'Request not found.' }, { status: 404 });
}
