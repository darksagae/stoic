'use client';
import { useState } from 'react';
import Link from 'next/link';
import BOOKS from '@/lib/home-books.json';
import { BookCard, CategoryMarquee, BIOLOGY } from './ShopStyleHome';
import { useCatalogue } from './client';

export default function ClassLibrary({ classSlug, classLabel }) {
  const [subject, setSubject] = useState('');
  const [query, setQuery] = useState('');
  const uploads = useCatalogue({ classSlug });
  const local = BOOKS.filter(b => b.classSlug === classSlug);
  const resources = uploads.resources.map(r => ({ id: r.id, title: r.title, classSlug, classLabel, subject: r.schoolTags?.find(t => t.classSlug === classSlug)?.subject || 'Study notes', art: 4, kind: r.pages ? `${r.pages}-page ${r.type.toLowerCase()}` : r.type, href: `/library/ebooks/${r.id}`, readerHref: `/library/ebooks/${r.id}` }));
  const books = [...local, ...(resources.length ? resources : classSlug === 'senior-1' ? [BIOLOGY] : [])];
  const subjects = [...new Set(books.map(b=>b.subject))];
  const filtered = books.filter(b => (!subject || b.subject === subject) && `${b.title} ${b.subject}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <main className="pocket-home shop-style-home pf-class-library">
    <header className="pf-header"><Link href="/" className="pf-brand"><span className="pf-brand-icon" aria-hidden="true">▤</span>Stoic Labs</Link><nav className="pf-nav" aria-label="Library navigation"><Link href="/">Home</Link><a href="#class-books" className="is-active">{classLabel} library</a><Link href="/#classes">All classes</Link></nav><Link className="pf-library-link" href="/library/saved">My library</Link></header>
    <div className="pf-content"><nav className="pf-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true"> / </span><span>{classLabel}</span></nav><section className="pf-class-intro"><span className="pf-eyebrow">YOUR CLASS. YOUR NEXT CHAPTER.</span><h1>The {classLabel}<br/><em>learning library.</em></h1><p>Find a subject, open a book and make a little progress today.</p></section>
      <section id="class-books" className="pf-class-books"><div className="pf-filter-bar"><label className="sr-only" htmlFor="class-query">Search {classLabel} books</label><input id="class-query" type="search" placeholder={`Search ${classLabel} books…`} value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="pf-subject-chips"><button className={!subject?'selected':''} onClick={()=>setSubject('')}>All subjects</button>{subjects.map(s=><button key={s} className={subject===s?'selected':''} onClick={()=>setSubject(s)}>{s}</button>)}</div><div className="pf-shelf-head"><h2>Books & study guides</h2><p role="status">{filtered.length} available</p></div><div className="pf-hero-grid">{filtered.map(b=><BookCard book={b} key={b.id}/>)}</div>{!filtered.length && <p className="pf-class-empty">No matching books. Try a different subject or search.</p>}</section>
      <section className="pf-classes"><div className="pf-shelf-head"><h2>Explore another class</h2></div><CategoryMarquee/></section><div className="pf-class-help"><p>Looking for a different resource?</p><Link className="pf-primary" href="/library/request">Request a book or notes</Link></div>
    </div><footer className="pf-footer-bottom pf-class-footer"><p>© 2026 Stoic Labs. Learn. Revise. Grow.</p><Link href="/">Back to home</Link></footer>
  </main>;
}
