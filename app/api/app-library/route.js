import { appLibrary } from "@/lib/app-library";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
export function GET() {
  return Response.json(appLibrary(), { headers });
}
export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}
