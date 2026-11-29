# Stoic Labs notes library

**Current workflow:** see [MANUAL_NOTES.md](MANUAL_NOTES.md). Notes are uploaded and categorized manually. Timetables and the KIU portal are references only; the older source-import sections below describe retained compatibility code, not prerequisites for uploading notes.

The learning-library MVP is implemented. Main Campus is the only active university campus. The 189 brochure programme records remain a directory, not verified curricula. No timetable, course unit or learning resource is prepopulated: the supplied brochure does not establish those facts.

## Run

Node.js 24+ is required (SQLite uses the built-in `node:sqlite` module).

```sh
cd /workspace/stoic
npm ci --no-audit --no-fund
npm run library:admin
npm run dev -- --hostname 0.0.0.0 --port 3000
```

The idempotent admin command creates an ignored development key at `.local/library-admin-key` without printing it. Open that file locally to sign in at `/library/manage`. The key stays out of chat, logs, browser storage and source control. Operator sessions use a signed HttpOnly, SameSite cookie. Student browsing, free downloads and material requests do not require operator access or a student account.

## Implemented pages

- `/`: Baby–Senior 6 class/subject navigation, connected to published school resources.
- `/kiu`: the Main Campus programme directory.
- `/kiu/programmes/<programme-id>`: stable programme detail pages and reviewed course/resource filtering. Old `/kiu?programme=<id>` links redirect here.
- `/library`: direct course-code/title and resource/topic search, without requiring a semester first.
- `/library/courses/<id>`: source-backed course placements, curriculum and timetable status, relevant resources.
- `/library/resources/<id>`: public metadata, applicability, free PDF preview/download and saved reading list.
- `/library/request`: school or KIU requests. Unknown course codes are optional; research-topic requests do not require a made-up semester or module.
- `/library/saved`: device-local bookmarks and private request-status receipts.
- `/library/manage`: operator sign-in, reviewed mapping import, file upload/publishing and request fulfilment.

## Review actual timetable or outline mappings

In the operator workspace, select **Course imports** and enter a JSON batch with `source`, `courses` and `placements`. The blank template and programme-ID helper are provided. Import a source's actual academic year, page/row locator, group label and course code/title. URL is optional for a source reviewed offline. Do not import fictional or guessed codes. Importing the same batch again reuses its result.

A source records kind, campus, academic year, study period, title, locator and optional public URL. Only reviewed Main Campus batches can become active mappings. Western Campus is rejected, not silently relabeled. Timetable sources can establish **Timetable listed** status only. **Curriculum verified** requires a course outline or programme handbook. Taught placements require an actual source year and period; research placements require a documented stage. Source/group mappings must be checked before submitting.

A course identity is scoped by campus and academic unit. Identical code/title/unit imports reuse the course, while placements can relate it to multiple programmes/curricula. Common units use a blank specialization and remain visible across specialization filters. A course's lecture-room or meeting-time changes should be recorded in a future timetable-event layer, not by creating a new course; this release imports course placements rather than a live calendar.

## Publish a PDF

1. Use **Publish** to upload a genuine PDF (up to 20 MB). Content-hash deduplication reuses identical files. Uploaded files are private until a resource is published.
2. Enter title, description, author/source, type, pages, academic year and topics.
3. Assign one or more reviewed course placements and/or school class/subject tags.
4. Confirm distribution permission and review applicability.
5. Save Draft, Published or Archived. Only Published entries and their PDFs are publicly served.

The release is free-resource only. A full PDF preview and download are available for published free files; this is not a paid-preview or entitlement system. Shared files are stored once. Resource edits keep prior metadata versions, and an audit log records operator actions. Archiving or returning a resource to Draft withdraws its public file endpoint and reopens linked Available requests as Sourcing.

## Requests and fulfilment

New library requests live in SQLite and return a random private receipt token. Browser-held receipts contain only request ID/token, not contact email. The status API requires the token in a header and excludes email, private notes and token hashes. An explicit private receipt link uses a URL fragment, so its token is not sent as a URL query string.

Operators move requests through Received → Triaged → Sourcing → Available / Cannot fulfil. An Available request must link an applicable Published resource. A student checks the status in My library. No automatic email is sent; the interface does not claim email delivery. Old `/api/notes-requests` requests retain their earlier JSONL storage for compatibility; they are not automatically migrated into this queue.

## Storage and hosting

`LIBRARY_DATA_DIR` defaults to `.local/library`. It contains `library.sqlite` (with WAL files) and a private `files/` directory. Catalogue records, source assertions, placements, resource metadata/versions, requests and audit entries are persisted in SQLite. Upload bytes are stored under content hashes. The directory is ignored by Git and excluded from Next output file tracing.

For a production Node host, configure:

- Node.js 24+
- `LIBRARY_DATA_DIR` on a persistent writable volume, shared with the file-serving process
- `ADMIN_API_SECRET`, securely supplied; or an explicit `LIBRARY_ADMIN_SECRET_FILE` on a protected mounted path
- `NEXT_PUBLIC_SITE_URL` as the chosen public Stoic Labs origin before building

No real domain is invented. With the public origin unset, local metadata uses localhost and the sitemap stays empty. Production does not implicitly load the development key; a key/explicit key-file path must be configured. Session cookies are Secure when sign-in comes from an HTTPS origin.

This is a single-host SQLite/file-store deployment, not a stateless Vercel implementation or a multi-writer distributed database. Do not deploy it onto ephemeral or read-only storage. Back up the entire data directory after stopping writes, or use SQLite's backup facilities and copy the corresponding file objects. Do not copy only a live `.sqlite` file while ignoring its WAL. Never place the data directory in `public/` or commit operator keys or private requests.

## Verification

```sh
npm run test:library
node --test tests/kiu-main.test.mjs tests/school-resources.test.mjs tests/university-notes.test.mjs
npm run build
```

A production-server browser test with a separate temporary database and explicitly labeled test PDF exercises operator sign-in, authenticated import, private drafts, publishing, shared core-unit visibility, school assignment, student preview/save/download, private receipts, request fulfilment, archive withdrawal, mobile layout and sign-out. Synthetic test courses/files are never seeded into the actual development catalogue.

## Still requires real content or a later release

- Actual Main Campus timetables, approved outlines, reviewed course mappings and legitimate learning files.
- Official-site research is still pending if KIU access has not been applied; no unavailable source is presented as verified.
- Automatic timetable-PDF extraction/OCR, raw-row staging, event calendars and Western Campus activation.
- Full catalogue correction tools, programme alias/curriculum migrations and separately delegated staff roles (this MVP uses one trusted operator role).
- Account-synchronized reading lists and paid entitlements/checkout, if needed.
- Email notifications and self-service deletion; current statuses and operator actions remain truthful about these limits.

The former shipping assistant, cart trigger and advertising widget are removed from the active learning layout. Public browsing uses system fonts and does not require the legacy student-account service to be configured; operator sign-in is separate. Local development explicitly allows localhost and 127.0.0.1 origins. Legacy commerce source/routes remain for a separate retirement task; they are not evidence that digital-resource payments work.
