# Vercel student UI deployment

The Next.js student UI is configured for Vercel, Node 24.x. This preview requires no database or university credentials. `vercel.json` uses `npm ci` and `npm run build`, with no scheduled jobs.

`VERCEL=1` defaults to read-only student-preview mode. It does not open a local SQLite database, enable admin writes or accept request submissions. The shop-style homepage, school categories, KIU programme reference directory and student filters remain available. No university or supplier API is contacted.

Private local files and keys are excluded by `.gitignore`, `.vercelignore` and Next output tracing. Do not override preview mode on serverless hosting until suitable durable storage is implemented.

The CLI was installed and checked. No Vercel account credentials or linked project were available. A temporary deployment attempt was unavailable and sign-in could not complete; this Cloud environment's network policy also denies `api.vercel.com`. No live deployment URL has been obtained.

Preferred alternative: import the GitHub repository from the Vercel dashboard, sign in with the owner's account and deploy with the defaults above. The account owner must complete that account-side action; credentials should not be pasted into chat.

The ebook studio is implemented for a persistent Node deployment; see `EBOOK_STUDIO.md`. Vercel uploads remain disabled until shared durable database and media storage are integrated. The admin sign-in page is visible and reports this limitation.
