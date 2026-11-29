'use client';
import { useEffect, useRef, useState } from 'react';
import { EXAMPLE_PAGES } from './example-pages';
import './flipbook.css';

export default function FlipbookExample() {
  const mount = useRef(null); const reader = useRef(null); const shell = useRef(null);
  const [page, setPage] = useState(0); const [portrait, setPortrait] = useState(false); const [ready, setReady] = useState(false); const [plain, setPlain] = useState(false); const [error, setError] = useState(''); const [jump, setJump] = useState('1'); const [fullscreen, setFullscreen] = useState(false);
  const count = EXAMPLE_PAGES.length;
  useEffect(() => {
    if (plain) return;
    let disposed = false; let instance;
    setReady(false); setError('');
    async function start() {
      try {
        const { PageFlip } = await import('page-flip');
        if (disposed || !mount.current) return;
        const book = document.createElement('div'); book.className = 'sample-book';
        for (const [index, item] of EXAMPLE_PAGES.entries()) {
          const node = document.createElement('div'); node.className = `sample-page${item.cover ? ' sample-cover' : ''}`;
          if (index === 0 || index === count - 1) node.dataset.density = 'hard';
          // These pages are fixed, original demonstration content; no uploaded HTML is used.
          node.innerHTML = `<div class="sample-page-inner">${item.html}${item.cover ? '' : `<footer class="sample-page-footer"><span>STOIC LABS · SCIENCE</span><span>${index + 1}</span></footer>`}</div>`;
          book.appendChild(node);
        }
        mount.current.replaceChildren(book);
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        instance = new PageFlip(book, { width: 410, height: 560, size: 'stretch', minWidth: 260, maxWidth: 410, minHeight: 355, maxHeight: 560, usePortrait: true, showCover: true, drawShadow: true, maxShadowOpacity: .22, flippingTime: reduced ? 1 : 750, mobileScrollSupport: false, swipeDistance: 25, clickEventForward: true, disableFlipByClick: false, startPage: page });
        reader.current = instance;
        instance.on('flip', (event) => { if (!disposed) { setPage(event.data); setJump(String(event.data + 1)); } });
        instance.on('changeOrientation', (event) => { if (!disposed) setPortrait(event.data === 'portrait'); });
        instance.loadFromHTML(book.querySelectorAll('.sample-page'));
        setPortrait(instance.getOrientation() === 'portrait'); setReady(true);
      } catch { if (!disposed) { setError('The animated reader could not load. You can still use the standard reading view.'); setReady(false); } }
    }
    start();
    return () => { disposed = true; reader.current = null; try { instance?.destroy(); } catch { /* The React-owned mount remains intact. */ } };
    // View changes create a fresh book at the last-read page. The library owns only mount children.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plain]);
  useEffect(() => { const onChange = () => setFullscreen(document.fullscreenElement === shell.current); document.addEventListener('fullscreenchange', onChange); return () => document.removeEventListener('fullscreenchange', onChange); }, []);
  function turn(direction) {
    if (!ready || !reader.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const step = portrait || page === 0 ? 1 : 2;
      reader.current.turnToPage(Math.max(0, Math.min(count - 1, page + direction * step)));
    } else direction > 0 ? reader.current.flipNext() : reader.current.flipPrev();
  }
  function go(event) { event.preventDefault(); const value = Number(jump); if (Number.isInteger(value) && value >= 1 && value <= count) reader.current?.turnToPage(value - 1); }
  async function toggleFullScreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await shell.current?.requestFullscreen(); } catch { setError('Full-screen is unavailable in this browser. The reader still works here.'); } }
  const range = portrait || page === 0 || page === count - 1 ? `Page ${page + 1} of ${count}` : `Pages ${page + 1}–${Math.min(page + 2, count)} of ${count}`;
  return <section ref={shell} className={`flip-reader${fullscreen ? ' is-fullscreen' : ''}`} aria-label="Photosynthesis example reader">
    <div className="flip-toolbar"><div><span className="flip-document-label">SCIENCE · READER EXAMPLE</span><strong>Photosynthesis</strong></div><div className="flip-view-options"><button onClick={() => setPlain((v) => !v)} aria-pressed={plain}>{plain ? 'Flipbook view' : 'Standard view'}</button><button onClick={toggleFullScreen}>{fullscreen ? 'Exit full screen' : 'Full screen'}</button></div></div>
    {error && <p className="flip-reader-message" role="alert">{error}</p>}
    {plain ? <div className="flip-standard"><p className="flip-standard-intro">Standard reading view · all {count} sample pages</p>{EXAMPLE_PAGES.map((item, index) => <article key={item.title}><span className="flip-standard-page">Page {index + 1} · {item.title}</span><div dangerouslySetInnerHTML={{ __html: item.html }} /></article>)}</div> : <>
      <div className="flip-stage" role="region" tabIndex={0} aria-label="Book pages. Use left and right arrow keys, click a page corner, or swipe to turn." onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); turn(e.key === 'ArrowRight' ? 1 : -1); } }}>
        {!ready && !error && <p className="flip-loading" role="status">Opening your book…</p>}
        <div className="flip-mount" ref={mount} aria-hidden="true" />
      </div>
      <div className="flip-controls"><button className="flip-turn-button" onClick={() => turn(-1)} disabled={!ready || page === 0} aria-label="Previous page">← <span>Previous</span></button><div className="flip-page-info"><span aria-live="polite" role="status">{ready ? range : 'Opening book'}</span><form onSubmit={go}><label htmlFor="flip-page-number">Go to page</label><input id="flip-page-number" type="number" min="1" max={count} value={jump} onChange={(e) => setJump(e.target.value)} disabled={!ready} /><button type="submit" disabled={!ready}>Go</button></form></div><button className="flip-turn-button" onClick={() => turn(1)} disabled={!ready || page >= count - 1} aria-label="Next page"><span>Next</span> →</button></div>
      <div className="flip-reading-progress" role="progressbar" aria-label="Reading progress" aria-valuemin={1} aria-valuemax={count} aria-valuenow={page + 1}><span style={{ width: `${(page + 1) / count * 100}%` }} /></div>
      <p className="flip-hint">Click a page corner, drag, swipe, or use the arrow buttons. Choose Standard view for selectable text.</p>
    </>}
  </section>;
}
