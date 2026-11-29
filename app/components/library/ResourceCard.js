'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSavedResources } from './client';
export default function ResourceCard({ resource }) {
  const { ids, toggle } = useSavedResources();
  const [error, setError] = useState('');
  const org = resource.organization;
  const organization = !org ? '' : org.context === 'kiu'
    ? [org.courseTitle, org.year && `Year ${org.year}`, org.period].filter(Boolean).join(' · ')
    : `${org.classSlug.replaceAll('-', ' ')} · ${org.subject}`;
  return <article className="lib-resource-card">
    <span className="lib-pill">{resource.type}</span><span className="lib-free">Free</span>
    <h3><Link href={`/library/resources/${resource.id}`}>{resource.title}</Link></h3>
    <p>{resource.description}</p>{organization && <p>{organization}</p>}
    <small>{resource.author !== 'Not specified' ? `${resource.author} · ` : ''}{resource.pages ? `${resource.pages} pages · ` : ''}{(resource.size / 1024 / 1024).toFixed(1)} MB</small>
    <div className="lib-card-actions"><Link href={`/library/resources/${resource.id}`}>Open notes →</Link><button type="button" aria-pressed={ids.includes(resource.id)} onClick={() => { if (!toggle(resource.id)) setError('Your browser could not save this resource.'); }}>{ids.includes(resource.id) ? 'Saved' : 'Save'}</button></div>
    {error && <p role="alert">{error}</p>}
  </article>;
}
