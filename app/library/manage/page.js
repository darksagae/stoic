import { notFound } from 'next/navigation';
import { isStudentPreview } from '@/lib/library/preview';
import Link from 'next/link';
import ManualNotesManager from '../../components/library/ManualNotesManager';
export const metadata = { title: 'Notes manager | Stoic Labs', robots: { index: false, follow: false } };
export default function ManagePage() { if (isStudentPreview()) notFound(); return <main className="lib-page section"><nav className="lib-breadcrumb"><Link href="/library">Library</Link><span>/</span><span>Notes manager</span></nav><header className="lib-hero"><span className="lib-kicker">STOIC LABS · NOTES MANAGER</span><h1>Upload notes.<br />Choose their categories.</h1><p>Add notes manually and organize them by class or programme, year, semester and subject.</p></header><ManualNotesManager /></main>; }
