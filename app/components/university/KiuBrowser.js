'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KIU_MAIN_PROGRAMMES, KIU_SOURCE, KIU_QUALIFICATIONS, filterKiuProgrammes, findKiuProgramme, kiuDuration } from '@/lib/kiu-main';
import ProgrammeLibrary from '../library/ProgrammeLibrary';
import '../library/library.css';
import './university.css';
import './kiu.css';

const STORAGE = 'stoic-kiu-main-selection-v1';
const UNITS = [...new Set(KIU_MAIN_PROGRAMMES.map((p) => p.academicUnit))];


export default function KiuBrowser({ initialProgrammeId = '' }) {
  const programme = findKiuProgramme(initialProgrammeId);
  const [query, setQuery] = useState('');
  const [unit, setUnit] = useState('');
  const [qualification, setQualification] = useState('');
  const [mode, setMode] = useState('');
  const [limit, setLimit] = useState(18);
  const [savedId, setSavedId] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE));
      if (!saved || !findKiuProgramme(saved.programmeId)) return;
      setSavedId(saved.programmeId);

    } catch { /* Optional storage does not block browsing. */ }
  }, [initialProgrammeId]);

  function filter(setter, value) { setter(value); setLimit(18); }

  const matches = filterKiuProgrammes({ query, academicUnit: unit, qualification, studyMode: mode });


  return <main className="uni-page section kiu-page">
    <nav className="uni-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span>{programme ? <><Link href="/kiu">KIU Main Campus</Link><span>/</span><span aria-current="page">Programme</span></> : <span aria-current="page">KIU Main Campus</span>}</nav>
    <header className="uni-intro">
      <img className="kiu-official-logo" src="/images/universities/kiu.png" alt="Kampala International University" width="352" height="144" />
      <span className="uni-eyebrow">STOIC LABS · KIU MAIN CAMPUS</span>
      <h1>{programme ? programme.name : <>Your programme.<br />Your next chapter.</>}</h1>
      <p>{programme ? 'Choose your year, semester and subject to find uploaded notes.' : 'Choose your programme, then filter notes by year, semester, subject and resource type.'}</p>
      <div className="kiu-badges"><span>Kansanga, Kampala</span><span>Manually uploaded notes</span><span>Main Campus only</span></div>
    </header>
    <ol className="uni-steps" aria-label="Find your KIU notes">{['Programme', 'Year & semester', 'Course / subject', 'Notes'].map((step, i) => <li key={step}><span>{i + 1}</span>{step}</li>)}</ol>

    {!programme ? <section aria-labelledby="kiu-programmes-title" className="uni-directory">
      <div className="uni-section-head"><div><h2 id="kiu-programmes-title">Find your programme</h2><p>{KIU_MAIN_PROGRAMMES.length} distinct entries across {UNITS.length} colleges and schools</p></div></div>
      {savedId && <div className="kiu-saved"><div><small>YOUR SAVED PROGRAMME</small><strong>{findKiuProgramme(savedId)?.name}</strong></div><Link href={`/kiu/programmes/${savedId}`} className="uni-button uni-button-light">Continue</Link></div>}
      <label className="uni-search-label" htmlFor="kiu-search">Search programmes</label>
      <input id="kiu-search" className="uni-search" type="search" value={query} onChange={(e) => filter(setQuery, e.target.value)} placeholder="Try Business Administration, Computer Science or Law…" />
      <div className="kiu-directory-filters">
        <div><label htmlFor="kiu-unit">College or school</label><select id="kiu-unit" value={unit} onChange={(e) => filter(setUnit, e.target.value)}><option value="">All colleges &amp; schools</option>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
        <div><label htmlFor="kiu-qualification">Qualification</label><select id="kiu-qualification" value={qualification} onChange={(e) => filter(setQualification, e.target.value)}><option value="">All qualifications</option>{KIU_QUALIFICATIONS.map((q) => <option key={q}>{q}</option>)}</select></div>

      </div>

      <p className="uni-result-count" role="status">{matches.length} {matches.length === 1 ? 'programme' : 'programmes'} found</p>
      <div className="uni-directory-grid">{matches.slice(0, limit).map((p) => <Link className="kiu-programme-card" key={p.id} href={`/kiu/programmes/${p.id}`} prefetch={false}><span className="kiu-qualification">{p.qualification}</span><h3>{p.name}</h3><p>{p.academicUnit}</p><span className="kiu-card-action">View programme <span aria-hidden="true">→</span></span></Link>)}</div>
      {!matches.length && <div className="uni-empty"><h3>No matching programmes</h3><p>Try a different name or clear your filters.</p><button className="uni-button uni-button-light" onClick={() => { setQuery(''); setUnit(''); setQualification(''); setMode(''); setLimit(18); }}>Clear programme filters</button></div>}
      {matches.length > limit && <div className="kiu-more"><button className="uni-button uni-button-light" onClick={() => setLimit((n) => n + 18)}>Show more programmes</button><p>Showing {Math.min(limit, matches.length)} of {matches.length}</p></div>}
    </section> : <>
      <ProgrammeLibrary programme={programme} />
    </>}
  </main>;
}
