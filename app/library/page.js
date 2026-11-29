import Link from 'next/link';
import LibraryExplorer from '../components/library/LibraryExplorer';
export default async function LibraryPage({ searchParams }) {
  const query = await searchParams;
  const area = query.area === 'kiu' ? 'kiu' : 'school';
  const term = typeof query.q === 'string' ? query.q.slice(0, 240) : '';
  return <main className="lib-page section"><nav className="lib-breadcrumb"><Link href="/">Home</Link><span>/</span><span>Find notes</span></nav><header className="lib-hero"><span className="lib-kicker">STOIC LABS · STUDENT LIBRARY</span><h1>The right notes.<br />For your next lesson.</h1><p>Choose your class or programme, find your subject, and get straight to the study material you need.</p></header><LibraryExplorer key={area + term} initialArea={area} initialQuery={term} /><div className="lib-nav"><Link className="lib-text-link" href="/library/saved">Continue with saved notes</Link></div></main>;
}
