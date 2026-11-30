# Live ebook editing on Vercel

The packaged Biology ebook remains public without any backend credentials. Live admin edits, replacement PDFs, uploaded media and statistics need a shared backend. A Supabase adapter is implemented for those ebook features; it does not migrate the older notes-request/administrative workflows to cloud storage.

## One-time setup

1. Create or choose a Supabase project in your own account. Run `lib/library/cloud-ebooks.sql` in its SQL editor. This creates private ebook documents, anonymous reading-session aggregates, three server-only RPCs, and a private `stoic-ebooks` storage bucket.
2. In the **correct Vercel project** add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_API_SECRET` as server environment variables. Keep the service-role key and operator key secret; never use a `NEXT_PUBLIC_` prefix or commit them. Optional `SUPABASE_EBOOK_BUCKET` defaults to `stoic-ebooks`.
3. Deploy once after adding environment variables. Open `/library/manage/ebooks`, sign in using the operator key and choose Editor, Embed, View stats, Replace PDF or Customize.
4. Saving/publishing now writes to Supabase. Published pages fetch current settings with caching disabled; publishing another background, overlay or PDF does **not** require redeploying source code. Supabase outages surface as errors instead of silently reverting to an old snapshot.

No Supabase project, bucket, key or production environment variable has been provisioned by this code change. The adapter's request/revision behavior is covered with a simulated service; real hosted integration still needs the account-side setup above.

The schema restricts direct access to the Supabase service role. Browser requests go through the Stoic server. Media stays in a private bucket and is served only to authorized draft readers or through a published book referencing that media. YouTube/Vimeo embeds and approved learning widgets use their own hosted URLs instead of the bucket.

For Vercel's request-size limits, use HTTPS-hosted large media or keep direct uploads comfortably below the platform's request limit. The application caps files at 20 MB, but a hosting platform may accept a smaller body. Do not put private storage keys in URLs. Large direct-to-storage uploads are not implemented.

## Reader and statistics

Screen-fit is enabled by default and uses the available browser/iframe viewport. It does not require browser fullscreen permission. A separate Full screen button remains available. Readers can exit screen-fit, and admins can turn automatic fitting off in Customize.

Statistics count anonymous reading sessions, distinct pages reached per session, and distinct media elements loaded per session. No IP addresses or identities are stored in the statistics tables. Admin previews are excluded. Tracking can be disabled in Customize. These are activity metrics, not unique-person counts, proof of learning or verified watch completion.

PDF replacement is a draft operation. The previous published PDF remains available until the replacement is published. Retain or clear overlays/chapters; items beyond the new page count are removed from the draft. The ebook's public URL remains the same.

## Automatic code deployment

GitHub pushes and admin publishing are different operations. A GitHub-connected Vercel project should automatically build when its production branch changes. Verify Settings → Git is connected to `darksagae/stoic` with production branch `main`, and check build/commit-author permission errors in Deployments. The user has mentioned both `stoic-beige.vercel.app` and `stoic-sinb.vercel.app`; verify which project is attached to the repository. This environment cannot inspect the owner's Vercel dashboard or confirm those settings.
