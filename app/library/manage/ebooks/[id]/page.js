import EbookStudio from "@/app/components/ebooks/EbookStudio";
export const metadata = {
  title: "Ebook studio | Stoic Labs",
  robots: { index: false, follow: false },
};
export default async function StudioPage({ params, searchParams }) {
  return (
    <main>
      <EbookStudio
        id={(await params).id}
        initialPanel={
          [
            "Editor",
            "Teaching",
            "Embed",
            "View stats",
            "Replace PDF",
            "Customize",
          ].includes((await searchParams)?.panel)
            ? (await searchParams).panel
            : "Editor"
        }
      />
    </main>
  );
}
