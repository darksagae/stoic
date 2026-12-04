import { notFound } from 'next/navigation';
import ClassLibrary from '../../components/library/ClassLibrary';
import { CATEGORIES, categorySlug } from '@/lib/categories';

export const dynamicParams = false;
export function generateStaticParams() {
  return [...CATEGORIES.map((category) => ({ slug: categorySlug(category) })), { slug: "university" }];
}
function findCategory(slug) { return slug === "university" ? { label: "University" } : CATEGORIES.find((category) => categorySlug(category) === slug); }

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = findCategory(slug);
  if (!category) notFound();
  return {
    title: `${category.label} Books & Notes`,
    description: `Explore ${category.label} books, notes, past papers and revision guides by subject at Stoic Labs.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  if (!findCategory(slug)) notFound();
  return <ClassLibrary key={slug} classSlug={slug} classLabel={findCategory(slug).label} />;
}
