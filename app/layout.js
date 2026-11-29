import './globals.css';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

export const metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'Stoic Labs | Books & Notes for Baby to Senior 6',
    template: '%s | Stoic Labs',
  },
  description:
    'Books, notes, past papers and revision guides by class and subject, from Baby through Senior 6.',
  applicationName: 'Stoic Labs',
  openGraph: {
    type: 'website',
    siteName: 'Stoic Labs',
    url: SITE,
    title: 'Books & Notes for Baby to Senior 6',
    description:
      'Learning resources for Nursery, Primary and Secondary, shared across schools following the Ugandan national curriculum.',
    locale: 'en_UG',
  },
  twitter: { card: 'summary_large_image', title: 'Books & Notes for Baby to Senior 6' },
  alternates: { canonical: '/' },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#org`,
      name: 'Stoic Labs',
      url: SITE,
      slogan: 'Learn. Revise. Grow.',
      logo: `${SITE}/stoic-logo-white.svg`,
      areaServed: { '@type': 'Country', name: 'Uganda' },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#site`,
      url: SITE,
      name: 'Stoic Labs',
      publisher: { '@id': `${SITE}/#org` },
      inLanguage: 'en',
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <SiteHeader />
            {children}
            <SiteFooter />
      </body>
    </html>
  );
}
