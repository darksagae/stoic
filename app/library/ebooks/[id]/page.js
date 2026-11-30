import { notFound } from "next/navigation";
import Link from "next/link";
import { readPublishedEbook } from "@/lib/library/ebook-service";
import EbookReader from "@/app/components/ebooks/EbookReader";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export default async function EbookPage({ params }) {
  const book = await readPublishedEbook((await params).id);
  if (!book) notFound();
  return (
    <main className="ebook-route">
      <Link href={`/library/resources/${book.id}`}>← Back to note details</Link>
      <h1>{book.title}</h1>
      <EbookReader book={book} />
    </main>
  );
}
