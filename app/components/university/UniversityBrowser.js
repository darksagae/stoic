'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { UNIVERSITIES } from '@/lib/universities';
import { UNIVERSITY_RESOURCES } from '@/lib/university-resources';
import './university.css';

const STORAGE_KEY = 'stoic-university-selection-v1';
const EMPTY = { universityId: '', campus: '', programme: '', year: '', semester: '', courseUnit: '', type: '' };
const TYPES = ['Notes', 'Textbook', 'Past paper', 'Revision guide'];

export default function UniversityBrowser() {
  const [selection, setSelection] = useState(EMPTY);
  const [search, setSearch] = useState('');
  const [remembered, setRemembered] = useState(false);
  const [notice, setNotice] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const requestRef = useRef(null);
  const university = UNIVERSITIES.find((u) => u.id === selection.universityId);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && UNIVERSITIES.some((u) => u.id === saved.universityId)) {
        setSelection({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).filter((k) => typeof saved[k] === 'string').map((k) => [k, saved[k]])) });
        setRemembered(true);
      }
    } catch { /* Browsing remains available without storage. */ }
  }, []);

  function choose(id) {
    setSelection({ ...EMPTY, universityId: id });
    setSearch(''); setRequesting(false); setRequestStatus(null); setNotice('');
  }
  function update(key, value) {
    const order = ['universityId', 'campus', 'programme', 'year', 'semester', 'courseUnit'];
    setSelection((old) => {
      const next = { ...old, [key]: value };
      // Changing a programme or study period clears dependent course choices.
      const index = order.indexOf(key);
      if (index >= 2) for (const dependent of order.slice(index + 1)) next[dependent] = '';
      return next;
    });
    setNotice(''); setRequestStatus(null);
  }
  function remember() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
      setRemembered(true); setNotice('Your selection is saved on this device.');
    } catch { setNotice('Your browser could not save this selection. You can still browse.'); }
  }
  function forget() {
    try { localStorage.removeItem(STORAGE_KEY); setRemembered(false); setNotice('Saved selection removed from this device.'); }
    catch { setNotice('Your browser could not remove the saved selection.'); }
  }
  async function requestNotes(event) {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    setSending(true); setRequestStatus(null);
    try {
      const response = await fetch('/api/notes-requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selection, type: selection.type || 'Notes', email: form.get('email'), details: form.get('details') }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your request could not be saved. Please try again.');
      setRequestStatus({ ok: true, text: `Request received. Reference: ${data.id}. We’ll use these details to find the right material; availability is not guaranteed.` });
    } catch (error) { setRequestStatus({ ok: false, text: error.message }); }
    finally { setSending(false); }
  }

  const query = search.trim().toLowerCase();
  const universities = UNIVERSITIES.filter((u) => `${u.name} ${u.town}`.toLowerCase().includes(query));
  const resources = UNIVERSITY_RESOURCES.filter((r) =>
    r.universityId === selection.universityId &&
    (!selection.campus || (r.campus || '').toLowerCase().includes(selection.campus.toLowerCase())) &&
    (!selection.programme || r.programme.toLowerCase().includes(selection.programme.toLowerCase())) &&
    (!selection.year || String(r.year) === selection.year) &&
    (!selection.semester || String(r.semester) === selection.semester) &&
    (!selection.courseUnit || `${r.courseUnit} ${r.courseCode}`.toLowerCase().includes(selection.courseUnit.toLowerCase())) &&
    (!selection.type || r.type === selection.type)
  );
  const programmes = [...new Set(UNIVERSITY_RESOURCES.filter((r) => r.universityId === selection.universityId).map((r) => r.programme))];
  const courses = [...new Set(resources.map((r) => `${r.courseCode} ${r.courseUnit}`))];

  return (
    <main className="uni-page section">
      <nav className="uni-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span aria-current="page">University</span></nav>
      <header className="uni-intro">
        <span className="uni-eyebrow">STOIC LABS · UNIVERSITY</span>
        <h1>Your university.<br />Your course. Your notes.</h1>
        <p>Find books, lecture notes and revision resources for your programme. Start with your university, then narrow down to the course unit you need.</p>
      </header>
      <ol className="uni-steps" aria-label="Find your notes">
        {['University', 'Programme', 'Year & semester', 'Course unit', 'Resources'].map((step, i) => <li key={step}><span>{i + 1}</span>{step}</li>)}
      </ol>

      <section className="uni-directory" aria-labelledby="uni-directory-title">
        <div className="uni-section-head"><div><h2 id="uni-directory-title">Choose your university</h2><p>{UNIVERSITIES.length} universities · listed alphabetically</p></div>{university && <button className="uni-text-button" onClick={() => choose('')}>Change university</button>}</div>
        {university ? <div className="uni-selected">{university.id === "kampala-international-university" && <img className="uni-directory-logo" src="/images/universities/kiu.png" alt="Kampala International University logo" width="120" height="49"/>}<div><h3>{university.name}</h3>{university.town && <p>{university.town}</p>}</div><span className="uni-selected-label">Selected</span></div> : <>
          <label className="uni-search-label" htmlFor="university-search">Search by university or town</label>
          <input id="university-search" className="uni-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Try Makerere, Kyambogo or Kampala…" />
          <p className="uni-result-count" role="status">{universities.length} {universities.length === 1 ? 'university' : 'universities'} found</p>
          <div className="uni-directory-grid">
            {universities.map((u) => <button key={u.id} className="uni-choice" onClick={() => choose(u.id)}><span className="uni-choice-name">{u.id === "kampala-international-university" && <img className="uni-directory-logo" src="/images/universities/kiu.png" alt="" width="88" height="36"/>}<strong>{u.name}</strong>{u.town && <small>{u.town}</small>}</span><span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span></button>)}
          </div>
          {!universities.length && <div className="uni-empty"><h3>No matching university</h3><p>Try another name or town.</p><button className="uni-button uni-button-light" onClick={() => setSearch('')}>Show all universities</button></div>}
        </>}
      </section>

      {university && <>
        {university.id === "kampala-international-university" && <p><Link className="uni-text-button" href="/kiu">Browse the KIU programme guide →</Link></p>}
        <section className="uni-study" aria-labelledby="study-title">
          <div className="uni-section-head"><div><h2 id="study-title">Choose your study details</h2><p>No programmes listed yet? Enter yours to request the right notes.</p></div></div>
          <div className="uni-fields">
            <label>Programme<input list="university-programmes" value={selection.programme} onChange={(e) => update('programme', e.target.value)} placeholder="e.g. Bachelor of Commerce" maxLength={160} /></label>
            <datalist id="university-programmes">{programmes.map((p) => <option key={p} value={p} />)}</datalist>
            <label>Campus <span className="uni-optional">(optional)</span><input value={selection.campus} onChange={(e) => update('campus', e.target.value)} placeholder="Campus name" maxLength={120} /></label>
            <label>Year<select disabled={!selection.programme.trim()} value={selection.year} onChange={(e) => update('year', e.target.value)}><option value="">Choose year</option>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>Year {y}</option>)}</select></label>
            <label>Semester<select disabled={!selection.year} value={selection.semester} onChange={(e) => update('semester', e.target.value)}><option value="">Choose semester</option><option value="1">Semester 1</option><option value="2">Semester 2</option><option value="3">Semester 3 / Trimester 3</option></select></label>
            <label>Course unit or code<input list="university-courses" disabled={!selection.semester} value={selection.courseUnit} onChange={(e) => update('courseUnit', e.target.value)} placeholder="e.g. Financial Accounting / ACC 1101" maxLength={160} /></label>
            <datalist id="university-courses">{courses.map((c) => <option key={c} value={c} />)}</datalist>
            <label>Resource type<select value={selection.type} onChange={(e) => update('type', e.target.value)}><option value="">All resources</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <div className="uni-save"><button className="uni-button uni-button-light" onClick={remember}>Remember my selection</button>{remembered && <button className="uni-text-button" onClick={forget}>Forget saved selection</button>}<p role="status">{notice}</p></div>
        </section>
        <section className="uni-resources" aria-labelledby="resources-title">
          <div className="uni-section-head"><h2 id="resources-title">Books &amp; notes{selection.courseUnit ? ` · ${selection.courseUnit}` : ''}</h2><span>{resources.length} resources</span></div>
          {resources.length ? <div className="uni-directory-grid">{resources.map((r) => <article key={r.id} className="uni-resource"><span className="uni-eyebrow">{r.type}</span><h3>{r.title}</h3><p>{university.name}{r.campus ? ` · ${r.campus}` : ''}</p><p>{r.programme} · Year {r.year} · Semester {r.semester}</p><p>{r.courseUnit} · {r.courseCode}</p><p>Academic year: {r.academicYear} · Updated: {r.updatedAt}</p><p>{r.pages} pages · {r.priceUgx ? `UGX ${r.priceUgx.toLocaleString()}` : 'Free'}</p>{r.previewUrl && <a className="uni-text-button" href={r.previewUrl}>Preview</a>}</article>)}</div> : <div className="uni-empty"><span className="uni-book-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4V4Zm16 0h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h3V4Z" /></svg></span><h3>No notes available yet</h3><p>We haven’t added resources {selection.programme ? `for ${selection.programme} at` : 'for'} {university.name}{selection.courseUnit ? ` — ${selection.courseUnit}` : ''}. Tell us what you need.</p><button className="uni-button" onClick={() => { setRequesting(true); setTimeout(() => requestRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0); }}>Request notes</button></div>}
        </section>
        {requesting && <section ref={requestRef} className="uni-request" aria-labelledby="request-title"><h2 id="request-title">Request notes</h2><p>Your request is for <strong>{university.name}</strong>. Complete your programme, year, semester and course unit above, then leave your contact details below.</p>
          <form onSubmit={requestNotes}>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" /></label>
            <label>Anything else? <span className="uni-optional">(optional)</span><textarea name="details" maxLength={2000} rows={3} placeholder="Topics, lecturer, academic year, or the type of material you need" /></label>
            {(!selection.programme.trim() || !selection.year || !selection.semester || !selection.courseUnit.trim()) && <p className="uni-validation">Add your programme, year, semester and course unit above to send a request.</p>}
            <p className="uni-privacy">We’ll use your email to respond about this request.</p>
            <button className="uni-button" disabled={sending || requestStatus?.ok || !selection.programme.trim() || !selection.year || !selection.semester || !selection.courseUnit.trim()}>{sending ? 'Sending…' : requestStatus?.ok ? 'Request received' : 'Send request'}</button>
            {requestStatus && <p className={requestStatus.ok ? 'uni-success' : 'uni-validation'} role={requestStatus.ok ? 'status' : 'alert'}>{requestStatus.text}</p>}
          </form>
        </section>}
      </>}
    </main>
  );
}
