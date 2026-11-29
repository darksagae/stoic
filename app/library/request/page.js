import { isStudentPreview } from '@/lib/library/preview';
import Link from 'next/link';
import RequestForm from '../../components/library/RequestForm';
export const metadata = { title: 'Request learning material | Stoic Labs' };
export default async function RequestPage({ searchParams }) {
  if (isStudentPreview()) return <main className="lib-page section"><nav className="lib-breadcrumb"><Link href="/library">Notes library</Link></nav><header className="lib-hero"><h1>Material requests</h1><p>Requests will open when the notes library launches. For now, explore the classes, programmes and notes filters.</p></header><div className="lib-nav"><Link className="lib-button" href="/library">Browse notes</Link></div></main>;
  const query = await searchParams;
  const allowed = ['context', 'programmeId', 'classSlug', 'subject', 'courseId', 'courseQuery', 'specialization', 'year', 'period'];
  const initial = Object.fromEntries(allowed.filter((key) => typeof query[key] === 'string').map((key) => [key, query[key]]));
  return <main className="lib-page section"><nav className="lib-breadcrumb"><Link href="/library">Library</Link><span>/</span><span>Request material</span></nav><header className="lib-hero"><span className="lib-kicker">TELL US WHAT YOU NEED</span><h1>Missing notes?<br />Start a request.</h1><p>Share the study details you know. Our operator can review your request and link suitable material when it becomes available.</p></header><RequestForm initial={initial} /></main>;
}
