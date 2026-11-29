# University books and notes

The University category (`/category/university`) uses its own directory and study filters. It does not search AliExpress for university resources.

- `lib/universities.js` contains the 43 university names and towns supplied for the project, sorted alphabetically. Rankings are not used.
- `lib/university-resources.js` is the reviewed resource catalogue. It is empty until real resources are added; programme and course suggestions come from this catalogue. Users may enter their own study details to request unavailable material.
- Remembering a selection is optional and stores study details in that browser only. Contact email and request text are not stored in browser preferences.

For each uploaded resource, record `id`, `universityId` (from the directory), optional `campus`, `programme`, `year`, `semester`, `courseUnit`, `courseCode`, `academicYear`, `updatedAt`, `type` (Notes, Textbook, Past paper, Revision guide), `title`, `pages`, `priceUgx`, `previewUrl` and `downloadUrl`. The UI shows resource metadata and preview links. Purchasing and protected file delivery are future work; no book or note is currently listed for sale.

## Notes requests

`POST /api/notes-requests` validates the university, programme, year, semester, course unit, resource type and email. It returns a receipt only after storage succeeds. No email is sent automatically.

Development requests are appended to `.local/notes-requests.jsonl`, excluded from Git. `NOTES_REQUESTS_FILE` can override that path, for example to a mounted persistent volume. Requests contain private contact information; keep the file outside public assets and do not commit it. The endpoint does not expose a public read API.

Before public deployment, provide durable storage and an operator workflow for responding to requests. Local files are not durable on serverless deployments such as Vercel. Storage failures return an error to the student, never a false success. No production storage or delivery service is configured by this change.

## Verification

- `node --test tests/university-notes.test.mjs`
- `npm run build`
- Open `/category/university`, search a university, enter study details, save/reload the selection, and request notes. Check the request receipt against the local file without sharing contact information.
