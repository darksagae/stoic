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

Import this repository into Vercel with **Next.js**, root directory `./`, Node.js **24.x**, install command `npm ci`, and build command `npm run build`. No credentials, university connection or database are required for the read-only student site. The deployed snapshot includes the published Senior One Biology ebook.

On Vercel the student preview is read-only: the catalogue serves explicitly packaged published ebooks, live ebook editing is enabled when Supabase and the operator key are configured, and requests do not accept submissions. Local SQLite files, operator keys, uploads and environment files are excluded from deployments.

The website includes only Stoic Labs branding, education categories and the provided programme reference list. There are no inherited shop products, customer/order records, payment/tracking integrations, contact details or product images.

See `MANUAL_NOTES.md` for the intended manual organization and `VERCEL_DEPLOYMENT.md` for deployment status and account steps.

## Flipbook example

Open `/flipbook` to try an eight-page Science reader with page-turn animation, swipe/keyboard controls, a page picker, full-screen mode and a standard text view. This is an original sample, separate from real notes; real PDF ebooks are managed separately through the ebook studio.

## Packaged Biology ebook

The provided 26-page Senior One Biology PDF and its 15 chapter shortcuts are included in `public/ebooks/senior-one-biology.pdf` and `lib/library/published-catalogue.json`. Vercel reads this curated published snapshot without SQLite; it appears on the homepage and under Senior 1 → Biology. Uploads created only in local `.local` storage are not automatically included in a deployment. See `EBOOK_CLOUD_SETUP.md` to connect the implemented Supabase adapter for live ebook customization, replacement PDFs, media and statistics.

## Ebook studio tools

Open `/library/manage/ebooks` for Editor, Embed, View stats, Replace PDF and Customize. The reader fits the browser/iframe viewport on opening. Local development uses SQLite/files; a configured Supabase project supports live ebook edits on Vercel without a rebuild after each publish. See `EBOOK_CLOUD_SETUP.md` for account-side setup and limits. `scripts/generate-ebook-audio.mjs` provides a dry run by default and requires explicit `--generate` plus secure ElevenLabs credentials for a billable narration request.

## Cell City — working interactive lesson

Open the Biology ebook and choose **Play cell lesson**, or use the page 2 badge. Students can watch an animated explanation, explore cell structures, compare a green plant cell and answer three challenges with feedback and sound. The activity is self-contained at `public/lessons/inside-a-cell/index.html`, so it needs no paid generation service. Optional narration uses available browser/device speech voices. The studio can insert it with **+ Lesson**.
