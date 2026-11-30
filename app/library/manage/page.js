import { isStudentPreview } from "@/lib/library/preview";
import EbookDashboard from "@/app/components/ebooks/EbookDashboard";
import Link from "next/link";
import ManualNotesManager from "../../components/library/ManualNotesManager";
export const metadata = {
  title: "Notes manager | Stoic Labs",
  robots: { index: false, follow: false },
};
export default function ManagePage() {
  if (isStudentPreview()) return <EbookDashboard />;
  return (
    <main className="lib-page section">
      <nav className="lib-breadcrumb">
        <Link href="/library">Library</Link>
        <span>/</span>
        <span>Notes manager</span>
      </nav>
      <header className="lib-hero">
        <span className="lib-kicker">STOIC LABS · NOTES MANAGER</span>
        <h1>Your notes. Your ebook studio.</h1>
        <p>
          Upload a PDF, choose its class or KIU programme, then open Ebook
          studio to add videos, audio, images, links, text and chapters.
        </p>
      </header>
      <p>
        <Link className="lib-button light" href="/library/manage/ebooks">
          Open ebook dashboard →
        </Link>
      </p>
      <ManualNotesManager />
    </main>
  );
}
