import { notFound } from 'next/navigation';
import Link from 'next/link';
import { get } from '@/lib/library/store';
import { courseDetails } from '@/lib/library/catalogue';
import LibraryExplorer from '../../../components/library/LibraryExplorer';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export default async function CoursePage({ params, searchParams }) {
  const course = get('courses', (await params).id); if (!course || course.campus !== 'Main Campus') notFound();
  const details = courseDetails(course); const query = await searchParams;
  const selected = typeof query.programmeId === 'string' ? query.programmeId : '';
  const programmeId = details.placements.some((p) => p.programmeId === selected) ? selected : '';
  return <main className="lib-page section"><nav className="lib-breadcrumb"><Link href="/library">Notes library</Link><span>/</span><span>{course.title}</span></nav><header className="lib-hero"><span className="lib-kicker">KIU MAIN CAMPUS{course.code ? ` · ${course.code}` : ''}</span><h1>{course.title}</h1><p>Browse uploaded notes for this course or subject.</p></header><LibraryExplorer courseId={course.id} programmeId={programmeId} heading="Find notes for this course" /></main>;
}
