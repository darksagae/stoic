'use client';
import { useState } from 'react';
import Link from 'next/link';
import { KIU_MAIN_PROGRAMMES, findKiuProgramme } from '@/lib/kiu-main';
import { CATEGORIES, categorySlug } from '@/lib/categories';
import { subjectsForClass } from '@/lib/school-resources';
import { REQUESTS_KEY } from './client';
const TYPES = ['Notes', 'Books', 'Past papers', 'Revision guides'];
export default function RequestForm({ initial = {} }) {
  const [form, setForm] = useState({ context: initial.context === 'school' ? 'school' : 'kiu', programmeId: initial.programmeId || '', classSlug: initial.classSlug || '', subject: initial.subject || '', courseId: initial.courseId || '', courseQuery: initial.courseQuery || '', researchTopic: '', specialization: initial.specialization || '', year: initial.year || '', period: initial.period || '', academicYear: '', type: 'Notes', email: '', details: '' });
  const [save, setSave] = useState(true); const [sending, setSending] = useState(false); const [result, setResult] = useState(null);
  const programme = findKiuProgramme(form.programmeId); const category = CATEGORIES.find((c) => categorySlug(c) === form.classSlug);
  function update(key, value) { setForm((f) => ({ ...f, [key]: value, ...(key === 'programmeId' ? { specialization: '', courseId: '', year: '', period: '' } : key === 'classSlug' ? { subject: '' } : key === 'context' ? { courseId: '' } : {}) })); setResult(null); }
  async function submit(event) {
    event.preventDefault(); setSending(true); setResult(null);
    try {
      const response = await fetch('/api/library/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Your request could not be saved.');
      let stored = false;
      if (save) try { const previous = JSON.parse(localStorage.getItem(REQUESTS_KEY)) || []; localStorage.setItem(REQUESTS_KEY, JSON.stringify([...previous, { id: data.id, token: data.token }])); stored = true; } catch { /* Show the private tracking link below instead. */ }
      setResult({ ok: true, ...data, stored });
    } catch (error) { setResult({ ok: false, error: error.message }); }
    finally { setSending(false); }
  }
  return <form className="lib-request-form" onSubmit={submit}>
    <div className="lib-form-grid"><label>Learning area<select aria-label="Learning area" value={form.context} onChange={(e) => update('context', e.target.value)}><option value="kiu">KIU Main Campus</option><option value="school">School: Baby–Senior 6</option></select></label><label>Resource type<select aria-label="Resource type" value={form.type} onChange={(e) => update('type', e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label></div>
    {form.context === 'kiu' ? <>
      <label>Programme<select aria-label="Programme" required value={form.programmeId} onChange={(e) => update('programmeId', e.target.value)}><option value="">Choose your programme</option>{KIU_MAIN_PROGRAMMES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      {programme?.specializations.length > 0 && <label>Specialization, if known<select aria-label="Specialization, if known" value={form.specialization} onChange={(e) => update('specialization', e.target.value)}><option value="">Common units / not chosen yet</option>{programme.specializations.map((s) => <option key={s}>{s}</option>)}</select></label>}
      <div className="lib-form-grid"><label>Course title or code, if known<input maxLength={240} value={form.courseQuery} onChange={(e) => update('courseQuery', e.target.value)} placeholder="A course name is enough if you do not know the code" /></label><label>Research topic or stage, if applicable<input maxLength={300} value={form.researchTopic} onChange={(e) => update('researchTopic', e.target.value)} placeholder="Describe your research topic or the guide you need" /></label></div>
      <p className="lib-notice">Enter a course title/code or a research topic. A semester or invented course code is not required for research material.</p>
      <div className="lib-form-grid"><label>Year of study (optional)<input value={form.year} maxLength={32} onChange={(e) => update('year', e.target.value)} /></label><label>Study period (optional)<input value={form.period} maxLength={80} onChange={(e) => update('period', e.target.value)} placeholder="As shown on your timetable" /></label></div>
    </> : <div className="lib-form-grid"><label>Class<select aria-label="Class" required value={form.classSlug} onChange={(e) => update('classSlug', e.target.value)}><option value="">Choose class</option>{CATEGORIES.map((c) => <option key={c.label} value={categorySlug(c)}>{c.label}</option>)}</select></label><label>Subject<select aria-label="Subject" required value={form.subject} onChange={(e) => update('subject', e.target.value)}><option value="">Choose subject</option>{subjectsForClass(category).map((s) => <option key={s}>{s}</option>)}</select></label></div>}
    <div className="lib-form-grid"><label>Academic year (optional)<input maxLength={32} value={form.academicYear} onChange={(e) => update('academicYear', e.target.value)} /></label><label>Email address<input type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={(e) => update('email', e.target.value)} /></label></div>
    <label>What material do you need?<textarea aria-label="What material do you need?" maxLength={2000} value={form.details} onChange={(e) => update('details', e.target.value)} placeholder="Topics, syllabus, exam sitting or other details that help identify the resource" /></label>
    <label className="lib-checkbox"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />Keep the private request receipt on this device</label>
    <p className="lib-status">We use your email to respond to this request. Receipt tracking works in My library; availability is not guaranteed and no automatic email is sent.</p>
    <button className="lib-button" disabled={sending || result?.ok}>{sending ? 'Saving request…' : result?.ok ? 'Request received' : 'Send material request'}</button>
    {result?.ok && <div className="lib-success" role="status"><strong>Request received</strong><p>Reference: {result.id}</p>{result.stored ? <Link className="lib-text-link" href="/library/saved">Track it in My library</Link> : <><p>Tracking was not saved on this device. Keep this private receipt to follow the request.</p><Link className="lib-text-link" href={`/library/saved#receipt=${encodeURIComponent(JSON.stringify({ id: result.id, token: result.token }))}`}>Open private tracking receipt</Link></>}</div>}
    {result && !result.ok && <p className="lib-error" role="alert">{result.error}</p>}
  </form>;
}
