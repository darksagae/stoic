# Stoic Labs ebook studio

## Use the admin

1. Open `/library/manage` (also in the site menu under Admin). Sign in with the configured operator key.
2. Upload a PDF (20 MB maximum). Choose a school class and subject, or KIU Main Campus programme, year, semester and course. New notes start as Draft.
3. Save the note. Open **Ebook studio** next to the saved note.
4. Choose a page, then add Video, Audio, Image, Link, Text or Embed. Drag the element on the page; use Left/Top/Width/Height percentage fields for exact positioning and resizing. Duplicate, delete, move between pages, undo and redo are available.
5. For video, paste a YouTube/Vimeo or direct HTTPS video URL, or upload MP4/WebM. Audio supports MP3 uploads; images support PNG/JPEG/WebP. Each upload is limited to 20 MB. Links open HTTPS destinations in a new tab. Text is plain text, not executable HTML.
6. Add chapters with page destinations. Choose reader background, turn speed, hard covers, arrow/swipe direction and whether to show navigation and the PDF button.
7. **Save draft** keeps changes private. **Save & preview** saves and opens the interactive draft reader; load media panels there to check playback. Draft PDF/media routes require an admin session.
8. Publish the note in the notes manager, then **Publish ebook**. The note details page gains a **Read interactive ebook** button. The standalone reader URL is `/library/ebooks/NOTE_ID` and can be shared.
9. Edits to a published reader stay private until you publish again. **Unpublish reader** removes its public reader without deleting the original note or saved draft. Drafting/archiving the note removes public access to the reader and its media too.

The PDF remains unchanged: interactive media is part of the Stoic website reader, not embedded in the downloaded PDF file. Media loads only when selected; external content connects to its provider then. Videos use native playback or an allowlisted YouTube/Vimeo iframe. The Embed tool extracts only the source URL from supported iframe code and reconstructs a sandboxed frame; it never executes pasted HTML. Anonymous reading statistics count sessions, reached pages and opened media panels. Autoplay, payment features and commercial FlipHTML5 feature parity are not provided.

The reader renders real PDF pages locally with PDF.js and animates them with page-flip. It supports up to 300 pages, chapter/page jumps, arrows, mobile swipe, fullscreen and a single-page view. PDF.js workers, fonts and decoders are served locally and prepared automatically by `npm ci`. Password-protected PDFs must be unlocked before upload. Use Replace PDF to retain or clear applicable draft overlays and chapters while keeping the current published file available until you publish the replacement. Direct file replacement through the older notes manager remains a different operation that resets the working layout.

## Run with persistent storage

Use Node 24. For development run `npm ci`, `npm run library:admin`, then `npm run dev`. The generated development key is in ignored `.local/library-admin-key`; inspect it privately on the machine. Do not paste it into chat or commit it.

For a persistent Node deployment, securely configure `ADMIN_API_SECRET` and `LIBRARY_DATA_DIR` pointing to a durable writable volume. Back up the entire data directory (SQLite database and WAL together with files/ and media/) using a consistent snapshot/SQLite backup. All app instances must use one consistent database and media store; this implementation is designed for a single Node server with a persistent disk, not distributed serverless functions. Session cookies are HTTP-only, same-site and secure on HTTPS.

**Vercel serves a read-only published catalogue.** The explicitly packaged Senior One Biology ebook is available from the homepage and Senior 1 → Biology; local uploads do not transfer automatically with the source code. It does not provide this implementation's durable SQLite/media volume. Do not switch off preview mode to store uploads in an ephemeral serverless filesystem. The Supabase adapter for live ebook editing, replacement PDFs, private media and statistics is implemented; connect it using `EBOOK_CLOUD_SETUP.md`. No account, database or bucket has been provisioned by this change.

## Validation

`npm test` covers ebook validation, draft/published separation, stale-edit rejection, allowed video embed URLs, media type references, unpublishing and PDF replacement, alongside the existing catalogue tests. `npm run build` compiles the admin, API and student routes. Browser validation should also upload a real PDF, place and publish an element, test draft privacy, play an uploaded MP4 and verify byte-range playback and mobile reading.

## Current studio navigation

`/library/manage/ebooks` lists ebooks with Editor, Embed, View stats, Replace PDF and Customize shortcuts. Embed supplies an iframe for `/embed/ebooks/ID`. Customize includes background presets, automatic viewport fitting and anonymous-statistics controls. The student reader keeps the full page and its controls inside the available viewport; browser fullscreen is optional. No cloud account or credentials are created by this repository.

## Playable Cell City sample

The published Senior One Biology ebook now includes a Cell City activity on page 2. Use **Play cell lesson** in the reader toolbar or tap the page badge. The lesson opens over the book and returns to the same page. It includes an animated explanation, clickable animal/green-plant cells, three challenges, retry hints, sound effects and earned stars. Optional device narration depends on browser voices; it is not a paid ElevenLabs recording. The student activity runs from public static assets without a database, API key or provider account.

The studio offers **+ Lesson** to insert the registered Cell City companion into a draft. Only registered lesson IDs are accepted; arbitrary embedded scripts are not used. The direct demo URL is `/library/ebooks/55bb2e41-374b-45e5-8e1f-25bb768a522d?lesson=inside-a-cell`.
