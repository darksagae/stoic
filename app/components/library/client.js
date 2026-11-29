'use client';
import { useEffect, useState } from 'react';

export function useCatalogue(filters = {}) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString();
  const [state, setState] = useState({ loading: true, courses: [], resources: [], placements: [], error: '' });
  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: '' }));
    fetch('/api/library?' + query, { signal: controller.signal }).then(async (r) => { const data = await r.json(); if (!r.ok) throw new Error(data.error || 'Library unavailable.'); return data; }).then((data) => setState({ ...data, loading: false, error: '' })).catch((e) => { if (e.name !== 'AbortError') setState({ loading: false, courses: [], resources: [], placements: [], error: 'The library could not be loaded. Please refresh and try again.' }); });
    return () => controller.abort();
  }, [query]);
  return state;
}
const SAVED = 'stoic-library-resources-v1';
export function savedResources() { try { const values = JSON.parse(localStorage.getItem(SAVED)) || []; return Array.isArray(values) ? values.filter((s) => typeof s === 'string') : []; } catch { return []; } }
export function useSavedResources() {
  const [ids, setIds] = useState([]);
  useEffect(() => { const update = () => setIds(savedResources()); update(); window.addEventListener('stoic-library-saved', update); window.addEventListener('storage', update); return () => { window.removeEventListener('stoic-library-saved', update); window.removeEventListener('storage', update); }; }, []);
  function toggle(id) {
    const old = savedResources(); const next = old.includes(id) ? old.filter((s) => s !== id) : [...old, id];
    try { localStorage.setItem(SAVED, JSON.stringify(next)); window.dispatchEvent(new Event('stoic-library-saved')); return true; } catch { return false; }
  }
  return { ids, toggle };
}
export const REQUESTS_KEY = 'stoic-library-request-receipts-v1';
