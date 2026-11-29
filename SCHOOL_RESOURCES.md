# School resource catalogue

The active Stoic Labs workflow is Class → Subject → Resource type, from Baby through Senior 6. University source files and request handling are retained for later, but University is absent from the active class list, menu, category routes and sitemap.

`lib/categories.js` defines the 16 classes. `lib/school-resources.js` defines editable subject groups, the four resource types, and the reviewed resource catalogue. The initial subject directory is a browsing structure for the Ugandan national school workflow; adjust it as learning materials and subject coverage are confirmed. It is not a statement that every subject is compulsory in every school.

The homepage and school category pages do not fetch AliExpress listings. No sample books, stock, prices or downloads are presented as real material.

Add genuine uploaded materials to `SCHOOL_RESOURCES`, using fields:

- `id`: unique resource identifier
- `classSlug`: existing class route, e.g. `primary-4`
- `subject`: exact subject name from `subjectsForClass(category)`
- `type`: `Books`, `Notes`, `Past Papers`, or `Revision Guides`
- `title`, `description`, `curriculum`, optional `term`, `academicYear`
- `updatedAt`, `pages`, `priceUgx` (zero for free), optional `previewUrl`

Set the curriculum to `Ugandan National` for the initial shared catalogue. Materials are grouped by class and subject, not by individual school. Preview links should point to reviewed public previews only. Payment, protected downloads, and an upload administration interface remain future work.

Run `node --test tests/school-resources.test.mjs` and `npm run build` to validate changes. In the browser check class navigation, subject selection, resource-type filters, search, empty states, and mobile layout.
