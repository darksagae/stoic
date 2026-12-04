'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCatalogue, useSavedResources, REQUESTS_KEY } from './client';
import ResourceCard from './ResourceCard';
import BOOKS from '@/lib/home-books.json';
import { BIOLOGY, BookCard } from './ShopStyleHome';
import './book-overview.css';
export default function SavedLibrary() {
  const data = useCatalogue(); const { ids } = useSavedResources(); const [requests, setRequests] = useState([]); const [tracking, setTracking] = useState(true); const [error, setError] = useState('');
  async function refresh() {
    setTracking(true); setError('');
    let receipts = [];
    try {
      receipts = JSON.parse(localStorage.getItem(REQUESTS_KEY)) || [];
      if (location.hash.startsWith('#receipt=')) {
        const receipt = JSON.parse(decodeURIComponent(location.hash.slice(9)));
        if (typeof receipt.id === 'string' && typeof receipt.token === 'string' && !receipts.some((r) => r.id === receipt.id)) receipts.push(receipt);
      }
      const rows = await Promise.all(receipts.map(async (receipt) => {
        const response = await fetch(`/api/library/requests/${receipt.id}`, { headers: { 'X-Request-Token': receipt.token } });
        return response.ok ? { ...await response.json(), receipt } : { id: receipt.id, unavailable: true, receipt };
      })); setRequests(rows);
    } catch { setError('Request tracking could not be loaded. Try again.'); }
    finally { setTracking(false); }
  }
  useEffect(() => { refresh(); }, []);
  function forget(id) {
    try { const refs = JSON.parse(localStorage.getItem(REQUESTS_KEY)) || []; localStorage.setItem(REQUESTS_KEY, JSON.stringify(refs.filter((r) => r.id !== id))); if (location.hash) history.replaceState(null, '', location.pathname); setRequests((r) => r.filter((x) => x.id !== id)); }
    catch { setError('Your browser could not remove the saved receipt.'); }
  }
  const localBooks = [BIOLOGY,...BOOKS].filter(b=>ids.includes(b.id));
  const resources = data.resources.filter((r) => ids.includes(r.id));
  return <>
    {localBooks.length > 0 && <section className="saved-narrated-books"><h2>Your narrated books</h2><div className="pf-hero-grid">{localBooks.map(book=><BookCard key={book.id} book={book}/>)}</div></section>}
    <p className="lib-notice">Saved resources and private request receipts are stored on this device. This is a reading list, not a purchase history. Forgetting a receipt removes this device’s tracking link; it does not delete the request.</p>
    <div className="lib-section-head"><h2>Saved resources</h2><span>{resources.length}</span></div>
    {data.loading ? <p role="status">Loading resources…</p> : data.error ? <p role="alert" className="lib-error">{data.error}</p> : resources.length ? <div className="lib-resource-grid">{resources.map((r) => <ResourceCard key={r.id} resource={r} />)}</div> : <div className="lib-empty"><h3>No saved resources yet</h3><p>Save a published resource from its detail page to find it here.</p><Link className="lib-button light" href="/library">Explore the library</Link></div>}
    {ids.length > resources.length + localBooks.length && !data.loading && <p className="lib-notice">Some saved resources are no longer published and have been hidden from this list.</p>}
    <div className="lib-section-head"><h2>Material requests</h2><button className="lib-button light" onClick={refresh}>Refresh request status</button></div>
    {tracking ? <p role="status">Loading your receipts…</p> : !requests.length && <p className="lib-status">No request receipts saved on this device.</p>}
    {requests.map((r) => <article key={r.id} className="lib-receipt"><span className="lib-pill">{r.unavailable ? 'Receipt unavailable' : r.status}</span><p>Reference: {r.id}</p>{r.unavailable ? <p>The request could not be opened with this saved receipt.</p> : <><strong>{r.courseQuery || r.researchTopic || 'School learning material'}</strong><p>{r.type} · Updated {r.updatedAt.slice(0, 10)}</p>{r.resourceId && <Link className="lib-button light" href={`/library/resources/${r.resourceId}`}>Open available resource</Link>}</>}<div className="lib-nav"><button className="lib-text-link" onClick={() => forget(r.id)}>Forget this receipt</button></div></article>)}
    {error && <p role="alert" className="lib-error">{error}</p>}
  </>;
}
