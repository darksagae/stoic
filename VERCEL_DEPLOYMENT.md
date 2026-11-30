# Vercel student deployment

The Next.js student UI is configured for Vercel, Node 24.x. The read-only student site requires no database or university credentials. `vercel.json` uses `npm ci` and `npm run build`, with no scheduled jobs.

`VERCEL=1` defaults to read-only student-preview mode. It does not open a local SQLite database, enable admin writes or accept request submissions. The homepage and Senior 1 → Biology category serve the packaged 26-page Biology ebook and its flipbook reader. School categories, KIU programme reference directory and student filters remain available. No university or supplier API is contacted.

Private local files and keys are excluded by `.gitignore`, `.vercelignore` and Next output tracing. Do not override preview mode on serverless hosting until suitable durable storage is implemented.

The user deployed the repository at https://stoic-beige.vercel.app/. This Cloud environment has no Vercel login and its network policy blocks live Vercel HTTP/API checks, so deployment status cannot be verified from here. GitHub-connected projects normally redeploy when main is updated; otherwise use Vercel → Deployments → Redeploy after confirming the latest commit.

The ebook studio is implemented for a persistent Node deployment; see `EBOOK_STUDIO.md`. A Supabase adapter is now implemented for ebook customization, replacement PDFs, private media and statistics; configure it as described in EBOOK_CLOUD_SETUP.md. Without that connection, Vercel serves the read-only packaged book. The admin sign-in page is visible and reports this limitation.

## Published ebook snapshot

`lib/library/published-catalogue.json` contains only the explicitly published Biology resource, file metadata and ebook layout. Its PDF ships as a public static asset. The read-only Vercel store returns this snapshot; it does not read `.local` or attempt filesystem writes. New local drafts and uploads remain local until explicitly packaged or persistent hosted storage is connected. A GitHub-connected Vercel project should redeploy when main is updated. The user supplied https://stoic-beige.vercel.app/ as the deployed site; live verification from this environment is currently blocked by its network policy.
