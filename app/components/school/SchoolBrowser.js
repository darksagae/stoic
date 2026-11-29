'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CATEGORIES, categorySlug } from '@/lib/categories';
import { SCHOOL_RESOURCES, RESOURCE_TYPES, subjectsForClass, filterSchoolResources } from '@/lib/school-resources';
import './school.css';
import LibraryExplorer from '../library/LibraryExplorer';
import '../library/library.css';

const GROUPS = [
  { label: 'Nursery', description: 'A playful start to learning', levels: ['Nursery'] },
  { label: 'Primary', description: 'Build strong foundations', levels: ['Primary'] },
  { label: 'Secondary', description: 'Explore subjects and prepare for exams', levels: ['O-Level', 'A-Level'] },
];

function BookIcon() {
  return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 4h5a4 4 0 0 1 4 4v13a5 5 0 0 0-5-2H3V4Zm18 0h-5a4 4 0 0 0-4 4v13a5 5 0 0 1 5-2h4V4Z" /></svg>;
}

export default function SchoolBrowser({ classSlug = '' }) {
  const category = CATEGORIES.find((c) => categorySlug(c) === classSlug);
  const [subject, setSubject] = useState('');
  const [type, setType] = useState('');
  const [query, setQuery] = useState('');
  const subjects = subjectsForClass(category);
  const resources = filterSchoolResources(SCHOOL_RESOURCES, { classSlug, subject, type, query });
  const searching = !!query.trim();
  const matchingClasses = CATEGORIES.filter((c) => `${c.label} ${c.shortLabel}`.toLowerCase().includes(query.toLowerCase().trim()));
  function reset() { setSubject(''); setType(''); setQuery(''); }

  return <main className="school-page section">
    {category && <nav className="school-breadcrumb" aria-label="Breadcrumb"><Link href="/">All classes</Link><span>/</span><span aria-current="page">{category.label}</span></nav>}
    <header className="school-intro">
      <span className="school-eyebrow">STOIC LABS · LEARN AT YOUR LEVEL</span>
      <h1>{category ? <>{category.label}<br /><span>Books &amp; learning resources.</span></> : <>Small beginnings.<br /><span>Brighter futures.</span></>}</h1>
      <p>{category ? `Explore ${category.label} books, notes, past papers and revision guides. Choose a subject to get started${category.exam ? `, including preparation for ${category.exam}` : ''}.` : 'Books, notes and revision resources for Baby, Middle, Top, Primary 1–7 and Senior 1–6. Choose your class, find your subject and keep learning.'}</p>
      <div className="school-context"><span>Ugandan national curriculum</span><span>Shared across schools</span>{category?.exam && <span>{category.exam} preparation</span>}</div>
    </header>

    {!category && <form className="school-search" role="search" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="school-search">{category ? `Search ${category.label} resources` : 'Search classes and learning resources'}</label>
      <div><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg><input id="school-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={category ? 'Search a subject, title or topic…' : 'Try Primary 3, Senior 4 or Mathematics…'} /></div>
    </form>}

    {!category && <section className="school-classes" aria-labelledby="classes-heading">
      <div className="school-section-heading"><div><span className="school-eyebrow">01 · CHOOSE YOUR CLASS</span><h2 id="classes-heading">A place for every learner.</h2></div><span>16 classes · Baby to Senior 6</span></div>
      {GROUPS.map((group) => {
        const classes = (searching ? matchingClasses : CATEGORIES).filter((c) => group.levels.includes(c.level));
        if (!classes.length) return null;
        return <div className="school-class-group" key={group.label}><div className="school-group-title"><h3>{group.label}</h3><p>{group.description}</p></div><div className="school-class-grid">{classes.map((c) => <Link className="school-class-card" key={c.label} href={`/category/${categorySlug(c)}`} prefetch={false}><span className="school-class-icon">{c.shortLabel}</span><strong>{c.label}</strong><span className="school-class-caption">{c.exam ? `${c.exam} preparation` : 'Books & notes'}</span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" /></svg></Link>)}</div></div>;
      })}
      {searching && !matchingClasses.length && <p className="school-search-hint">No class names match “{query}”. Matching resources appear below when available.</p>}
    </section>}

    {category && <>
      <div className="school-switch"><label htmlFor="school-class-switch">Class</label><select id="school-class-switch" value={classSlug} onChange={(e) => { window.location.assign(`/category/${e.target.value}`); }}>{CATEGORIES.map((c) => <option key={c.label} value={categorySlug(c)}>{c.label}</option>)}</select><Link href="/">View all classes</Link></div>
      <section className="school-subjects" aria-labelledby="subjects-heading"><div className="school-section-heading"><div><span className="school-eyebrow">02 · CHOOSE YOUR {category.level === 'Nursery' ? 'LEARNING AREA' : 'SUBJECT'}</span><h2 id="subjects-heading">{category.level === 'Nursery' ? 'Learning areas' : `${category.label} subjects`}</h2></div></div>
        <div className="school-subject-grid"><button className={`school-subject${!subject ? ' is-selected' : ''}`} aria-pressed={!subject} onClick={() => setSubject('')}>All subjects</button>{subjects.map((s) => <button className={`school-subject${subject === s ? ' is-selected' : ''}`} key={s} aria-pressed={subject === s} onClick={() => setSubject(s)}>{s}</button>)}</div>
      </section>
    </>}

    {category && <LibraryExplorer key={classSlug + subject} classSlug={classSlug} subject={subject} heading={subject || `${category.label} learning resources`} />}
    {!category && searching && <LibraryExplorer heading="Search the learning library" searchQuery={query} onClearQuery={() => setQuery('')} />}

    {!category && !searching && <section className="school-how" aria-label="How to find learning resources">{[['01', 'Choose a class', 'From Baby through Senior 6.'], ['02', 'Find a subject', 'Browse subjects for your level.'], ['03', 'Pick your resource', 'Books, notes, past papers or revision guides.']].map(([n, title, text]) => <div key={n}><span>{n}</span><h3>{title}</h3><p>{text}</p></div>)}</section>}
    {!category && !searching && <section className="school-kiu-link"><div><span className="school-eyebrow">UNIVERSITY PILOT</span><h2>Studying at KIU?</h2><p>Find Main Campus programmes and request course notes.</p></div><Link className="school-reset" href="/kiu">Explore KIU Main Campus</Link></section>}
  </main>;
}
