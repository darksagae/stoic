# Student browsing — current priority

Homepage design: preserve the shop-style arrangement (search, horizontally scrolling round categories, featured notes and per-category shelves). Do not replace it with a large hero/class-card directory. Keep Stoic Labs branding and education labels.

The current work is the STUDENT UI only: help students find their specific notes. Admin/upload development is deferred. Brochures and timetables are references for the browsing structure, not data integrations. Existing upload code is retained but is not the focus.

# Manual notes organization — retained workflow

The brochure, portal and timetables are references only. There is no KIU portal connection, live timetable feed, scraping requirement or synchronization. Programme names already entered from the brochure remain a reference list. No timetable import or curriculum-verification workflow is required to upload notes.

## Add notes

1. Start the app and open `/library/manage`. Sign in with the locally configured notes-manager key.
2. Upload a PDF, enter its title, and choose Notes, Books, Past papers or Revision guides.
3. For KIU Main Campus, choose Programme, then enter Year, Semester and Course/subject. Course code is optional. Year and semester may be left unspecified where they do not apply.
4. For school material, choose Class (Baby–Senior 6) and Subject.
5. Optionally enter author, academic year, page count, description and topics. Missing page counts are not invented.
6. Confirm permission to share, then save as Published, Draft or Archived.

Notes are organized immediately from these manually entered fields. Nothing has to be obtained from KIU. Editing a note's year, semester or subject moves it to the corresponding filters.

## Find notes

Students open `/library`, choose a programme or school class, and filter uploaded notes by Year, Semester, Course/subject and Resource type. Programme-specific pages start with that programme selected. Only saved, Published notes appear; there are no “waiting for timetable verification” states. Notes can be previewed, downloaded or bookmarked.

Only fields on notes that an operator has entered determine their organization. The portal and documents can help the operator decide what to type, but do not control availability or automatically populate it.

## Existing storage and advanced code

The SQLite database, PDF file store, operator authentication and private request receipts remain in place. Existing uploads and database records are preserved. The older import/source-verification code remains for compatibility but is not part of the normal upload UI or required workflow.

`LIBRARY_BUILD.md` contains technical storage/run details. Its earlier source-import description is superseded by this manual workflow. Paid access and portal integrations are not part of this change.

Verification: `node --test tests/manual-notes.test.mjs tests/library.test.mjs`, `npm run build`, and browser upload → manual categorization → filter → edit-filter placement checks using an isolated temporary catalogue.
