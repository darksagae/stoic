import EbookStudio from "@/app/components/ebooks/EbookStudio";
export const metadata = {
  title: "Ebook studio | Stoic Labs",
  robots: { index: false, follow: false },
};
export default async function StudioPage({ params }) {
  return (
    <main>
      <EbookStudio id={(await params).id} />
    </main>
  );
}
