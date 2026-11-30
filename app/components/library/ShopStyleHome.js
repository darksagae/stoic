'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATEGORIES, categorySlug } from '@/lib/categories';
import { useCatalogue } from './client';
import './shop-home.css';
import '../reader/flipbook.css';

const HOME_CATEGORIES = [...CATEGORIES.map((c) => ({ ...c, href: `/category/${categorySlug(c)}`, slug: categorySlug(c) })), { label: 'University', shortLabel: 'Uni', slug: 'university', href: '/kiu' }];
const MARQUEE_ORDER = [3, 11, 0, 8, 15, 2, 6, 16, 10, 4, 13, 1, 9, 5, 14, 7, 12];
function CategoryMarquee() {
  const [paused, setPaused] = useState(false);
  return <section className="section cat-section" id="categories" aria-label="Education categories">
    <div className="cat-strip category-marquee-viewport">
      <div className={`category-marquee-track${paused ? ' is-paused' : ''}`}>
        {[0, 1].map(copy => <div className="category-marquee-group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
          {MARQUEE_ORDER.map(index => { const c = HOME_CATEGORIES[index]; return <Link className="cat-tile" key={c.slug} href={c.href} prefetch={false} tabIndex={copy ? -1 : undefined}>
            <span className={`cat-tile-img category-art${index === 16 ? ' category-art-university' : ''}`} aria-hidden="true" style={index < 16 ? {backgroundPosition: `${(index % 4) * 100 / 3}% ${Math.floor(index / 4) * 100 / 3}%`} : undefined} />
            <span className="cat-tile-label">{c.label}</span>
          </Link>; })}
        </div>)}
      </div>
    </div>
    <div className="category-marquee-controls"><button className="category-motion-toggle" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? '▶ Resume categories' : 'Ⅱ Pause categories'}</button></div>
  </section>;
}
function BookIcon() { return <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M3 4h5a4 4 0 0 1 4 4v13a5 5 0 0 0-5-2H3V4Zm18 0h-5a4 4 0 0 0-4 4v13a5 5 0 0 1 5-2h4V4Z" /></svg>; }
function NoteCard({ note }) { return <Link className="pc home-note-card" href={`/library/resources/${note.id}`}><div className="pc-media home-note-cover">{note.id === "55bb2e41-374b-45e5-8e1f-25bb768a522d" ? <img className="home-biology-cover" src="/images/books/senior-one-biology.webp" alt="Senior One Biology — Notes and Activities cover" width="600" height="800"/> : <><BookIcon /><span>{note.type}</span></>}</div><h3 className="pc-title">{note.title}</h3><p className="home-note-description">{note.organization?.courseTitle || note.organization?.subject || note.type}</p><span className="home-note-access">Free</span></Link>; }
function EmptyCards({ count }) { return <div className="home-empty-shelf" aria-hidden="true">{Array.from({ length: count }, (_, i) => <div className="pc home-note-slot" key={i}><div className="home-note-blank"><BookIcon /></div><div className="home-note-line" /><div className="home-note-line short" /></div>)}</div>; }
function NotesRow({ title, href, notes, featured = false, loading = false }) {
  const row = useRef(null);
  const scroll = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * .8, behavior: 'smooth' });
  return <section className={`section ${featured ? 'feed' : 'cat-row'}`} id={featured ? 'shop' : undefined} aria-label={title}>
    <div className="feed-head"><h2 className="feed-title">{title}</h2>{featured ? <div className="feed-arrows"><button aria-label="Previous notes" onClick={() => scroll(-1)}>‹</button><button aria-label="Next notes" onClick={() => scroll(1)}>›</button></div> : <Link className="view-all" href={href}>View All <span aria-hidden="true">›</span></Link>}</div>
    {notes.length ? <div className="hscroll" ref={row}>{notes.map((note) => <NoteCard key={note.id} note={note} />)}</div> : <><div className="hscroll home-placeholder-scroll" ref={row}><EmptyCards count={featured ? 5 : 5} /></div><p className="home-empty-caption" role={featured ? 'status' : undefined}>{loading ? 'Loading notes…' : 'Notes for this section will appear here.'}</p></>}
  </section>;
}
export default function ShopStyleHome() {
  const router = useRouter(); const [query, setQuery] = useState(''); const data = useCatalogue();
  function search(event) { event.preventDefault(); if (query.trim()) router.push('/library?area=school&q=' + encodeURIComponent(query.trim())); }
  return <main className="shop-style-home">
    <h1 className="sr-only">Stoic Labs — Books and notes for schools and university</h1>
    <div className="top-search"><form className="sb" role="search" onSubmit={search}><button className="sb-icon" aria-label="Search notes" type="submit"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg></button><input type="search" aria-label="Search books and notes" placeholder="Search books, notes, subjects or classes…" value={query} onChange={(e) => setQuery(e.target.value)} enterKeyHint="search" /></form><p className="home-reader-example"><Link href="/flipbook">Try the flipping-book reader →</Link></p></div>
    <CategoryMarquee />
    {data.error && <p className="section home-error" role="alert">Notes could not be loaded. Please try again.</p>}
    <NotesRow title="Best picks for you" featured notes={data.resources.slice(0, 12)} loading={data.loading} />
    {HOME_CATEGORIES.map((c) => <NotesRow key={c.slug} title={c.label} href={c.href} loading={data.loading} notes={data.resources.filter((r) => c.slug === 'university' ? r.placementIds.length > 0 : r.schoolTags.some((t) => t.classSlug === c.slug)).slice(0, 10)} />)}
  </main>;
}
