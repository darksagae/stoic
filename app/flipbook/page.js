import Link from 'next/link';
import FlipbookExample from '../components/reader/FlipbookExample';
export const metadata = { title: 'Flipbook example | Stoic Labs', description: 'Try the Stoic Labs page-turning notes reader.', robots: { index: false, follow: true } };
export default function FlipbookPage() {
  return <main className="flip-example-page"><nav className="flip-example-breadcrumb"><Link href="/">Home</Link><span>/</span><span>Flipbook example</span></nav><header className="flip-example-intro"><div><span className="flip-example-kicker">A NEW WAY TO READ YOUR NOTES</span><h1>Turn a page. Learn something new.</h1><p>Try this eight-page Science example. These sample pages demonstrate the reader and are not a published course resource.</p></div></header><FlipbookExample /></main>;
}
