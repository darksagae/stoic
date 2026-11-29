import { get } from '@/lib/library/store';
import { courseDetails } from '@/lib/library/catalogue';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request, { params }) {
  const course = get('courses', (await params).id);
  if (!course || course.campus !== 'Main Campus') return Response.json({ error: 'Course not found.' }, { status: 404 });
  return Response.json(courseDetails(course));
}
