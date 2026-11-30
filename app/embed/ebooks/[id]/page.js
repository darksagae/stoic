import { notFound } from "next/navigation";
import { readPublishedEbook } from "@/lib/library/ebook-service";
import EbookReader from "@/app/components/ebooks/EbookReader";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Embedded ebook | Stoic Labs",
  robots: { index: false, follow: false },
};
export default async function EmbedPage({ params }) {
  const book = await readPublishedEbook((await params).id);
  if (!book) notFound();
  return (
    <main>
      <EbookReader book={book} embedded />
    </main>
  );
}
