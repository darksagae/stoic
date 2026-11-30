'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { CATEGORIES, categorySlug } from '@/lib/categories';

/**
 * The menu behind the header's menu button: where to go, the account, and the
 * categories. Closes on Esc, on the dimmed backdrop and on any choice.
 */
export default function MenuDrawer({ open, onClose }) {

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = was;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="menu-wrap">
      <div className="menu-backdrop" onClick={onClose} />
      <nav className="menu-drawer" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="menu-top">
          <span className="menu-title">Menu</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close menu">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div className="menu-links">
          <Link href="/" onClick={onClose}>Browse classes</Link>
          <Link href="/library" onClick={onClose}>Search learning library</Link>
          <Link href="/flipbook" onClick={onClose}>Try the flipbook reader</Link>
          <Link href="/library/manage/ebooks" onClick={onClose}>Ebook studio</Link>
          <Link href="/library/manage" onClick={onClose}>Admin · notes & ebooks</Link>
          <Link href="/library/saved" onClick={onClose}>My library</Link>
          <Link href="/library/request" onClick={onClose}>Request material</Link>
        </div>

        <p className="menu-h">Categories</p>
        <div className="menu-links">
          {CATEGORIES.map((c) => (
            <Link key={c.keyword} href={`/category/${categorySlug(c)}`} prefetch={false} onClick={onClose}>{c.label}</Link>
          ))}
        </div>

        <p className="menu-h">Universities</p>
        <div className="menu-links"><Link href="/universities" onClick={onClose}>Browse all universities</Link><Link href="/kiu" onClick={onClose}>KIU programme guide</Link></div>

        <p className="menu-h">Help</p>
        <div className="menu-links">
          <Link href="/returns" onClick={onClose}>Resource access &amp; corrections</Link>
          <Link href="/privacy" onClick={onClose}>Privacy policy</Link>
          <Link href="/library/request" onClick={onClose}>Request help with material</Link>
        </div>


      </nav>
    </div>
  );
}
