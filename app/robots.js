export default function robots() {
  const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/library/manage', '/library/saved'] }], sitemap: site ? `${site}/sitemap.xml` : undefined };
}
