# Stoic Labs

A student-facing books and notes website, with a shop-style homepage, round education categories and horizontal notes sections.

- Schools: Baby, Middle, Top, Primary 1–7 and Senior 1–6 → Subject → Resource type.
- KIU Main Campus: Programme → Year → Semester → Course/subject → Resource type.
- Brochures and timetables are references only. No university portal integration or live timetable feed is used.
- The admin at `/library/manage` supports PDF uploads and an interactive ebook studio with videos, audio, images, links, text and chapters. See `EBOOK_STUDIO.md`.

## Development

Node.js 24 is required.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
```

## Vercel student preview

Import this repository into Vercel with **Next.js**, root directory `./`, Node.js **24.x**, install command `npm ci`, and build command `npm run build`. No credentials, university connection or database are required for this UI preview.

On Vercel the student preview is read-only: the catalogue is empty until later content/storage work, admin sign-in is visible but write operations are disabled, and requests do not accept submissions. Local SQLite files, operator keys, uploads and environment files are excluded from deployments.

The website includes only Stoic Labs branding, education categories and the provided programme reference list. There are no inherited shop products, customer/order records, payment/tracking integrations, contact details or product images.

See `MANUAL_NOTES.md` for the intended manual organization and `VERCEL_DEPLOYMENT.md` for deployment status and account steps.

## Flipbook example

Open `/flipbook` to try an eight-page Science reader with page-turn animation, swipe/keyboard controls, a page picker, full-screen mode and a standard text view. This is an original sample, separate from real notes; real PDF ebooks are managed separately through the ebook studio.
