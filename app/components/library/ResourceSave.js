'use client';
import { useState } from 'react';
import { useSavedResources } from './client';
export default function ResourceSave({ id }) { const { ids, toggle } = useSavedResources(); const [error, setError] = useState(''); return <><button className="lib-button light" aria-pressed={ids.includes(id)} onClick={() => { if (!toggle(id)) setError('Your browser could not save the resource.'); }}>{ids.includes(id) ? 'Saved to My library' : 'Save to My library'}</button>{error && <span role="alert">{error}</span>}</>; }
