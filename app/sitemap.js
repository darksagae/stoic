import { CATEGORIES, categorySlug } from '@/lib/categories';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined); 

export default function sitemap() {
  if (!SITE) return [];
  return [
    { url: `${SITE}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/library`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/kiu`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE}/returns`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    ...CATEGORIES.map((category) => ({ url: `${SITE}/category/${categorySlug(category)}`, changeFrequency: 'weekly', priority: 0.8 })),
  ];
}
