import Link from 'next/link';
import SavedLibrary from '../../components/library/SavedLibrary';
export const metadata = { title: 'My library | Stoic Labs', robots: { index: false, follow: false } };
export default function SavedPage() { return <main className="lib-page section"><nav className="lib-breadcrumb"><Link href="/library">Library</Link><span>/</span><span>My library</span></nav><header className="lib-hero"><span className="lib-kicker">YOUR READING LIST &amp; REQUESTS</span><h1>Pick up where<br />you left off.</h1></header><SavedLibrary /></main>; }
