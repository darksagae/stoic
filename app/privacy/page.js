import Link from "next/link";
export const metadata = { title: "Library privacy | Stoic Labs" };
export default function PrivacyPage() {
  return (
    <main className="section category-intro">
      <h1>Library privacy</h1>
      <h2>Browsing and saved resources</h2>
      <p>
        You can browse the public library without a student account. Saved
        resource IDs, a remembered programme and optional private request
        receipts are kept in your browser on this device. They are not
        automatically synchronized to another device.
      </p>
      <h2>Interactive ebook reading</h2>
      <p>
        When reading statistics are enabled on a connected deployment, the
        reader uses a temporary browser-session identifier to count reading
        sessions, pages reached and media panels opened. These counts do not
        identify unique people or prove that a lesson was watched. Admin
        previews are excluded, and IP addresses are not stored in the statistics
        tables. Choosing an external video or learning widget connects to its
        provider, whose privacy practices also apply.
      </p>
      <h2>Material requests</h2>
      <p>
        Requests store the study details and email address you submit so an
        operator can identify and respond about the material you need. Contact
        details and private operator notes are not included in the public
        catalogue or receipt-status response. Keep your receipt private: it
        provides access to the request’s status.
      </p>
      <h2>Operators and files</h2>
      <p>
        Authorized notes managers can view requests, enter note categories and
        publish files. Published resources and their public metadata can be
        opened by anyone. Source review does not imply institutional authorship
        or endorsement.
      </p>
      <h2>Managing your information</h2>
      <p>
        You can remove saved resources and forget browser-held request receipts
        in <Link href="/library/saved">My library</Link>. Forgetting a receipt
        does not delete the server-side request. To ask for correction or
        deletion of a request, use the{" "}
        <Link href="/library/request">material request form</Link>, identify the
        earlier reference and request the action; an operator must verify and
        handle it. Automatic deletion and self-service account tools are not
        provided in this release.
      </p>
    </main>
  );
}
