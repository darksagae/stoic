"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BOOKS from "@/lib/home-books.json";
import { BIOLOGY, HOME_LIBRARY } from "@/lib/home-library";
import { CATEGORIES, categorySlug } from "@/lib/categories";

import "./shop-home.css";
import "./pocket-home.css";
import "../reader/flipbook.css";

const HOME_CATEGORIES = [
  ...CATEGORIES.map((c) => ({
    ...c,
    href: `/category/${categorySlug(c)}`,
    slug: categorySlug(c),
  })),
  {
    label: "University",
    shortLabel: "Uni",
    slug: "university",
    href: "/category/university",
  },
];
const MARQUEE_ORDER = [
  3, 11, 0, 8, 15, 2, 6, 16, 10, 4, 13, 1, 9, 5, 14, 7, 12,
];
export function CategoryMarquee() {
  const [paused, setPaused] = useState(false);
  const [order, setOrder] = useState(MARQUEE_ORDER);

  useEffect(() => {
    const shuffled = [...MARQUEE_ORDER];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setOrder(shuffled);
  }, []);
  return (
    <section
      className="section cat-section"
      id="categories"
      aria-label="Education categories"
    >
      <div className="cat-strip category-marquee-viewport">
        <div className={`category-marquee-track${paused ? " is-paused" : ""}`}>
          {[0, 1].map((copy) => (
            <div
              className="category-marquee-group"
              key={copy}
              aria-hidden={copy === 1 ? true : undefined}
            >
              {order.map((index) => {
                const c = HOME_CATEGORIES[index];
                return (
                  <Link
                    href={c.href}
                    prefetch={false}
                    className="cat-tile"
                    key={c.slug}
                    tabIndex={copy ? -1 : undefined}
                  >
                    <span
                      className={`cat-tile-img category-art${index === 16 ? " category-art-university" : ""}`}
                      aria-hidden="true"
                      style={
                        index < 16
                          ? {
                              backgroundPosition: `${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%`,
                            }
                          : undefined
                      }
                    />
                    <span className="cat-tile-label">{c.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="category-marquee-controls">
        <button
          className="category-motion-toggle"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Resume categories" : "Pause categories"}
        </button>
      </div>
    </section>
  );
}

export { BIOLOGY };
const LIBRARY = HOME_LIBRARY;
const PICKS = [BIOLOGY, BOOKS[25], BOOKS[35], BOOKS[3], BOOKS[43], BOOKS[17], BOOKS[28], BOOKS[8], BOOKS[39], BOOKS[49]];
export function Cover({ book }) {
  return <div className={`pf-cover pf-art-${book.art}`} style={{ backgroundPosition: `${(book.art % 4) * 100 / 3}% ${Math.floor(book.art / 4) * 100 / 3}%` }}>
    <span className="pf-cover-class">{book.classLabel}</span>
    <div className="pf-cover-type"><small>STOIC LABS</small><strong>{book.title}</strong><span>{book.subject.toUpperCase()}</span></div>
    <span className="pf-cover-open" aria-hidden="true">↗</span>
  </div>;
}
export function BookCard({ book, rank }) {
  return <a className={`pf-book${rank ? " pf-ranked-book" : ""}`} href={book.readerHref || `/book/${book.id}`}>
    {rank && <span className="pf-rank" aria-hidden="true">{rank}</span>}
    <div className="pf-book-main"><Cover book={book} /><h3>{book.title}</h3><p className="pf-book-category">{book.classLabel} · {book.subject}</p><p className="pf-book-meta"><span aria-hidden="true">▤</span> {book.kind} · Read & listen</p></div>
  </a>;
}
function Shelf({ title, subtitle, books, ranked = false, id }) {
  const rail = useRef(null);
  return <section className="pf-shelf" id={id} aria-label={title}>
    <div className="pf-shelf-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><div className="pf-rail-controls"><button aria-label={`Previous ${title}`} onClick={() => rail.current?.scrollBy({ left: -650, behavior: "smooth" })}>‹</button><button aria-label={`Next ${title}`} onClick={() => rail.current?.scrollBy({ left: 650, behavior: "smooth" })}>›</button></div></div>
    <div className={`pf-rail${ranked ? " pf-ranked" : ""}`} ref={rail}>{books.map((book, i) => <BookCard book={book} key={book.id} rank={ranked ? i + 1 : undefined} />)}</div>
  </section>;
}
export default function ShopStyleHome() {
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [banner, setBanner] = useState(true);
  const searchInput = useRef(null);
  const results = LIBRARY.filter(b => (!classFilter || b.classSlug === classFilter) && `${b.title} ${b.classLabel} ${b.subject}`.toLowerCase().includes(query.trim().toLowerCase()));
  const filtered = Boolean(query.trim() || classFilter);
  function openSearch() { setSearchOpen(v => !v); requestAnimationFrame(() => searchInput.current?.focus()); }
  const sections = [
    { title: "Little minds. Big adventures.", subtitle: "Nursery · Baby, Middle & Top", books: BOOKS.filter(b => ["baby", "middle", "top"].includes(b.classSlug)) },
    { title: "A strong start for every learner", subtitle: "Primary 1–3 · Read, count and discover", books: BOOKS.filter(b => ["primary-1", "primary-2", "primary-3"].includes(b.classSlug)) },
    { title: "The primary school collection", subtitle: "Primary 4–7 · Make room for your next big idea", books: BOOKS.filter(b => ["primary-4", "primary-5", "primary-6", "primary-7"].includes(b.classSlug)) },
    { title: "Explore. Understand. Go further.", subtitle: "Senior 1–4 · Science, mathematics & language", books: LIBRARY.filter(b => ["senior-1", "senior-2", "senior-3", "senior-4"].includes(b.classSlug)) },
    { title: "Take your learning to the next level", subtitle: "Senior 5–6 & University", books: BOOKS.filter(b => ["senior-5", "senior-6", "university"].includes(b.classSlug)) },
  ];
  return <main className="pocket-home shop-style-home">
    <a className="pf-skip" href="#browse-books">Skip to books</a>
    {banner && <div className="pf-promo"><div><strong>A LITTLE LEARNING. EVERY DAY.</strong><span>FREE BOOKS & STUDY GUIDES FOR EVERY CLASS</span></div><a href="#browse-books">Explore library</a><button aria-label="Dismiss announcement" onClick={() => setBanner(false)}>×</button></div>}
    <header className="pf-header">
      <Link href="/" className="pf-brand" aria-label="Stoic Labs home"><span className="pf-brand-icon" aria-hidden="true">▤</span>Stoic Labs</Link>
      <nav className="pf-nav" aria-label="Main navigation"><a className="is-active" href="#home"><span aria-hidden="true">⌂</span> Home</a><a href="#browse-books"><span aria-hidden="true">◉</span> Books</a><a href="#classes"><span aria-hidden="true">▦</span> Classes</a><a href="#learn"><span aria-hidden="true">✦</span> Learn with Stoic</a></nav>
      <button className="pf-search-toggle" aria-label="Search books" aria-expanded={searchOpen} aria-controls="pf-search" onClick={openSearch}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button><Link className="pf-library-link" href="/library/saved">My library</Link>
    </header>
    {searchOpen && <div className="pf-search-panel" id="pf-search"><label htmlFor="book-search">Find your next read</label><input ref={searchInput} id="book-search" type="search" placeholder="Search a book, subject or class…" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if(e.key === "Enter") document.getElementById("browse-books")?.scrollIntoView({behavior:"smooth"}); if(e.key === "Escape") setSearchOpen(false); }}/><span>{results.length} books & guides</span></div>}
    <section className="pf-hero" id="home"><div className="pf-hero-glow" aria-hidden="true"/><div className="pf-hero-copy"><h1>Home of your next<br/>big <em>discovery.</em></h1><p>Inspiring books · Clear explanations · A little learning, every day</p></div>
      <section className="pf-classes pf-classes-top" id="classes"><div className="pf-shelf-head"><div><h2>Find your class</h2><p>Choose your class. Open your library.</p></div></div><CategoryMarquee /></section>
      <div className="pf-hero-grid" aria-label="Featured learning books">{PICKS.map(book => <BookCard book={book} key={book.id}/>)}</div><a className="pf-primary" href="#browse-books">Browse all books</a>
    </section>
    <div className="pf-content">

      <Shelf title="Discover your next favourite" subtitle="Start with a fresh idea" books={[BOOKS[38],BOOKS[21],BOOKS[47],BOOKS[10],BOOKS[32],BOOKS[7],BOOKS[42],BOOKS[14],BOOKS[29],BOOKS[50]]}/>
      <Shelf title="The essential learning shelf" subtitle="Ten starting points for curious minds" ranked books={[BIOLOGY,BOOKS[25],BOOKS[42],BOOKS[9],BOOKS[31],BOOKS[20],BOOKS[45],BOOKS[2],BOOKS[36],BOOKS[48]]}/>
      <section className="pf-discover" id="browse-books"><span className="pf-eyebrow">FIND YOUR NEXT CHAPTER</span><h2>Books for every class.<br/><span>Science, numbers, language & more.</span></h2><div className="pf-filter-bar"><label className="sr-only" htmlFor="class-select">Choose class</label><select id="class-select" value={classFilter} onChange={e=>setClassFilter(e.target.value)}><option value="">Every class</option>{HOME_CATEGORIES.map(c=><option value={c.slug} key={c.slug}>{c.label}</option>)}</select><label className="sr-only" htmlFor="filter-search">Search collection</label><input id="filter-search" placeholder="Search the collection" type="search" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="pf-subject-chips">{["Mathematics","English","Science","Biology"].map(subject=><button className={query===subject?"selected":""} key={subject} onClick={()=>setQuery(query===subject?"":subject)}>{subject}</button>)}{filtered && <button onClick={()=>{setClassFilter("");setQuery("");}}>Clear filters</button>}</div>
        {filtered && <div className="pf-results"><p role="status">{results.length} {results.length===1?"book":"books & guides"} found</p>{results.length ? <div className="pf-hero-grid">{results.map(b=><BookCard key={b.id} book={b}/>)}</div>:<p>Try another subject or choose a different class.</p>}</div>}
      </section>
      {!filtered && sections.map(s=><Shelf key={s.title} {...s}/>)}
    </div>
    <div className="pf-word-strip" aria-hidden="true">LEARN SOMETHING NEW ✦ THE WORLD IS FULL OF IDEAS ✦ LEARN SOMETHING NEW ✦ THE WORLD IS FULL OF IDEAS ✦</div>
    <section className="pf-learning-feature" id="learn"><span className="pf-eyebrow">MORE THAN A BOOK</span><h2>Read it. Hear it.<br/><em>Understand it.</em></h2><p>Turn a new idea into something you can see, hear and explore.</p><div className="pf-learning-cards"><a href="/lessons/cell-membrane/index.html"><span className="pf-lesson-art pf-cell-art"/><div><small>SHORT VIDEO LESSON</small><h3>The cell’s smart boundary</h3><p>Three voices. One clear explanation.</p><b>Watch the lesson</b></div></a><a href="/lessons/inside-a-cell/index.html"><span className="pf-lesson-art pf-plant-art"/><div><small>INTERACTIVE BIOLOGY</small><h3>Welcome to Cell City</h3><p>Meet the organelles. Explore their world.</p><b>Start exploring</b></div></a></div></section>
    <section className="pf-anywhere"><div><span className="pf-eyebrow">YOUR NEXT CHAPTER IS ALWAYS CLOSE</span><h2>Learn anytime,<br/>anywhere.</h2><p>Open a guide on your phone, tablet or computer. Download it to keep learning offline, or print a copy for your study desk.</p><a className="pf-primary" href="#browse-books">Find your next read</a></div><div className="pf-device"><div className="pf-device-bar"><i/><i/><i/> STOIC LABS</div><h3>A little learning.<br/><em>A world of possibility.</em></h3><div className="pf-device-books">{[BOOKS[25],BOOKS[35],BOOKS[47]].map(b=><a href={`/book/${b.id}`} key={b.id}><Cover book={b}/></a>)}</div></div></section>
    <footer className="pf-footer"><div><Link className="pf-brand" href="/"><span className="pf-brand-icon" aria-hidden="true">▤</span>Stoic Labs</Link><p>Home of your next big discovery.</p></div><div><h3>EXPLORE</h3><a href="#browse-books">Books & guides</a><a href="#classes">School classes</a><a href="#learn">Interactive learning</a></div><div><h3>YOUR LIBRARY</h3><Link href="/library">Learning library</Link><Link href="/library/saved">Saved books</Link><Link href="/library/request">Request a resource</Link></div><div><h3>INFORMATION</h3><Link href="/privacy">Privacy</Link><Link href="/returns">Resource corrections</Link><a href="/books/senior-1-science.html" download>Download a sample guide</a></div><div className="pf-footer-bottom"><p>© 2026 Stoic Labs. Learn. Revise. Grow.</p><p>51 original short study guides · 1 original Biology handout</p></div></footer>
  </main>;
}
