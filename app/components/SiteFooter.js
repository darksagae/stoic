import Link from 'next/link';
export default function SiteFooter() {
  return <footer className="footer"><div className="logo footer-logo"><span className="logo-title">Stoic Labs</span><p className="footer-tagline">LEARN. REVISE. GROW.</p></div><nav className="footer-links" aria-label="Library help"><Link href="/library">Learning library</Link><span className="footer-links-sep">·</span><Link href="/library/request">Request material</Link><span className="footer-links-sep">·</span><Link href="/privacy">Privacy</Link><span className="footer-links-sep">·</span><Link href="/returns">Resource access &amp; corrections</Link></nav><p>Books, notes &amp; e-learning · Schools &amp; universities</p><p>&copy; 2026 Stoic Labs. All rights reserved.</p></footer>;
}
