'use client';
import { useState } from 'react';
import Link from 'next/link';
import MenuDrawer from './MenuDrawer';
export default function SiteHeader() {
  const [menu, setMenu] = useState(false);
  return <>
    <div className="announcement"><div className="marquee">{Array.from({ length: 8 }).map((_, i) => <span key={i} aria-hidden={i > 0 ? 'true' : undefined}>Books &amp; notes for every learner · School &amp; KIU Main Campus</span>)}</div></div>
    <header className="header"><button type="button" className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="Open menu" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button><Link href="/" className="logo" aria-label="Stoic Labs, home"><img src="/stoic-logo-black.svg" alt="Stoic Labs" width="600" height="266" /></Link><div className="nav-right"><Link className="header-track" href="/library">Learning library</Link><Link className="icon-btn" href="/library/saved" aria-label="My library"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 4h5a4 4 0 0 1 4 4v13a5 5 0 0 0-5-2H3V4Zm18 0h-5a4 4 0 0 0-4 4v13a5 5 0 0 1 5-2h4V4Z" /></svg></Link></div></header>
    <MenuDrawer open={menu} onClose={() => setMenu(false)} />
  </>;
}
