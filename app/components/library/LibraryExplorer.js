'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useCatalogue } from './client';
import ResourceCard from './ResourceCard';
import { KIU_MAIN_PROGRAMMES } from '@/lib/kiu-main';
import { CATEGORIES, categorySlug } from '@/lib/categories';
import { subjectsForClass } from '@/lib/school-resources';
const TYPES = ['Notes', 'Books', 'Past papers', 'Revision guides'];
export default function LibraryExplorer({ programmeId = '', courseId = '', classSlug = '', subject = '', heading = 'Find your study notes', searchQuery, onClearQuery, initialArea = 'school', initialQuery = '' }) {
  const [area, setArea] = useState(initialArea === 'kiu' ? 'kiu' : 'school');
  const studentArea = classSlug ? 'school' : programmeId || courseId ? 'kiu' : area;
  const [programme, setProgramme] = useState(''); const [schoolClass, setSchoolClass] = useState('');
  const activeProgramme = programmeId || programme; const activeClass = classSlug || schoolClass;
  const data = useCatalogue({ programmeId: activeProgramme, courseId, classSlug: activeClass, subject });
  const [localQuery, setQuery] = useState(initialQuery); const query = searchQuery ?? localQuery;
  const [type, setType] = useState(''); const [year, setYear] = useState(''); const [period, setPeriod] = useState(''); const [course, setCourse] = useState(''); const [schoolSubject, setSchoolSubject] = useState('');
  const category = CATEGORIES.find((c) => categorySlug(c) === activeClass);
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const placements = data.placements.filter((p) => (!year || p.year === year) && (!period || p.period === period) && (!(courseId || course) || p.courseId === (courseId || course)));
  const resources = data.resources.filter((r) => (studentArea === 'school' ? r.schoolTags.length > 0 : r.placementIds.length > 0) && (!type || r.type === type) && (!schoolSubject || r.schoolTags.some((t) => t.classSlug === activeClass && t.subject === schoolSubject)) && (!(activeProgramme || courseId || course || year || period) || r.placementIds.some((id) => placements.some((p) => p.id === id))) && terms.every((t) => `${r.title} ${r.description} ${r.topics.join(' ')} ${data.courses.filter((c) => c.placements.some((p) => r.placementIds.includes(p.id))).map((c) => c.code + ' ' + c.title).join(' ')} ${r.schoolTags.map((tag) => tag.subject).join(' ')}`.toLowerCase().includes(t)));
  const years = [...new Set(['1', '2', '3', '4', '5', '6', ...data.placements.map((p) => p.year).filter(Boolean)])].sort();
  const periods = [...new Set(['Semester 1', 'Semester 2', 'Semester 3', ...data.placements.map((p) => p.period).filter(Boolean)])];
  const courses = data.courses.filter((c) => data.resources.some((r) => r.placementIds.some((id) => c.placements.some((p) => p.id === id && (!year || p.year === year) && (!period || p.period === period)))));
  const requestQuery = new URLSearchParams({ context: studentArea, ...(activeProgramme ? { programmeId: activeProgramme } : {}), ...(courseId || course ? { courseId: courseId || course } : {}), ...(activeClass ? { classSlug: activeClass, subject: subject || schoolSubject } : {}), ...(query ? { courseQuery: query } : {}), ...(year ? { year } : {}), ...(period ? { period } : {}) });
  const filtered = query || type || year || period || course || schoolSubject || programme || schoolClass;
  function clear() { setQuery(''); onClearQuery?.(); setType(''); setYear(''); setPeriod(''); setCourse(''); setSchoolSubject(''); setProgramme(''); setSchoolClass(''); }
  return <section className="lib-explorer" aria-label="Notes filters">
    <div className="lib-section-head"><div><span className="lib-kicker">NOTES LIBRARY</span><h2>{heading}</h2></div><Link href="/library/saved" className="lib-text-link">My library</Link></div>
    {!programmeId && !classSlug && !courseId && <div className="student-paths" role="group" aria-label="Choose your learning level">
      <button type="button" className={area === 'school' ? 'selected' : ''} aria-pressed={area === 'school'} onClick={() => { clear(); setArea('school'); }}><strong>School notes</strong><span>Baby, Middle, Top · Primary 1–7 · Senior 1–6</span></button>
      <button type="button" className={area === 'kiu' ? 'selected' : ''} aria-pressed={area === 'kiu'} onClick={() => { clear(); setArea('kiu'); }}><strong>KIU notes</strong><span>Main Campus · Find your programme and course</span></button>
    </div>}
    <ol className="student-steps" aria-label="Find your notes">{(studentArea === 'school' ? ['Class', 'Subject', 'Resource type'] : ['Programme', 'Year', 'Semester', 'Course / subject', 'Resource type']).map((step, i) => <li key={step}><span>{i + 1}</span>{step}</li>)}</ol>
    {searchQuery === undefined && <><label htmlFor={`notes-search-${programmeId || classSlug || courseId || 'all'}`}>Search notes, subjects or topics</label><input id={`notes-search-${programmeId || classSlug || courseId || 'all'}`} className="lib-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title, subject or course code…" /></>}
    <div className="lib-filter-grid">
      {!programmeId && !classSlug && !courseId && studentArea === 'kiu' && <label>Programme<select aria-label="Programme" value={programme} onChange={(e) => { setProgramme(e.target.value); setSchoolClass(''); setSchoolSubject(''); setYear(''); setPeriod(''); setCourse(''); }}><option value="">Choose your programme</option>{KIU_MAIN_PROGRAMMES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
      {!programmeId && !classSlug && !courseId && studentArea === 'school' && <label>Class<select aria-label="Class" value={schoolClass} onChange={(e) => { setSchoolClass(e.target.value); setProgramme(''); setYear(''); setPeriod(''); setCourse(''); setSchoolSubject(''); }}><option value="">Choose your class</option>{CATEGORIES.map((c) => <option key={c.label} value={categorySlug(c)}>{c.label}</option>)}</select></label>}
      {studentArea === 'kiu' && <><label>Year of study<select aria-label="Year of study" disabled={!activeProgramme && !courseId} value={year} onChange={(e) => { setYear(e.target.value); setPeriod(''); setCourse(''); }}><option value="">All years</option>{years.map((y) => <option key={y} value={y}>Year {y}</option>)}</select></label><label>Semester<select aria-label="Semester" disabled={!year} value={period} onChange={(e) => { setPeriod(e.target.value); setCourse(''); }}><option value="">All semesters</option>{periods.map((p) => <option key={p}>{p}</option>)}</select></label>{!courseId && <label>Course / subject<select aria-label="Course / subject" disabled={!period} value={course} onChange={(e) => setCourse(e.target.value)}><option value="">All courses / subjects</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}{c.code ? ` (${c.code})` : ''}</option>)}</select></label>}</>}
      {studentArea === 'school' && !subject && <label>Subject<select aria-label="Subject" disabled={!activeClass} value={schoolSubject} onChange={(e) => setSchoolSubject(e.target.value)}><option value="">All subjects</option>{subjectsForClass(category).map((s) => <option key={s}>{s}</option>)}</select></label>}
    </div>
    <div className="lib-tabs" role="group" aria-label="Resource type">{['', ...TYPES].map((t) => <button key={t} className={type === t ? 'active' : ''} aria-pressed={type === t} onClick={() => setType(t)}>{t || 'All types'}</button>)}</div>
    {data.loading ? <p role="status" className="lib-status">Loading notes…</p> : data.error ? <p role="alert" className="lib-error">{data.error}</p> : <><div className="lib-section-head"><h3>Your notes &amp; study resources</h3><span role="status">{resources.length} found</span></div>{resources.length ? <div className="lib-resource-grid">{resources.map((r) => <ResourceCard key={r.id} resource={r} />)}</div> : <div className="lib-empty"><h3>No notes found</h3><p>{filtered ? 'No notes match this selection yet. Try another subject or clear your filters.' : 'Choose your class or programme to narrow down your notes.'}</p><Link className="lib-button" href={`/library/request?${requestQuery}`}>Request material</Link></div>}{filtered && <button className="lib-button light" onClick={clear}>Clear filters</button>}</>}
  </section>;
}
